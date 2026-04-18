import { ThemedText } from '@/components/themed-text';
import { useRef, useState } from 'react';
import {
    FlatList,
    Modal,
    Pressable,
    TouchableWithoutFeedback,
    View,
} from 'react-native';
import { GREEN, styles } from './styles';
import { formatTime } from './types';

const generateTimes = () => {
  const times: string[] = [];
  for (let h = 0; h < 24; h++) {
    for (let m = 0; m < 60; m += 15) {
      times.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
    }
  }
  return times;
};

const TIMES = generateTimes();

type Props = {
  visible: boolean;
  mode: 'start' | 'end';
  onClose: () => void;
  onSelect: (time: string) => void;
};

export function TimePickerModal({ visible, mode, onClose, onSelect }: Props) {
  const [scrolledTime, setScrolledTime] = useState<string | null>(null);
  const timeScrollRef = useRef<FlatList>(null);

  const handleTimeScroll = (event: any) => {
    const y = event.nativeEvent.contentOffset.y;
    const index = Math.round(y / 50);
    setScrolledTime(TIMES[Math.max(0, Math.min(index, TIMES.length - 1))]);
  };

  const handleDone = () => {
    if (scrolledTime) onSelect(scrolledTime);
    setScrolledTime(null);
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.modalOverlay}>
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            <View style={styles.timePickerContent}>
              <View style={styles.timePickerHeader}>
                <Pressable onPress={onClose}>
                  <ThemedText style={styles.timePickerClose}>Cancel</ThemedText>
                </Pressable>
                <ThemedText style={styles.timePickerTitle}>
                  {`Select ${mode} time`}
                </ThemedText>
                <Pressable onPress={handleDone}>
                  <ThemedText style={[styles.timePickerClose, { color: GREEN }]}>Done</ThemedText>
                </Pressable>
              </View>

              <FlatList
                ref={timeScrollRef}
                data={TIMES}
                keyExtractor={(item, index) => `time-${index}`}
                snapToInterval={50}
                decelerationRate="fast"
                scrollEventThrottle={16}
                getItemLayout={(_, index) => ({ length: 50, offset: 50 * index, index })}
                onScrollToIndexFailed={() => {}}
                onScroll={handleTimeScroll}
                renderItem={({ item }) => (
                  <Pressable style={styles.timeItem} onPress={() => onSelect(item)}>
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
  );
}