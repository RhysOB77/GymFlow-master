import { ThemedText } from '@/components/themed-text';
import {
    ActivityIndicator,
    Modal,
    Pressable,
    TextInput,
    TouchableWithoutFeedback,
    View,
} from 'react-native';
import { styles } from './styles';
import { CalendarEvent, EventForm, formatTime } from './types';

type Props = {
  visible: boolean;
  onClose: () => void;
  onSave: () => void;
  onOpenTimePicker: (mode: 'start' | 'end') => void;
  form: EventForm;
  setForm: React.Dispatch<React.SetStateAction<EventForm>>;
  editingEvent: CalendarEvent | null;
  saving: boolean;
};

export function EventFormModal({
  visible,
  onClose,
  onSave,
  onOpenTimePicker,
  form,
  setForm,
  editingEvent,
  saving,
}: Props) {
  return (
    <Modal visible={visible} animationType="slide" transparent>
      <TouchableWithoutFeedback onPress={onClose}>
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
              <Pressable style={styles.input} onPress={() => onOpenTimePicker('start')}>
                <ThemedText style={{ fontSize: 15, color: form.start_time ? '#000' : '#999' }}>
                  {form.start_time ? formatTime(form.start_time) : 'Select start time'}
                </ThemedText>
              </Pressable>

              <ThemedText style={styles.fieldLabel}>End time</ThemedText>
              <Pressable style={styles.input} onPress={() => onOpenTimePicker('end')}>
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
                <Pressable style={[styles.modalBtn, styles.cancelBtn]} onPress={onClose}>
                  <ThemedText style={styles.cancelBtnText}>Cancel</ThemedText>
                </Pressable>
                <Pressable
                  style={[styles.modalBtn, styles.saveBtn]}
                  onPress={onSave}
                  disabled={saving}
                >
                  {saving
                    ? <ActivityIndicator color="#fff" />
                    : <ThemedText style={styles.saveBtnText}>
                        {editingEvent ? 'Save changes' : 'Add event'}
                      </ThemedText>}
                </Pressable>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}