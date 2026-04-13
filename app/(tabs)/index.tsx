import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { supabase } from '@/supabaseClient';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Dimensions, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

const GREEN = '#0BCD4C';
const GREEN_DIM = 'rgba(11,205,76,0.12)';

export default function Index() {
  const [userId, setUserId] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [activity, setActivity] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [attendedDays, setAttendedDays] = useState<Set<string>>(new Set());
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [totalVisits, setTotalVisits] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);

  const qrSize = Math.min(Dimensions.get('window').width - 120, 260);

  const loadForUser = async (uid: string) => {
    // Profile
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, status')
      .eq('id', uid)
      .maybeSingle();
    setRole(profile?.role ?? null);
    setActivity(profile?.status ?? null);
    setLoading(false);

    // Attendance — always scoped to uid
    setAttendanceLoading(true);
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const { data } = await supabase
      .from('attendance')
      .select('checked_in_at')
      .eq('user_id', uid)
      .gte('checked_in_at', thirtyDaysAgo);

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
    setAttendanceLoading(false);
  };

  const refresh = async () => {
    setLoading(true);
    // Clear stale attendance immediately
    setAttendedDays(new Set());
    setTotalVisits(0);
    setCurrentStreak(0);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setUserId(null);
      setRole(null);
      setActivity(null);
      setLoading(false);
      return;
    }
    setUserId(user.id);
    await loadForUser(user.id);
  };

  useEffect(() => {
    // onAuthStateChange is the single source of truth for auth events
    // INITIAL_SESSION fires on first mount with the current session (or null)
    // SIGNED_IN fires when the user logs in or switches accounts
    // SIGNED_OUT fires on logout
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN') {
          if (session?.user) {
            // Clear stale state before loading new user's data
            setAttendedDays(new Set());
            setTotalVisits(0);
            setCurrentStreak(0);
            setUserId(session.user.id);
            setLoading(true);
            await loadForUser(session.user.id);
          } else {
            setUserId(null);
            setRole(null);
            setActivity(null);
            setAttendedDays(new Set());
            setTotalVisits(0);
            setCurrentStreak(0);
            setLoading(false);
          }
        }
        if (event === 'SIGNED_OUT') {
          setUserId(null);
          setRole(null);
          setActivity(null);
          setAttendedDays(new Set());
          setTotalVisits(0);
          setCurrentStreak(0);
          setLoading(false);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const roleLabel = role
    ? role.charAt(0).toUpperCase() + role.slice(1)
    : null;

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
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <ThemedText style={styles.title} numberOfLines={1} adjustsFontSizeToFit>
            GymFlow
          </ThemedText>
          <ThemedText style={styles.subtitle}>Your membership card</ThemedText>
          {roleLabel && (
            <View style={[styles.roleBadge, {
              backgroundColor: activity === 'active' ? 'rgba(11,205,76,0.12)' : 'rgba(255,0,0,0.12)',
            }]}>
              <ThemedText style={[styles.roleText, {
                color: activity === 'active' ? 'rgb(11,205,76)' : 'rgba(255,0,0,0.83)',
              }]}>
                {roleLabel}
              </ThemedText>
            </View>
          )}
        </View>

        <View style={styles.card}>
          {loading ? (
            <ActivityIndicator size="large" color={GREEN} />
          ) : userId ? (
            <>
              <View style={styles.qrWrapper}>
                <QRCode
                  value={userId}
                  size={qrSize}
                  color="#000000"
                  backgroundColor="#ffffff"
                />
              </View>
              <View style={styles.cardFooter}>
                <View style={[styles.dot, {
                  backgroundColor: activity === 'active' ? GREEN : 'rgba(255,0,0,0.83)',
                }]} />
                <ThemedText style={styles.cardLabel}>Scan to check in</ThemedText>
                <View style={[styles.dot, {
                  backgroundColor: activity === 'active' ? GREEN : 'rgba(255,0,0,0.83)',
                }]} />
              </View>
              <ThemedText style={styles.memberId} numberOfLines={1} ellipsizeMode="middle">
                ID: {userId}
              </ThemedText>
            </>
          ) : (
            <ThemedText style={styles.errorText}>Not signed in</ThemedText>
          )}
        </View>

        <Pressable style={styles.scanAgainBtn} onPress={refresh}>
          <ThemedText style={styles.scanAgainText}>Refresh QR</ThemedText>
        </Pressable>

        {userId && (
          <View style={styles.calendarSection}>
            <View style={styles.calendarHeader}>
              <ThemedText style={styles.calendarTitle}>My Attendance</ThemedText>
              <ThemedText style={styles.calendarSub}>Last 30 days</ThemedText>
            </View>

            {!attendanceLoading && (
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
            )}

            {attendanceLoading ? (
              <ActivityIndicator size="small" color={GREEN} style={{ marginVertical: 16 }} />
            ) : (
              <>
                <View style={styles.dowRow}>
                  {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                    <View key={i} style={styles.dowCell}>
                      <ThemedText style={styles.dowLabel}>{d}</ThemedText>
                    </View>
                  ))}
                </View>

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
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: {
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingTop: 64,
    paddingBottom: 48,
    gap: 20,
  },
  header: {
    alignItems: 'center',
    gap: 6,
    width: '100%',
  },
  title: {
    fontSize: 42,
    fontWeight: '700',
    color: GREEN,
    letterSpacing: -0.5,
    width: '100%',
    textAlign: 'center',
    lineHeight: 52,
    paddingTop: 8,
  },
  subtitle: {
    fontSize: 14,
    opacity: 0.5,
    letterSpacing: 0.3,
  },
  roleBadge: {
    marginTop: 4,
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 20,
  },
  roleText: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
    width: '100%',
    maxWidth: 360,
  },
  qrWrapper: {
    padding: 12,
    backgroundColor: '#ffffff',
    borderRadius: 12,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  cardLabel: {
    fontSize: 13,
    color: '#000000',
    opacity: 0.5,
    letterSpacing: 0.5,
  },
  memberId: {
    fontSize: 11,
    color: '#000000',
    opacity: 0.3,
    fontFamily: 'monospace',
    maxWidth: '100%',
  },
  errorText: {
    opacity: 0.4,
    fontSize: 14,
  },
  scanAgainBtn: {
    backgroundColor: GREEN,
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 12,
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
  },
  scanAgainText: { color: '#fff', fontWeight: '600', fontSize: 15 },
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