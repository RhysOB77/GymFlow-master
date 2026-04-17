import { ThemedText } from '@/components/themed-text';
import React, { useMemo, useRef, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, View } from 'react-native';

interface DatePickerProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: (dateString: string) => void;
  initialDate?: string; // Format: YYYY-MM-DD
  minAge?: number; // Minimum age allowed (default: 13)
  maxYearsBack?: number; // How many years back to show (default: 100)
  accentColor?: string;
}

const GREEN = '#0BCD4C';

export const DatePicker = ({
  visible,
  onClose,
  onConfirm,
  initialDate,
  minAge = 13,
  maxYearsBack = 100,
  accentColor = GREEN,
}: DatePickerProps) => {
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<number | null>(null);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const yearScrollRef = useRef<FlatList>(null) as React.RefObject<FlatList>;
  const monthScrollRef = useRef<FlatList>(null) as React.RefObject<FlatList>;
  const dayScrollRef = useRef<FlatList>(null) as React.RefObject<FlatList>;

  const getDaysInMonth = (year: number, month: number) => {
    return new Date(year, month, 0).getDate();
  };

  const generateYears = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let i = currentYear - maxYearsBack; i <= currentYear - minAge; i++) {
      years.push(i);
    }
    // empty spacers at start and end
    return [null, null, ...years, null, null] as (number | null)[];
  }, [maxYearsBack, minAge]);

  const generateMonths = useMemo(() => {
    const months = Array.from({ length: 12 }, (_, i) => i + 1);
    return [null, null, ...months, null, null] as (number | null)[];
  }, []);

  const generateDays = useMemo(() => {
    if (!selectedYear || !selectedMonth) {
      const days = Array.from({ length: 31 }, (_, i) => i + 1);
      return [null, null, ...days, null, null] as (number | null)[];
    }
    const maxDays = getDaysInMonth(selectedYear, selectedMonth);
    const days = Array.from({ length: maxDays }, (_, i) => i + 1);
    return [null, null, ...days, null, null] as (number | null)[];
  }, [selectedYear, selectedMonth]);

  React.useEffect(() => {
    if (visible) {
      if (initialDate) {
        const [year, month, day] = initialDate.split('-').map(Number);
        setSelectedYear(year);
        setSelectedMonth(month);
        setSelectedDay(day);
      } else {
        const now = new Date();
        setSelectedYear(now.getFullYear() - 18);
        setSelectedMonth(now.getMonth() + 1);
        setSelectedDay(now.getDate());
      }
    }
  }, [visible]);

  const handleConfirmDate = () => {
    if (selectedYear && selectedMonth && selectedDay) {
      const dateStr = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${String(selectedDay).padStart(2, '0')}`;
      onConfirm(dateStr);
      onClose();
    }
  };

  const handleCancel = () => {
    onClose();
  };

  const scrollToPosition = (ref: React.RefObject<FlatList>, index: number) => {
    if (index >= 0 && ref.current) {
      ref.current.scrollToIndex({ index, animated: false });
    }
  };

  React.useEffect(() => {
    if (visible && selectedYear && selectedMonth && selectedDay) {
      setTimeout(() => {
        const yearIndex = generateYears.indexOf(selectedYear);
        scrollToPosition(yearScrollRef, yearIndex);
        
        const monthIndex = generateMonths.indexOf(selectedMonth);
        scrollToPosition(monthScrollRef, monthIndex);
        
        const dayIndex = generateDays.indexOf(selectedDay);
        scrollToPosition(dayScrollRef, dayIndex);
      }, 150);
    }
  }, [visible, selectedYear, selectedMonth, selectedDay, generateYears, generateMonths, generateDays]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={[styles.modalHeader, { borderBottomColor: '#e0e0e0' }]}>
            <Pressable onPress={handleCancel}>
              <ThemedText style={styles.modalClose}>Cancel</ThemedText>
            </Pressable>
            <ThemedText style={styles.modalTitle}>Select Date</ThemedText>
            <Pressable onPress={handleConfirmDate}>
              <ThemedText style={[styles.modalConfirm, { color: accentColor }]}>Done</ThemedText>
            </Pressable>
          </View>

          <View style={styles.pickerContainer}>
            {/* Year Picker */}
            <View style={styles.pickerColumn}>
              <ThemedText style={styles.pickerLabel}>Year</ThemedText>
              <FlatList
                ref={yearScrollRef}
                data={generateYears}
                keyExtractor={(item, index) => item === null ? `spacer-${index}` : String(item)}
                snapToInterval={40}
                decelerationRate="fast"
                scrollEventThrottle={16}
                getItemLayout={(data, index) => ({
                  length: 40,
                  offset: 40 * index,
                  index,
                })}
                onScrollToIndexFailed={() => {}}
                onMomentumScrollEnd={(event) => {
                  const y = event.nativeEvent.contentOffset.y;
                  const index = Math.round(y / 40);
                  const item = generateYears[Math.max(0, Math.min(index, generateYears.length - 1))];
                  if (item !== null) {
                    setSelectedYear(item);
                  }
                }}
                renderItem={({ item }) => (
                  <View style={styles.pickerItem}>
                    {item !== null && (
                      <ThemedText
                        style={[
                          styles.pickerItemText,
                          selectedYear === item && [styles.pickerItemTextSelected, { color: accentColor }],
                        ]}
                      >
                        {item}
                      </ThemedText>
                    )}
                  </View>
                )}
                style={styles.pickerScroll}
              />
            </View>

            {/* Month Picker */}
            <View style={styles.pickerColumn}>
              <ThemedText style={styles.pickerLabel}>Month</ThemedText>
              <FlatList
                ref={monthScrollRef}
                data={generateMonths}
                keyExtractor={(item, index) => item === null ? `spacer-${index}` : String(item)}
                snapToInterval={40}
                decelerationRate="fast"
                scrollEventThrottle={16}
                getItemLayout={(data, index) => ({
                  length: 40,
                  offset: 40 * index,
                  index,
                })}
                onScrollToIndexFailed={() => {}}
                onMomentumScrollEnd={(event) => {
                  const y = event.nativeEvent.contentOffset.y;
                  const index = Math.round(y / 40);
                  const item = generateMonths[Math.max(0, Math.min(index, generateMonths.length - 1))];
                  if (item !== null) {
                    setSelectedMonth(item);
                  }
                }}
                renderItem={({ item }) => (
                  <View style={styles.pickerItem}>
                    {item !== null && (
                      <ThemedText
                        style={[
                          styles.pickerItemText,
                          selectedMonth === item && [styles.pickerItemTextSelected, { color: accentColor }],
                        ]}
                      >
                        {String(item).padStart(2, '0')}
                      </ThemedText>
                    )}
                  </View>
                )}
                style={styles.pickerScroll}
              />
            </View>

            {/* Day Picker */}
            <View style={styles.pickerColumn}>
              <ThemedText style={styles.pickerLabel}>Day</ThemedText>
              <FlatList
                ref={dayScrollRef}
                data={generateDays}
                keyExtractor={(item, index) => item === null ? `spacer-${index}` : String(item)}
                snapToInterval={40}
                decelerationRate="fast"
                scrollEventThrottle={16}
                getItemLayout={(data, index) => ({
                  length: 40,
                  offset: 40 * index,
                  index,
                })}
                onScrollToIndexFailed={() => {}}
                onMomentumScrollEnd={(event) => {
                  const y = event.nativeEvent.contentOffset.y;
                  const index = Math.round(y / 40);
                  const item = generateDays[Math.max(0, Math.min(index, generateDays.length - 1))];
                  if (item !== null) {
                    setSelectedDay(item);
                  }
                }}
                renderItem={({ item }) => (
                  <View style={styles.pickerItem}>
                    {item !== null && (
                      <ThemedText
                        style={[
                          styles.pickerItemText,
                          selectedDay === item && [styles.pickerItemTextSelected, { color: accentColor }],
                        ]}
                      >
                        {String(item).padStart(2, '0')}
                      </ThemedText>
                    )}
                  </View>
                )}
                style={styles.pickerScroll}
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  modalTitle: { fontSize: 18, fontWeight: '600', color: '#000' },
  modalClose: { fontSize: 16, color: '#000' },
  modalConfirm: { fontSize: 16, fontWeight: '600' },
  pickerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 20,
    height: 250,
  },
  pickerColumn: {
    flex: 1,
    alignItems: 'center',
  },
  pickerLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
  },
  pickerScroll: {
    flex: 1,
    paddingVertical: 100,
  },
  pickerItem: {
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickerItemText: {
    fontSize: 16,
    color: '#ccc',
  },
  pickerItemTextSelected: {
    fontSize: 18,
    fontWeight: '600',
  },
});