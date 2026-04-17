import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { supabase } from '@/supabaseClient';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableWithoutFeedback,
  View
} from 'react-native';
import { Calendar } from 'react-native-calendars';

const GREEN = '#0BCD4C';

type CalendarEvent = {
  id: string;
  title: string;
  description: string;
  date: string;
  start_time?: string;
  end_time?: string;
  capacity?: number;
  created_by?: string;
};

type EventForm = {
  title: string;
  description: string;
  start_time: string;
  end_time: string;
  capacity: string;
};

type Attendee = {
  user_id: string;
  registered_at: string;
  first_name: string;
  last_name: string;
};

const emptyForm: EventForm = { title: '', description: '', start_time: '', end_time: '', capacity: '' };

export default function CalendarScreen() {
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [markedDates, setMarkedDates] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [registrations, setRegistrations] = useState<Record<string, boolean>>({});
  const [attendeeCounts, setAttendeeCounts] = useState<Record<string, number>>({});
  const [attendeesModalVisible, setAttendeesModalVisible] = useState(false);
  const [selectedEventForAttendees, setSelectedEventForAttendees] = useState<CalendarEvent | null>(null);
  const [eventAttendees, setEventAttendees] = useState<Attendee[]>([]);
  const [attendeesLoading, setAttendeesLoading] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [form, setForm] = useState<EventForm>(emptyForm);
  const [saving, setSaving] = useState(false);

  const generateTimes = () => {
    const times = [];
    for (let h = 0; h < 24; h++) {
      for (let m = 0; m < 60; m += 15) {
        const time = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
        times.push(time);
      }
    }
    return times;
  };

  const times = generateTimes();

  const [scrolledTime, setScrolledTime] = useState<string | null>(null);
  const [timePickerVisible, setTimePickerVisible] = useState(false);
  const [timePickerMode, setTimePickerMode] = useState<'start' | 'end'>('start');
  const timeScrollRef = useRef<FlatList>(null);

  const handleTimeScroll = (event: any) => {
    const y = event.nativeEvent.contentOffset.y;
    const index = Math.round(y / 50);
    const selectedTime = times[Math.max(0, Math.min(index, times.length - 1))];
    setScrolledTime(selectedTime);
  };

  useEffect(() => {
    fetchUser();
    fetchAllEvents();
    checkAdmin();
  }, []);

  const fetchUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setUserId(user?.id ?? null);
  };

  const checkAdmin = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();
    setIsAdmin(['admin', 'trainer', 'staff'].includes(profile?.role ?? ''));
  };

  const fetchAllEvents = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('events').select('*');
    if (!error && data) {
      const marks: Record<string, any> = {};
      data.forEach((event: CalendarEvent) => {
        marks[event.date] = { marked: true, dotColor: GREEN };
      });
      setMarkedDates(marks);
    }
    setLoading(false);
  };

  const fetchEventsForDate = async (date: string) => {
    setEventsLoading(true);
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .eq('date', date)
      .order('start_time', { ascending: true });

    if (!error && data) {
      setEvents(data);
      if (userId) {
        fetchUserRegistrations(data.map(e => e.id));
      }
      fetchAttendeeCounts(data.map(e => e.id));
    } else {
      setEvents([]);
    }
    setEventsLoading(false);
  };

  const fetchAttendeeCounts = async (eventIds: string[]) => {
    if (eventIds.length === 0) return;
    const counts: Record<string, number> = {};

    for (const eventId of eventIds) {
      const { data } = await supabase
        .rpc('get_event_attendee_count', { event_id_param: eventId });
      counts[eventId] = data ?? 0;
    }

    setAttendeeCounts(counts);
  };

  const fetchUserRegistrations = async (eventIds: string[]) => {
    if (!userId || eventIds.length === 0) return;
    const { data } = await supabase
      .from('event_registrations')
      .select('event_id')
      .eq('user_id', userId)
      .in('event_id', eventIds);

    const regs: Record<string, boolean> = {};
    data?.forEach(reg => {
      regs[reg.event_id] = true;
    });
    setRegistrations(regs);
  };

  const handleDayPress = (day: { dateString: string }) => {
    const date = day.dateString;
    setSelectedDate(date);
    setMarkedDates(prev => {
      const updated: Record<string, any> = {};
      Object.keys(prev).forEach(key => {
        updated[key] = { ...prev[key], selected: false };
      });
      updated[date] = { ...updated[date], selected: true, selectedColor: GREEN };
      return updated;
    });
    fetchEventsForDate(date);
  };

  const openAddModal = () => {
    if (!isAdmin) return;
    setEditingEvent(null);
    setForm(emptyForm);
    setModalVisible(true);
  };

  const openEditModal = (event: CalendarEvent) => {
    if (!isAdmin) return;
    setEditingEvent(event);
    setForm({
      title: event.title,
      description: event.description ?? '',
      start_time: event.start_time ?? '',
      end_time: event.end_time ?? '',
      capacity: event.capacity?.toString() ?? '',
    });
    setModalVisible(true);
  };

  const openTimePicker = (mode: 'start' | 'end') => {
    setTimePickerMode(mode);
    setTimeout(() => {
      setModalVisible(false);
      setTimePickerVisible(true);
    }, 50);
  };

  const handleTimeSelect = (time: string) => {
    if (timePickerMode === 'start') {
      setForm(f => ({ ...f, start_time: time }));
    } else {
      setForm(f => ({ ...f, end_time: time }));
    }
    setTimePickerVisible(false);
    setTimeout(() => {
      setModalVisible(true);
    }, 50);
  };

  const handleSave = async () => {
    if (!isAdmin) return;
    if (!form.title.trim()) {
      Alert.alert('Title is required');
      return;
    }
    setSaving(true);

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      date: selectedDate,
      start_time: form.start_time.trim() || null,
      end_time: form.end_time.trim() || null,
      capacity: form.capacity ? parseInt(form.capacity) : 0,
      created_by: userId,
    };

    if (editingEvent) {
      const { error } = await supabase
        .from('events')
        .update(payload)
        .eq('id', editingEvent.id);
      if (error) Alert.alert('Error updating event', error.message);
    } else {
      const { error } = await supabase.from('events').insert(payload);
      if (error) Alert.alert('Error adding event', error.message);
    }

    setSaving(false);
    setModalVisible(false);
    await fetchAllEvents();
    await fetchEventsForDate(selectedDate);
  };

  const deleteEvent = async (event: CalendarEvent) => {
    if (!isAdmin) return;
    const { error } = await supabase
      .from('events')
      .delete()
      .eq('id', event.id);
    if (error) Alert.alert('Error deleting event', error.message);
    else {
      await fetchAllEvents();
      await fetchEventsForDate(selectedDate);
    }
  };

  const handleDelete = (event: CalendarEvent) => {
    if (!isAdmin) return;
    if (Platform.OS === 'web') {
      if (!window.confirm(`Delete "${event.title}"?`)) return;
      deleteEvent(event);
    } else {
      Alert.alert(
        'Delete event',
        `Are you sure you want to delete "${event.title}"?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: () => deleteEvent(event),
          },
        ]
      );
    }
  };

  const handleRegister = async (eventId: string) => {
    if (!userId) {
      Alert.alert('Please sign in to register for events');
      return;
    }

    try {
      if (registrations[eventId]) {
        const { error } = await supabase
          .from('event_registrations')
          .delete()
          .eq('event_id', eventId)
          .eq('user_id', userId);

        if (error) throw error;
        setRegistrations(prev => ({ ...prev, [eventId]: false }));
        setAttendeeCounts(prev => ({ ...prev, [eventId]: Math.max(0, (prev[eventId] ?? 0) - 1) }));
      } else {
        // Check capacity client-side first for a nicer UX
        const event = events.find(e => e.id === eventId);
        const currentCount = attendeeCounts[eventId] ?? 0;
        if (event?.capacity && event.capacity > 0 && currentCount >= event.capacity) {
          Alert.alert('Event full', 'Sorry, this event has reached its capacity.');
          return;
        }

        const { error } = await supabase
          .from('event_registrations')
          .insert({ event_id: eventId, user_id: userId });

        if (error) {
          // Database trigger caught it (race condition)
          if (error.message.includes('Event is full')) {
            Alert.alert('Event full', 'Sorry, this event has just reached its capacity.');
            fetchAttendeeCounts([eventId]);
            return;
          }
          throw error;
        }
        setRegistrations(prev => ({ ...prev, [eventId]: true }));
        setAttendeeCounts(prev => ({ ...prev, [eventId]: (prev[eventId] ?? 0) + 1 }));
      }
    } catch (error: any) {
      console.error('Registration error:', error);
      Alert.alert('Error', 'Failed to update registration');
    }
  };

  const viewEventAttendees = async (event: CalendarEvent) => {
    if (!isAdmin) return;
    setSelectedEventForAttendees(event);
    setAttendeesModalVisible(true);
    setAttendeesLoading(true);

    try {
      const { data, error } = await supabase
        .from('event_registrations')
        .select(`
          user_id,
          registered_at,
          profiles!inner (
            id,
            first_name,
            last_name
          )
        `)
        .eq('event_id', event.id)
        .order('registered_at', { ascending: true });

      if (error) {
        console.error('Attendees fetch error:', error);
        setEventAttendees([]);
        setAttendeesLoading(false);
        return;
      }

      const combined: Attendee[] = (data ?? []).map((row: any) => ({
        user_id: row.user_id,
        registered_at: row.registered_at,
        first_name: row.profiles?.first_name || '',
        last_name: row.profiles?.last_name || '',
      }));

      setEventAttendees(combined);
    } catch (error) {
      console.error('Error fetching attendees:', error);
      setEventAttendees([]);
    }
    setAttendeesLoading(false);
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  };

  const formatTime = (time?: string) => {
    if (!time) return '';
    const [h, m] = time.split(':');
    const hour = parseInt(h);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${m} ${ampm}`;
  };

  if (loading) {
    return (
      <ThemedView style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Calendar
          onDayPress={handleDayPress}
          markedDates={markedDates}
          theme={{
            todayTextColor: GREEN,
            selectedDayBackgroundColor: GREEN,
            arrowColor: GREEN,
            dotColor: GREEN,
          }}
          style={styles.calendar}
        />

        {selectedDate ? (
          <View style={styles.eventsSection}>
            <View style={styles.dateRow}>
              <ThemedText style={styles.dateHeading}>{formatDate(selectedDate)}</ThemedText>
              {isAdmin ? (
                <Pressable style={styles.addBtn} onPress={openAddModal}>
                  <ThemedText style={styles.addBtnText}>+ Add</ThemedText>
                </Pressable>
              ) : null}
            </View>

            {eventsLoading ? (
              <ActivityIndicator style={{ marginTop: 20 }} />
            ) : events.length === 0 ? (
              <View style={styles.emptyState}>
                <ThemedText style={styles.emptyText}>No events on this day</ThemedText>
              </View>
            ) : (
              <View>
                {events.map(event => {
                  const hasCapacity = !!(event.capacity && event.capacity > 0);
                  const hasTime = !!(event.start_time || event.end_time);
                  const isJoined = !!registrations[event.id];
                  const currentCount = attendeeCounts[event.id] ?? 0;
                  const isFull = !!(event.capacity && event.capacity > 0 && currentCount >= event.capacity);
                  const joinDisabled = isFull && !isJoined;

                  return (
                    <View key={event.id} style={styles.eventCard}>
                      <View style={styles.eventDot} />
                      <View style={styles.eventContent}>
                        <ThemedText style={styles.eventTitle}>{event.title}</ThemedText>
                        {hasTime ? (
                          <ThemedText style={styles.eventTime}>
                            {`${formatTime(event.start_time)}${event.end_time ? ` – ${formatTime(event.end_time)}` : ''}`}
                          </ThemedText>
                        ) : null}
                        {hasCapacity ? (
                          <Pressable
                            style={styles.capacityBadge}
                            onPress={() => { if (isAdmin) viewEventAttendees(event); }}
                            disabled={!isAdmin}
                          >
                            <ThemedText style={styles.capacityText}>
                              {`${currentCount}/${event.capacity}`}
                            </ThemedText>
                          </Pressable>
                        ) : null}
                        {event.description ? (
                          <ThemedText style={styles.eventDesc}>{event.description}</ThemedText>
                        ) : null}
                      </View>
                      <View style={styles.adminActions}>
                        {isAdmin ? (
                          <>
                            <Pressable style={styles.editBtn} onPress={() => openEditModal(event)}>
                              <ThemedText style={styles.editBtnText}>Edit</ThemedText>
                            </Pressable>
                            <Pressable style={styles.deleteBtn} onPress={() => handleDelete(event)}>
                              <ThemedText style={styles.deleteBtnText}>Delete</ThemedText>
                            </Pressable>
                          </>
                        ) : hasCapacity ? (
                          <Pressable
                            style={[
                              styles.joinBtn,
                              isJoined && styles.joinBtnActive,
                              joinDisabled && styles.joinBtnDisabled,
                            ]}
                            onPress={() => handleRegister(event.id)}
                            disabled={joinDisabled}
                          >
                            <ThemedText style={[
                              styles.joinBtnText,
                              isJoined && styles.joinBtnTextActive,
                              joinDisabled && styles.joinBtnTextDisabled,
                            ]}>
                              {isJoined ? 'Joined' : isFull ? 'Full' : 'Join'}
                            </ThemedText>
                          </Pressable>
                        ) : null}
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <ThemedText style={styles.emptyText}>Select a day to see events</ThemedText>
          </View>
        )}
      </ScrollView>

      {/* Add / Edit Modal (admin only) */}
      {isAdmin ? (
        <Modal visible={modalVisible} animationType="slide" transparent>
          <TouchableWithoutFeedback onPress={() => setModalVisible(false)}>
            <View style={styles.modalOverlay}>
              <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
                <View style={styles.modalCard}>
                  <ThemedText style={styles.modalTitle}>
                    {editingEvent ? 'Edit event' : 'Add event'}
                  </ThemedText>

                  <ThemedText style={styles.fieldLabel}>Title *</ThemedText>
                  <TextInput
                    style={styles.input}
                    value={form.title}
                    onChangeText={t => setForm(f => ({ ...f, title: t }))}
                    placeholder="Event title"
                  />

                  <ThemedText style={styles.fieldLabel}>Description</ThemedText>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    value={form.description}
                    onChangeText={t => setForm(f => ({ ...f, description: t }))}
                    placeholder="Optional description"
                    multiline
                    numberOfLines={3}
                  />

                  <ThemedText style={styles.fieldLabel}>Start time</ThemedText>
                  <Pressable
                    style={styles.input}
                    onPress={() => openTimePicker('start')}
                  >
                    <ThemedText style={{ fontSize: 15, color: form.start_time ? '#000' : '#999' }}>
                      {form.start_time ? formatTime(form.start_time) : 'Select start time'}
                    </ThemedText>
                  </Pressable>

                  <ThemedText style={styles.fieldLabel}>End time</ThemedText>
                  <Pressable
                    style={styles.input}
                    onPress={() => openTimePicker('end')}
                  >
                    <ThemedText style={{ fontSize: 15, color: form.end_time ? '#000' : '#999' }}>
                      {form.end_time ? formatTime(form.end_time) : 'Select end time'}
                    </ThemedText>
                  </Pressable>

                  <ThemedText style={styles.fieldLabel}>Capacity (optional)</ThemedText>
                  <TextInput
                    style={styles.input}
                    value={form.capacity}
                    onChangeText={t => setForm(f => ({ ...f, capacity: t }))}
                    placeholder="Max attendees"
                    keyboardType="number-pad"
                  />

                  <View style={styles.modalActions}>
                    <Pressable
                      style={[styles.modalBtn, styles.cancelBtn]}
                      onPress={() => setModalVisible(false)}
                    >
                      <ThemedText style={styles.cancelBtnText}>Cancel</ThemedText>
                    </Pressable>
                    <Pressable
                      style={[styles.modalBtn, styles.saveBtn]}
                      onPress={handleSave}
                      disabled={saving}
                    >
                      {saving
                        ? <ActivityIndicator color="#fff" />
                        : <ThemedText style={styles.saveBtnText}>
                            {editingEvent ? 'Save changes' : 'Add event'}
                          </ThemedText>
                      }
                    </Pressable>
                  </View>
                </View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </Modal>
      ) : null}

      {/* Time Picker Modal (admin only) */}
      {isAdmin ? (
        <Modal visible={timePickerVisible} transparent animationType="slide">
          <TouchableWithoutFeedback onPress={() => setTimePickerVisible(false)}>
            <View style={styles.timePickerOverlay}>
              <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
                <View style={styles.timePickerContent}>
                  <View style={styles.timePickerHeader}>
                    <Pressable onPress={() => setTimePickerVisible(false)}>
                      <ThemedText style={styles.timePickerClose}>Cancel</ThemedText>
                    </Pressable>
                    <ThemedText style={styles.timePickerTitle}>
                      {`Select ${timePickerMode} time`}
                    </ThemedText>
                    <Pressable onPress={() => {
                      if (scrolledTime) {
                        if (timePickerMode === 'start') {
                          setForm(f => ({ ...f, start_time: scrolledTime }));
                        } else {
                          setForm(f => ({ ...f, end_time: scrolledTime }));
                        }
                      }
                      setScrolledTime(null);
                      setTimePickerVisible(false);
                      setTimeout(() => {
                        setModalVisible(true);
                      }, 50);
                    }}>
                      <ThemedText style={[styles.timePickerClose, { color: GREEN }]}>Done</ThemedText>
                    </Pressable>
                  </View>

                  <FlatList
                    ref={timeScrollRef}
                    data={times}
                    keyExtractor={(item, index) => `time-${index}`}
                    snapToInterval={50}
                    decelerationRate="fast"
                    scrollEventThrottle={16}
                    getItemLayout={(data, index) => ({
                      length: 50,
                      offset: 50 * index,
                      index,
                    })}
                    onScrollToIndexFailed={() => {}}
                    onScroll={handleTimeScroll}
                    renderItem={({ item }) => (
                      <Pressable
                        style={styles.timeItem}
                        onPress={() => handleTimeSelect(item)}
                      >
                        <ThemedText
                          style={[
                            styles.timeItemText,
                            scrolledTime === item && styles.timeItemSelected,
                          ]}
                        >
                          {formatTime(item)}
                        </ThemedText>
                      </Pressable>
                    )}
                    style={styles.timePickerScroll}
                  />
                </View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </Modal>
      ) : null}

      {/* Event Attendees Modal (admin only) */}
      {isAdmin ? (
        <Modal visible={attendeesModalVisible} animationType="slide" transparent>
          <TouchableWithoutFeedback onPress={() => setAttendeesModalVisible(false)}>
            <View style={styles.modalOverlay}>
              <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
                <View style={styles.modalCard}>
                  <View style={styles.attendeesHeader}>
                    <ThemedText style={styles.modalTitle}>
                      {selectedEventForAttendees?.title ?? ''}
                    </ThemedText>
                    <Pressable onPress={() => setAttendeesModalVisible(false)}>
                      <ThemedText style={styles.closeBtn}>✕</ThemedText>
                    </Pressable>
                  </View>

                  <ThemedText style={styles.attendeesCount}>
                    {`${eventAttendees.length} attendee${eventAttendees.length !== 1 ? 's' : ''}${selectedEventForAttendees?.capacity ? ` / ${selectedEventForAttendees.capacity}` : ''}`}
                  </ThemedText>

                  {attendeesLoading ? (
                    <ActivityIndicator style={{ marginTop: 20 }} />
                  ) : eventAttendees.length === 0 ? (
                    <ThemedText style={{ marginTop: 20 }}>No one has joined yet</ThemedText>
                  ) : (
                    <ScrollView style={styles.attendeesList}>
                      {eventAttendees.map((attendee, index) => {
                        const firstName = attendee.first_name || 'Unknown';
                        const lastName = attendee.last_name || '';
                        const fullName = `${firstName} ${lastName}`.trim();
                        return (
                          <View key={`attendee-${attendee.user_id}-${index}`} style={styles.attendeeRow}>
                            <View style={styles.attendeeInfo}>
                              <ThemedText style={styles.attendeeName}>
                                {fullName}
                              </ThemedText>
                            </View>
                          </View>
                        );
                      })}
                    </ScrollView>
                  )}
                </View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </Modal>
      ) : null}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingBottom: 40 },
  calendar: {
    marginTop: 60,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 20,
    maxWidth: 400,
    alignSelf: 'center',
    width: '100%',
  },
  eventsSection: {
    gap: 12,
    paddingHorizontal: 16,
    maxWidth: 400,
    width: '100%',
    alignSelf: 'center',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  dateHeading: { fontSize: 16, fontWeight: '600', flex: 1 },
  addBtn: {
    backgroundColor: GREEN,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
  },
  addBtnText: { fontSize: 13, fontWeight: '600', color: '#fff' },
  eventCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    backgroundColor: 'rgba(0,0,0,0.02)',
  },
  eventDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: GREEN,
    marginTop: 5,
  },
  eventContent: { flex: 1, gap: 4, maxWidth: 400, width: '100%' },
  eventTitle: { fontSize: 15, fontWeight: '600' },
  eventTime: { fontSize: 13, opacity: 0.6 },
  eventCapacity: { fontSize: 12, opacity: 0.5, fontStyle: 'italic' },
  capacityBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: 'rgba(11,205,76,0.1)',
    borderWidth: 1,
    borderColor: GREEN,
    alignSelf: 'flex-start',
  },
  capacityText: {
    fontSize: 12,
    fontWeight: '600',
    color: GREEN,
  },
  eventDesc: { fontSize: 14, opacity: 0.75, lineHeight: 20 },
  adminActions: { gap: 6, alignItems: 'flex-end' },
  editBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.15)',
  },
  editBtnText: { fontSize: 12 },
  deleteBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: 'rgba(220,50,50,0.1)',
  },
  deleteBtnText: { fontSize: 12, color: '#dc3232' },
  joinBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: GREEN,
  },
  joinBtnActive: {
    backgroundColor: GREEN,
  },
  joinBtnText: { fontSize: 12, color: GREEN, fontWeight: '600' },
  joinBtnTextActive: { color: '#fff' },
  joinBtnDisabled: {
    borderColor: 'rgba(0,0,0,0.2)',
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  joinBtnTextDisabled: {
    color: 'rgba(0,0,0,0.4)',
  },
  emptyState: { paddingVertical: 30, alignItems: 'center' },
  emptyText: { opacity: 0.5, fontSize: 14 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
    alignItems: 'center',
    width: '100%',
    maxWidth: 500,
    marginLeft: 'auto',
    marginRight: 'auto',
  },
  modalCard: {
    marginLeft: 'auto',
    marginRight: 'auto',
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    gap: 8,
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: { fontSize: 18, color: '#000000', fontWeight: '600', marginBottom: 8 },
  fieldLabel: { fontSize: 13, color: '#000000', marginTop: 4 },
  input: {
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.15)',
    borderRadius: 8,
    padding: 10,
    fontSize: 15,
    opacity: 0.6,
  },
  textArea: { height: 80, textAlignVertical: 'top' },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  modalBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelBtn: { borderWidth: 1, borderColor: 'rgba(0,0,0,0.15)' },
  cancelBtnText: { color: '#000000' },
  saveBtn: { backgroundColor: GREEN },
  saveBtnText: { color: '#fff', fontWeight: '600' },
  timePickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  timePickerContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 20,
  },
  timePickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  timePickerTitle: { fontSize: 18, fontWeight: '600' },
  timePickerClose: { fontSize: 16, color: '#999' },
  timePickerScroll: {
    height: 250,
  },
  timeItem: {
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  timeItemText: {
    fontSize: 16,
    color: '#ccc',
  },
  timeItemSelected: {
    fontSize: 18,
    fontWeight: '600',
    color: GREEN,
  },
  attendeesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  closeBtn: {
    fontSize: 24,
    fontWeight: '400',
    color: '#000',
  },
  attendeesCount: {
    fontSize: 14,
    marginBottom: 16,
    color: '#000',
  },
  attendeesList: {
    maxHeight: 300,
  },
  attendeeRow: {
    flexDirection: 'row',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.08)',
  },
  attendeeInfo: {
    flex: 1,
    gap: 4,
  },
  attendeeName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
  },
});