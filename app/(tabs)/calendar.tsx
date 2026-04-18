import { AttendeesModal } from '@/components/calendar/AttendeesModal';
import { EventCard } from '@/components/calendar/EventCard';
import { EventFormModal } from '@/components/calendar/EventFormModal';
import { GREEN, styles } from '@/components/calendar/styles';
import { TimePickerModal } from '@/components/calendar/TimePickerModal';
import { Attendee, CalendarEvent, EventForm, emptyForm } from '@/components/calendar/types';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { supabase } from '@/supabaseClient';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { Calendar } from 'react-native-calendars';

export default function CalendarScreen() {
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [markedDates, setMarkedDates] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [registrations, setRegistrations] = useState<Record<string, boolean>>({});
  const [attendeeCounts, setAttendeeCounts] = useState<Record<string, number>>({});

  // Add/edit modal state
  const [modalVisible, setModalVisible] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [form, setForm] = useState<EventForm>(emptyForm);
  const [saving, setSaving] = useState(false);

  // Time picker state
  const [timePickerVisible, setTimePickerVisible] = useState(false);
  const [timePickerMode, setTimePickerMode] = useState<'start' | 'end'>('start');

  // Attendees modal state
  const [attendeesModalVisible, setAttendeesModalVisible] = useState(false);
  const [selectedEventForAttendees, setSelectedEventForAttendees] = useState<CalendarEvent | null>(null);
  const [eventAttendees, setEventAttendees] = useState<Attendee[]>([]);
  const [attendeesLoading, setAttendeesLoading] = useState(false);

  const canManage = isAdmin && isActive;

  useEffect(() => {
    fetchUser();
    fetchAllEvents();
    checkProfile();
  }, []);

  const fetchUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setUserId(user?.id ?? null);
  };

  const checkProfile = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, status')
      .eq('id', user.id)
      .single();
    setIsAdmin(['admin', 'trainer', 'staff'].includes(profile?.role ?? ''));
    setIsActive(profile?.status === 'active');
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
      if (userId) fetchUserRegistrations(data.map(e => e.id));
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
    data?.forEach(reg => { regs[reg.event_id] = true; });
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
    if (!canManage) return;
    setEditingEvent(null);
    setForm(emptyForm);
    setModalVisible(true);
  };

  const openEditModal = (event: CalendarEvent) => {
    if (!canManage) return;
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
    if (!canManage) return;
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
    if (!canManage) return;
    const { error } = await supabase.from('events').delete().eq('id', event.id);
    if (error) {
      Alert.alert('Error deleting event', error.message);
    } else {
      await fetchAllEvents();
      await fetchEventsForDate(selectedDate);
    }
  };

  const handleDelete = (event: CalendarEvent) => {
    if (!canManage) return;
    if (Platform.OS === 'web') {
      if (!window.confirm(`Delete "${event.title}"?`)) return;
      deleteEvent(event);
    } else {
      Alert.alert(
        'Delete event',
        `Are you sure you want to delete "${event.title}"?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: () => deleteEvent(event) },
        ]
      );
    }
  };

  const handleRegister = async (eventId: string) => {
    if (!userId) {
      Alert.alert('Please sign in to register for events');
      return;
    }
    if (!isActive) {
      Alert.alert('Account inactive', 'Your account is inactive. Please contact staff to reactivate it.');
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
    if (!canManage) return;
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
    return d.toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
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
        {!isActive && userId && (
          <View style={{
            backgroundColor: 'rgba(220,50,50,0.08)',
            padding: 12,
            marginHorizontal: 16,
            marginTop: 70,
            borderRadius: 10,
            maxWidth: 400,
            alignSelf: 'center',
            width: '100%',
          }}>
            <ThemedText style={{ color: '#dc3232', fontWeight: '600', textAlign: 'center' }}>
              Your account is inactive. Contact staff to reactivate.
            </ThemedText>
          </View>
        )}

        <Calendar
          onDayPress={handleDayPress}
          markedDates={markedDates}
          theme={{
            todayTextColor: GREEN,
            selectedDayBackgroundColor: GREEN,
            arrowColor: GREEN,
            dotColor: GREEN,
          }}
          style={[styles.calendar, !isActive && userId ? { marginTop: 12 } : null]}
        />

        {selectedDate ? (
          <View style={styles.eventsSection}>
            <View style={styles.dateRow}>
              <ThemedText style={styles.dateHeading}>{formatDate(selectedDate)}</ThemedText>
              {canManage && (
                <Pressable style={styles.addBtn} onPress={openAddModal}>
                  <ThemedText style={styles.addBtnText}>+ Add</ThemedText>
                </Pressable>
              )}
            </View>

            {eventsLoading ? (
              <ActivityIndicator style={{ marginTop: 20 }} />
            ) : events.length === 0 ? (
              <View style={styles.emptyState}>
                <ThemedText style={styles.emptyText}>No events on this day</ThemedText>
              </View>
            ) : (
              <View>
                {events.map(event => (
                  <EventCard
                    key={event.id}
                    event={event}
                    isAdmin={canManage}
                    isActive={isActive} 
                    isJoined={!!registrations[event.id]}
                    currentCount={attendeeCounts[event.id] ?? 0}
                    onEdit={openEditModal}
                    onDelete={handleDelete}
                    onRegister={handleRegister}
                    onViewAttendees={viewEventAttendees}
                  />
                ))}
              </View>
            )}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <ThemedText style={styles.emptyText}>Select a day to see events</ThemedText>
          </View>
        )}
      </ScrollView>

      {canManage && (
        <>
          <EventFormModal
            visible={modalVisible}
            onClose={() => setModalVisible(false)}
            onSave={handleSave}
            onOpenTimePicker={openTimePicker}
            form={form}
            setForm={setForm}
            editingEvent={editingEvent}
            saving={saving}
          />

          <TimePickerModal
            visible={timePickerVisible}
            mode={timePickerMode}
            onClose={() => setTimePickerVisible(false)}
            onSelect={handleTimeSelect}
          />

          <AttendeesModal
            visible={attendeesModalVisible}
            onClose={() => setAttendeesModalVisible(false)}
            event={selectedEventForAttendees}
            attendees={eventAttendees}
            loading={attendeesLoading}
          />
        </>
      )}
    </ThemedView>
  );
}