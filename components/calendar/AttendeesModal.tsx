import { ThemedText } from '@/components/themed-text';
import {
    ActivityIndicator,
    Modal,
    Pressable,
    ScrollView,
    TouchableWithoutFeedback,
    View,
} from 'react-native';
import { styles } from './styles';
import { Attendee, CalendarEvent } from './types';

type Props = {
  visible: boolean;
  onClose: () => void;
  event: CalendarEvent | null;
  attendees: Attendee[];
  loading: boolean;
};

export function AttendeesModal({ visible, onClose, event, attendees, loading }: Props) {
  return (
    <Modal visible={visible} animationType="slide" transparent>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.modalOverlay}>
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalCard}>
              <View style={styles.attendeesHeader}>
                <ThemedText style={styles.modalTitle}>
                  {event?.title ?? ''}
                </ThemedText>
                <Pressable onPress={onClose}>
                  <ThemedText style={styles.closeBtn}>✕</ThemedText>
                </Pressable>
              </View>

              <ThemedText style={styles.attendeesCount}>
                {`${attendees.length} attendee${attendees.length !== 1 ? 's' : ''}${event?.capacity ? ` / ${event.capacity}` : ''}`}
              </ThemedText>

              {loading ? (
                <ActivityIndicator style={{ marginTop: 20 }} />
              ) : attendees.length === 0 ? (
                <ThemedText style={{ marginTop: 20 }}>No one has joined yet</ThemedText>
              ) : (
                <ScrollView style={styles.attendeesList}>
                  {attendees.map((attendee, index) => {
                    const firstName = attendee.first_name || 'Unknown';
                    const lastName = attendee.last_name || '';
                    const fullName = `${firstName} ${lastName}`.trim();
                    return (
                      <View
                        key={`attendee-${attendee.user_id}-${index}`}
                        style={styles.attendeeRow}
                      >
                        <View style={styles.attendeeInfo}>
                          <ThemedText style={styles.attendeeName}>{fullName}</ThemedText>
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
  );
}