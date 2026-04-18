import { ThemedText } from '@/components/themed-text';
import { Pressable, View } from 'react-native';
import { styles } from './styles';
import { CalendarEvent, formatTime } from './types';

type Props = {
  event: CalendarEvent;
  isAdmin: boolean;
  isActive: boolean;
  isJoined: boolean;
  currentCount: number;
  onEdit: (event: CalendarEvent) => void;
  onDelete: (event: CalendarEvent) => void;
  onRegister: (eventId: string) => void;
  onViewAttendees: (event: CalendarEvent) => void;
};

export function EventCard({
  event,
  isAdmin,
  isActive,
  isJoined,
  currentCount,
  onEdit,
  onDelete,
  onRegister,
  onViewAttendees,
}: Props) {
  const hasCapacity = !!(event.capacity && event.capacity > 0);
  const hasTime = !!(event.start_time || event.end_time);
  const isFull = !!(event.capacity && event.capacity > 0 && currentCount >= event.capacity);
  const joinDisabled = isFull && !isJoined;

  return (
    <View style={styles.eventCard}>
      <View style={styles.eventDot} />
      <View style={styles.eventContent}>
        <ThemedText style={styles.eventTitle}>{event.title}</ThemedText>

        {hasTime && (
          <ThemedText style={styles.eventTime}>
            {`${formatTime(event.start_time)}${event.end_time ? ` – ${formatTime(event.end_time)}` : ''}`}
          </ThemedText>
        )}

        {hasCapacity && (
          <Pressable
            style={styles.capacityBadge}
            onPress={() => { if (isAdmin) onViewAttendees(event); }}
            disabled={!isAdmin}
          >
            <ThemedText style={styles.capacityText}>
              {`${currentCount}/${event.capacity}`}
            </ThemedText>
          </Pressable>
        )}

        {event.description ? (
          <ThemedText style={styles.eventDesc}>{event.description}</ThemedText>
        ) : null}
      </View>

      <View style={styles.adminActions}>
        {isAdmin ? (
          <>
            <Pressable style={styles.editBtn} onPress={() => onEdit(event)}>
              <ThemedText style={styles.editBtnText}>Edit</ThemedText>
            </Pressable>
            <Pressable style={styles.deleteBtn} onPress={() => onDelete(event)}>
              <ThemedText style={styles.deleteBtnText}>Delete</ThemedText>
            </Pressable>
          </>
        ) : hasCapacity && isActive ? (   // ← only change on this line
          <Pressable
            style={[
              styles.joinBtn,
              isJoined && styles.joinBtnActive,
              joinDisabled && styles.joinBtnDisabled,
            ]}
            onPress={() => onRegister(event.id)}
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
}