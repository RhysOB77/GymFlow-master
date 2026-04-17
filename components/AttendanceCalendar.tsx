import { ThemedText } from '@/components/themed-text';
import { supabase } from '@/supabaseClient';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

const GREEN = '#0BCD4C';
const GREEN_DIM = 'rgba(11,205,76,0.12)';

type Props = {
  userId: string;
  refreshKey?: number; // 👈 add this
};

export default function AttendanceCalendar({ userId, refreshKey }: Props) { // 👈 destructure it
  const [attendedDays, setAttendedDays] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [totalVisits, setTotalVisits] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);

  useEffect(() => {
    if (!userId) return;

    const loadAttendance = async () => {
      await supabase.auth.refreshSession();
      setLoading(true);
      setAttendedDays(new Set());
      setTotalVisits(0);
      setCurrentStreak(0);

      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
      const { data } = await supabase
        .from('attendance')
        .select('checked_in_at')
        .eq('user_id', userId)
        .gte('checked_in_at', thirtyDaysAgo);

      // console.log('loadAttendance fired, refreshKey:', refreshKey, 'rows:', data?.length);
      const days = new Set<string>();
      data?.forEach(r => {
        const d = new Date(r.checked_in_at);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        days.add(key);
      });

      setAttendedDays(days);
      setTotalVisits(days.size);

      // Streak: count consecutive days backwards from today
      let streak = 0;
      const today = new Date();
      for (let i = 0; i < 30; i++) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        if (days.has(key)) {
          streak++;
        } else if (i === 0) {
          continue; // today not visited yet, check yesterday
        } else {
          break;
        }
      }
      setCurrentStreak(streak);
      setLoading(false);
    };

    loadAttendance();
  }, [userId, refreshKey]);

  // Build 30-day calendar grid aligned to weekday columns (Sun–Sat)
  const buildCalendarDays = () => {
    const today = new Date();
    const days: { key: string; date: number; attended: boolean; isToday: boolean }[] = [];

    for (let i = 29; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      days.push({
        key,
        date: d.getDate(),
        attended: attendedDays.has(key),
        isToday: i === 0,
      });
    }

    const firstDay = new Date(today);
    firstDay.setDate(today.getDate() - 29);
    const startDow = firstDay.getDay();
    const padded: (typeof days[0] | null)[] = [
      ...Array(startDow).fill(null),
      ...days,
    ];
    return padded;
  };

  const calendarDays = buildCalendarDays();

  return (
    <View style={styles.calendarSection}>
      <View style={styles.calendarHeader}>
        <ThemedText style={styles.calendarTitle}>My Attendance</ThemedText>
        <ThemedText style={styles.calendarSub}>Last 30 days</ThemedText>
      </View>

      {loading ? (
        <ActivityIndicator size="small" color={GREEN} style={{ marginVertical: 16 }} />
      ) : (
        <>
          {/* Stats row */}
          <View style={styles.statsRow}>
            <View style={styles.statPill}>
              <ThemedText style={styles.statPillValue}>{totalVisits}</ThemedText>
              <ThemedText style={styles.statPillLabel}>visits</ThemedText>
            </View>
            <View style={styles.statPill}>
              <ThemedText style={styles.statPillValue}>{currentStreak}</ThemedText>
              <ThemedText style={styles.statPillLabel}>day streak</ThemedText>
            </View>
            <View style={styles.statPill}>
              <ThemedText style={styles.statPillValue}>
                {Math.round((totalVisits / 30) * 100)}%
              </ThemedText>
              <ThemedText style={styles.statPillLabel}>attendance</ThemedText>
            </View>
          </View>

          {/* Day of week labels */}
          <View style={styles.dowRow}>
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
              <View key={i} style={styles.dowCell}>
                <ThemedText style={styles.dowLabel}>{d}</ThemedText>
              </View>
            ))}
          </View>

          {/* Calendar grid */}
          <View style={styles.calendarGrid}>
            {calendarDays.map((day, i) => (
              <View key={i} style={styles.dayCell}>
                {day === null ? (
                  <View style={styles.dayEmpty} />
                ) : (
                  <View style={[
                    styles.dayDot,
                    day.attended && styles.dayDotAttended,
                    day.isToday && !day.attended && styles.dayDotToday,
                  ]}>
                    <ThemedText style={[
                      styles.dayNumber,
                      day.attended && styles.dayNumberAttended,
                      day.isToday && !day.attended && styles.dayNumberToday,
                    ]}>
                      {day.date}
                    </ThemedText>
                  </View>
                )}
              </View>
            ))}
          </View>

          {/* Legend */}
          <View style={styles.legend}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: GREEN }]} />
              <ThemedText style={styles.legendLabel}>Attended</ThemedText>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { borderWidth: 1.5, borderColor: GREEN, backgroundColor: 'transparent' }]} />
              <ThemedText style={styles.legendLabel}>Today</ThemedText>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: 'rgba(0,0,0,0.08)' }]} />
              <ThemedText style={styles.legendLabel}>Missed</ThemedText>
            </View>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  calendarSection: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: GREEN_DIM,
    borderRadius: 20,
    padding: 20,
    gap: 14,
  },
  calendarHeader: { gap: 2 },
  calendarTitle: { fontSize: 16, fontWeight: '700' },
  calendarSub: { fontSize: 12, opacity: 0.45 },
  statsRow: { flexDirection: 'row', gap: 8 },
  statPill: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.05)',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 2,
  },
  statPillValue: { fontSize: 18, fontWeight: '800', color: GREEN, letterSpacing: -0.5 },
  statPillLabel: { fontSize: 10, opacity: 0.5, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.3 },
  dowRow: { flexDirection: 'row' },
  dowCell: { flex: 1, alignItems: 'center', marginBottom: 4 },
  dowLabel: { fontSize: 10, fontWeight: '700', opacity: 0.35, textTransform: 'uppercase' },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 2,
  },
  dayEmpty: { width: '100%', aspectRatio: 1 },
  dayDot: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.06)',
  },
  dayDotAttended: { backgroundColor: GREEN },
  dayDotToday: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: GREEN },
  dayNumber: { fontSize: 11, fontWeight: '600', opacity: 0.4 },
  dayNumberAttended: { color: '#fff', opacity: 1, fontWeight: '700' },
  dayNumberToday: { color: GREEN, opacity: 1, fontWeight: '700' },
  legend: { flexDirection: 'row', gap: 16, justifyContent: 'center', paddingTop: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendLabel: { fontSize: 11, opacity: 0.5, fontWeight: '500' },
});