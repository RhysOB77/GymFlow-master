import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { supabase } from '@/supabaseClient';
import { useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

const GREEN = '#0BCD4C';
const GREEN_DIM = 'rgba(11,205,76,0.12)';
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const BAR_TRACK_HEIGHT = 100;

type DayBar = { day: string; count: number };
type HourBar = { hour: string; count: number };
type TopMember = { name: string; count: number };
type WeekdayBar = { day: string; count: number };
type GrowthBar = { month: string; count: number };
type MemberStats = {
  active: number;
  inactive: number;
  members: number;
  trainers: number;
  admins: number;
  staff: number;
};

export default function AnalyticsScreen() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [allowed, setAllowed] = useState(false);

  const [totalThisMonth, setTotalThisMonth] = useState(0);
  const [totalLastMonth, setTotalLastMonth] = useState(0);
  const [totalAllTime, setTotalAllTime] = useState(0);
  const [uniqueThisMonth, setUniqueThisMonth] = useState(0);
  const [avgVisitsPerMember, setAvgVisitsPerMember] = useState(0);
  const [retentionRate, setRetentionRate] = useState<number | null>(null);
  const [newMembersThisMonth, setNewMembersThisMonth] = useState(0);
  const [newMembersLastMonth, setNewMembersLastMonth] = useState(0);
  const [dailyBars, setDailyBars] = useState<DayBar[]>([]);
  const [hourBars, setHourBars] = useState<HourBar[]>([]);
  const [weekdayBars, setWeekdayBars] = useState<WeekdayBar[]>([]);
  const [growthBars, setGrowthBars] = useState<GrowthBar[]>([]);
  const [topMembers, setTopMembers] = useState<TopMember[]>([]);
  const [memberStats, setMemberStats] = useState<MemberStats>({
    active: 0, inactive: 0, members: 0, trainers: 0, admins: 0, staff: 0,
  });

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }
      const { data: profile } = await supabase
        .from('profiles').select('role').eq('id', user.id).single();
      if (profile?.role !== 'admin') { setLoading(false); return; }
      setAllowed(true);
      await fetchAnalytics();
      setLoading(false);
    };
    init();
  }, []);

  const fetchAnalytics = async () => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString();
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59).toISOString();
    const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

    // All time
    const { count: allTime } = await supabase
      .from('attendance').select('*', { count: 'exact', head: true });
    setTotalAllTime(allTime ?? 0);

    // This month
    const { count: thisMonth } = await supabase
      .from('attendance').select('*', { count: 'exact', head: true })
      .gte('checked_in_at', startOfMonth);
    setTotalThisMonth(thisMonth ?? 0);

    // Last month
    const { count: lastMonth } = await supabase
      .from('attendance').select('*', { count: 'exact', head: true })
      .gte('checked_in_at', startOfLastMonth)
      .lte('checked_in_at', endOfLastMonth);
    setTotalLastMonth(lastMonth ?? 0);

    // Unique this month + avg visits
    const { data: uniqueData } = await supabase
      .from('attendance').select('user_id')
      .gte('checked_in_at', startOfMonth);
    const uniqueSet = new Set(uniqueData?.map(r => r.user_id));
    setUniqueThisMonth(uniqueSet.size);
    setAvgVisitsPerMember(
      uniqueSet.size > 0 ? Math.round((uniqueData?.length ?? 0) / uniqueSet.size * 10) / 10 : 0
    );

    // Retention rate — members who visited last month AND this month
    const { data: lastMonthVisitors } = await supabase
      .from('attendance').select('user_id')
      .gte('checked_in_at', startOfLastMonth)
      .lte('checked_in_at', endOfLastMonth);
    const lastMonthSet = new Set(lastMonthVisitors?.map(r => r.user_id));

    const { data: thisMonthVisitors } = await supabase
      .from('attendance').select('user_id')
      .gte('checked_in_at', startOfMonth);
    const thisMonthSet = new Set(thisMonthVisitors?.map(r => r.user_id));

    if (lastMonthSet.size > 0) {
      const retained = [...lastMonthSet].filter(id => thisMonthSet.has(id)).length;
      setRetentionRate(Math.round((retained / lastMonthSet.size) * 100));
    } else {
      setRetentionRate(null);
    }

    // Daily bars — dedicated 14-day fetch, pre-seed all 14 days so gaps render as zero
    const { data: dailyData14 } = await supabase
      .from('attendance').select('checked_in_at')
      .gte('checked_in_at', fourteenDaysAgo)
      .order('checked_in_at', { ascending: true });

    const dayCounts: Record<string, number> = {};
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const key = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
      dayCounts[key] = 0;
    }
    dailyData14?.forEach(r => {
      const key = new Date(r.checked_in_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
      if (key in dayCounts) dayCounts[key]++;
    });
    setDailyBars(Object.entries(dayCounts).map(([day, count]) => ({ day, count })));

    // Separate 30-day fetch for hour + weekday charts
    const { data: data30 } = await supabase
      .from('attendance').select('checked_in_at')
      .gte('checked_in_at', thirtyDaysAgo);

    // Busiest hours
    const hourCounts: Record<number, number> = {};
    data30?.forEach(r => {
      const h = new Date(r.checked_in_at).getHours();
      hourCounts[h] = (hourCounts[h] ?? 0) + 1;
    });
    setHourBars(Array.from({ length: 24 }, (_, i) => ({
      hour: `${i.toString().padStart(2, '0')}:00`,
      count: hourCounts[i] ?? 0,
    })).filter(h => h.count > 0));

    // Busiest day of week
    const weekdayCounts: Record<number, number> = {};
    data30?.forEach(r => {
      const d = new Date(r.checked_in_at).getDay();
      weekdayCounts[d] = (weekdayCounts[d] ?? 0) + 1;
    });
    setWeekdayBars(DAYS.map((day, i) => ({ day, count: weekdayCounts[i] ?? 0 })));

    // Top members — fetch attendance then join profiles manually
    const { data: memberData } = await supabase
      .from('attendance')
      .select('user_id')
      .gte('checked_in_at', startOfMonth);

    const memberCounts: Record<string, number> = {};
    memberData?.forEach((r: any) => {
      memberCounts[r.user_id] = (memberCounts[r.user_id] ?? 0) + 1;
    });

    const topUserIds = Object.entries(memberCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id]) => id);

    if (topUserIds.length > 0) {
      const { data: profilesForTop } = await supabase
        .from('profiles')
        .select('id, first_name, last_name')
        .in('id', topUserIds);

      const profileMap: Record<string, string> = {};
      profilesForTop?.forEach((p: any) => {
        profileMap[p.id] = [p.first_name, p.last_name].filter(Boolean).join(' ') || 'Unknown';
      });

      setTopMembers(
        topUserIds.map(id => ({
          name: profileMap[id] ?? 'Unknown',
          count: memberCounts[id],
        }))
      );
    } else {
      setTopMembers([]);
    }

    // Member breakdown
    const { data: profilesData } = await supabase
      .from('profiles').select('role, status, created_at');

    if (profilesData) {
      const stats: MemberStats = { active: 0, inactive: 0, members: 0, trainers: 0, admins: 0, staff: 0 };
      profilesData.forEach((p: any) => {
        if (p.status === 'active') stats.active++;
        else stats.inactive++;
        if (p.role === 'member') stats.members++;
        else if (p.role === 'trainer') stats.trainers++;
        else if (p.role === 'admin') stats.admins++;
        else if (p.role === 'staff') stats.staff++;
      });
      setMemberStats(stats);

      // New members this month vs last
      const newThis = profilesData.filter(p => p.created_at >= startOfMonth).length;
      const newLast = profilesData.filter(p => p.created_at >= startOfLastMonth && p.created_at <= endOfLastMonth).length;
      setNewMembersThisMonth(newThis);
      setNewMembersLastMonth(newLast);

      // Member growth last 6 months
      const growthCounts: Record<string, number> = {};
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = d.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' });
        growthCounts[key] = 0;
      }
      profilesData.forEach((p: any) => {
        const d = new Date(p.created_at);
        const key = d.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' });
        if (key in growthCounts) growthCounts[key]++;
      });
      setGrowthBars(Object.entries(growthCounts).map(([month, count]) => ({ month, count })));
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchAnalytics();
    setRefreshing(false);
  };

  if (loading) {
    return (
      <ThemedView style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={GREEN} />
      </ThemedView>
    );
  }

  if (!allowed) {
    return (
      <ThemedView style={styles.centred}>
        <ThemedText style={styles.accessTitle}>Access Denied</ThemedText>
        <ThemedText style={styles.accessSub}>Admins only.</ThemedText>
      </ThemedView>
    );
  }

  const monthDiff = totalThisMonth - totalLastMonth;
  const monthDiffText = monthDiff === 0 ? 'Same as last month' : monthDiff > 0 ? `+${monthDiff} vs last month` : `${monthDiff} vs last month`;
  const monthDiffColor = monthDiff >= 0 ? GREEN : '#dc3232';
  const newMemberDiff = newMembersThisMonth - newMembersLastMonth;

  const maxDaily = Math.max(...dailyBars.map(d => d.count), 1);
  const maxHour = Math.max(...hourBars.map(h => h.count), 1);
  const maxMember = Math.max(...topMembers.map(m => m.count), 1);
  const maxWeekday = Math.max(...weekdayBars.map(w => w.count), 1);
  const maxGrowth = Math.max(...growthBars.map(g => g.count), 1);

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={GREEN} colors={[GREEN]} />
        }
      >
        <ThemedText style={styles.pageTitle}>Analytics</ThemedText>
        <ThemedText style={styles.pageSub}>Attendance overview</ThemedText>

        {/* Stat cards */}
        <View style={styles.cardRow}>
          <View style={styles.statCard}>
            <ThemedText style={styles.statLabel}>This month</ThemedText>
            <ThemedText style={styles.statValue}>{totalThisMonth}</ThemedText>
            <ThemedText style={[styles.statDiff, { color: monthDiffColor }]}>{monthDiffText}</ThemedText>
          </View>
          <View style={styles.statCard}>
            <ThemedText style={styles.statLabel}>Unique members</ThemedText>
            <ThemedText style={styles.statValue}>{uniqueThisMonth}</ThemedText>
            <ThemedText style={styles.statDiff}>this month</ThemedText>
          </View>
        </View>

        <View style={styles.cardRow}>
          <View style={styles.statCard}>
            <ThemedText style={styles.statLabel}>All time</ThemedText>
            <ThemedText style={styles.statValue}>{totalAllTime}</ThemedText>
            <ThemedText style={styles.statDiff}>check-ins</ThemedText>
          </View>
          <View style={styles.statCard}>
            <ThemedText style={styles.statLabel}>Avg visits</ThemedText>
            <ThemedText style={styles.statValue}>{avgVisitsPerMember}</ThemedText>
            <ThemedText style={styles.statDiff}>per member / month</ThemedText>
          </View>
        </View>

        <View style={styles.cardRow}>
          <View style={styles.statCard}>
            <ThemedText style={styles.statLabel}>New members</ThemedText>
            <ThemedText style={styles.statValue}>{newMembersThisMonth}</ThemedText>
            <ThemedText style={[styles.statDiff, { color: newMemberDiff >= 0 ? GREEN : '#dc3232' }]}>
              {newMemberDiff === 0 ? 'Same as last month' : newMemberDiff > 0 ? `+${newMemberDiff} vs last month` : `${newMemberDiff} vs last month`}
            </ThemedText>
          </View>
          <View style={styles.statCard}>
            <ThemedText style={styles.statLabel}>Retention</ThemedText>
            <ThemedText style={[styles.statValue, { color: retentionRate !== null && retentionRate >= 70 ? GREEN : retentionRate !== null && retentionRate >= 40 ? '#f0a500' : '#dc3232' }]}>
              {retentionRate !== null ? `${retentionRate}%` : '—'}
            </ThemedText>
            <ThemedText style={styles.statDiff}>last → this month</ThemedText>
          </View>
        </View>

        {/* Member breakdown */}
        <View style={styles.section}>
          <ThemedText style={styles.sectionTitle}>Member breakdown</ThemedText>
          <View style={styles.cardRow}>
            <View style={[styles.breakdownCard, { borderColor: GREEN }]}>
              <ThemedText style={[styles.breakdownValue, { color: GREEN }]}>{memberStats.active}</ThemedText>
              <ThemedText style={styles.breakdownLabel}>Active</ThemedText>
            </View>
            <View style={[styles.breakdownCard, { borderColor: '#dc3232' }]}>
              <ThemedText style={[styles.breakdownValue, { color: '#dc3232' }]}>{memberStats.inactive}</ThemedText>
              <ThemedText style={styles.breakdownLabel}>Inactive</ThemedText>
            </View>
          </View>

          <View style={styles.roleRow}>
            {memberStats.members > 0 && (
              <View style={styles.rolePill}>
                <ThemedText style={styles.rolePillValue}>{memberStats.members}</ThemedText>
                <ThemedText style={styles.rolePillLabel}>Members</ThemedText>
              </View>
            )}
            {memberStats.trainers > 0 && (
              <View style={styles.rolePill}>
                <ThemedText style={styles.rolePillValue}>{memberStats.trainers}</ThemedText>
                <ThemedText style={styles.rolePillLabel}>Trainers</ThemedText>
              </View>
            )}
            {memberStats.staff > 0 && (
              <View style={styles.rolePill}>
                <ThemedText style={styles.rolePillValue}>{memberStats.staff}</ThemedText>
                <ThemedText style={styles.rolePillLabel}>Staff</ThemedText>
              </View>
            )}
            {memberStats.admins > 0 && (
              <View style={styles.rolePill}>
                <ThemedText style={styles.rolePillValue}>{memberStats.admins}</ThemedText>
                <ThemedText style={styles.rolePillLabel}>Admins</ThemedText>
              </View>
            )}
          </View>
        </View>

        {/* Member growth */}
        {growthBars.length > 0 && (
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>New members (last 6 months)</ThemedText>
            <View style={styles.barChart}>
              {growthBars.map((g, i) => (
                <View key={i} style={styles.barCol}>
                  <View style={styles.barTrack}>
                    <View style={[styles.bar, { height: Math.max((g.count / maxGrowth) * BAR_TRACK_HEIGHT, g.count > 0 ? 4 : 0) }]} />
                  </View>
                  <ThemedText style={styles.barLabel}>{g.month.split(' ')[0]}</ThemedText>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Daily chart */}
        {dailyBars.length > 0 && (
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Daily check-ins (last 14 days)</ThemedText>
            <View style={styles.barChart}>
              {dailyBars.map((d, i) => (
                <View key={i} style={styles.barCol}>
                  <View style={styles.barTrack}>
                    <View style={[styles.bar, { height: Math.max((d.count / maxDaily) * BAR_TRACK_HEIGHT, d.count > 0 ? 4 : 0) }]} />
                  </View>
                  <ThemedText style={styles.barLabel}>{d.day.split(' ')[0]}</ThemedText>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Busiest day of week */}
        <View style={styles.section}>
          <ThemedText style={styles.sectionTitle}>Busiest day of week (last 30 days)</ThemedText>
          <View style={styles.barChart}>
            {weekdayBars.map((w, i) => (
              <View key={i} style={styles.barCol}>
                <View style={styles.barTrack}>
                  <View style={[styles.bar, { height: Math.max((w.count / maxWeekday) * BAR_TRACK_HEIGHT, w.count > 0 ? 4 : 0) }]} />
                </View>
                <ThemedText style={styles.barLabel}>{w.day}</ThemedText>
              </View>
            ))}
          </View>
        </View>

        {/* Busiest hours */}
        {hourBars.length > 0 && (
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Busiest hours (last 30 days)</ThemedText>
            <View style={styles.hourList}>
              {hourBars.sort((a, b) => b.count - a.count).slice(0, 6).map((h, i) => (
                <View key={i} style={styles.hourRow}>
                  <ThemedText style={styles.hourLabel}>{h.hour}</ThemedText>
                  <View style={styles.hourTrack}>
                    <View style={[styles.hourBar, { width: `${(h.count / maxHour) * 100}%` }]} />
                  </View>
                  <ThemedText style={styles.hourCount}>{h.count}</ThemedText>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Top members */}
        {topMembers.length > 0 && (
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Most active members (this month)</ThemedText>
            {topMembers.map((m, i) => (
              <View key={i} style={styles.memberRow}>
                <View style={styles.memberRank}>
                  <ThemedText style={styles.memberRankText}>{i + 1}</ThemedText>
                </View>
                <ThemedText style={styles.memberName} numberOfLines={1}>{m.name}</ThemedText>
                <View style={styles.memberBarTrack}>
                  <View style={[styles.memberBar, { width: `${(m.count / maxMember) * 100}%` }]} />
                </View>
                <ThemedText style={styles.memberCount}>{m.count}</ThemedText>
              </View>
            ))}
          </View>
        )}

        {dailyBars.every(d => d.count === 0) && hourBars.length === 0 && topMembers.length === 0 && (
          <View style={styles.empty}>
            <ThemedText style={styles.emptyText}>No attendance data yet. Start scanning members to see analytics.</ThemedText>
          </View>
        )}

      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center' },
  scroll: { paddingTop: 64, paddingBottom: 48, paddingHorizontal: 20, gap: 16, maxWidth: 360 },
  centred: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  accessTitle: { fontSize: 20, fontWeight: '700', marginBottom: 8 },
  accessSub: { fontSize: 14, opacity: 0.5 },
  pageTitle: { fontSize: 26, fontWeight: '700', lineHeight: 34 },
  pageSub: { fontSize: 14, opacity: 0.45, marginTop: -8 },

  cardRow: { flexDirection: 'row', gap: 12 },
  statCard: { flex: 1, backgroundColor: GREEN_DIM, borderRadius: 16, padding: 16, gap: 4 },
  statCardWide: { backgroundColor: GREEN_DIM, borderRadius: 16, padding: 16, gap: 4 },
  statLabel: { fontSize: 11, opacity: 0.5, fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase' },
  statValue: { fontSize: 24, fontWeight: '800', color: GREEN, letterSpacing: -1 },
  statDiff: { fontSize: 11, opacity: 0.7, flexWrap: 'wrap' },

  section: { backgroundColor: 'rgba(0,0,0,0.03)', borderRadius: 16, padding: 16, gap: 12 },
  sectionTitle: { fontSize: 14, fontWeight: '700', opacity: 0.7 },

  breakdownCard: {
    flex: 1, borderRadius: 12, borderWidth: 1.5, padding: 14,
    alignItems: 'center', gap: 2, backgroundColor: 'rgba(0,0,0,0.02)',
  },
  breakdownValue: { fontSize: 28, fontWeight: '800', letterSpacing: -1, paddingTop: 10 },
  breakdownLabel: { fontSize: 12, opacity: 0.5, fontWeight: '600' },

  roleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  rolePill: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: GREEN_DIM, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8,
  },
  rolePillValue: { fontSize: 15, fontWeight: '800', color: GREEN },
  rolePillLabel: { fontSize: 12, fontWeight: '600', opacity: 0.6 },

  barChart: { flexDirection: 'row', alignItems: 'flex-end', height: 120, gap: 4 },
  barCol: { flex: 1, alignItems: 'center', gap: 4, justifyContent: 'flex-end' },
  barTrack: { width: '100%', height: BAR_TRACK_HEIGHT, justifyContent: 'flex-end' },
  bar: { width: '100%', backgroundColor: GREEN, borderRadius: 4 },
  barLabel: { fontSize: 9, opacity: 0.4, textAlign: 'center' },

  hourList: { gap: 8 },
  hourRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  hourLabel: { fontSize: 13, fontWeight: '600', width: 48, opacity: 0.7 },
  hourTrack: { flex: 1, height: 8, backgroundColor: 'rgba(0,0,0,0.06)', borderRadius: 4, overflow: 'hidden' },
  hourBar: { height: 8, backgroundColor: GREEN, borderRadius: 4 },
  hourCount: { fontSize: 12, opacity: 0.5, width: 28, textAlign: 'right' },

  memberRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  memberRank: { width: 24, height: 24, borderRadius: 12, backgroundColor: GREEN_DIM, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  memberRankText: { fontSize: 11, fontWeight: '700', color: GREEN },
  memberName: { fontSize: 13, fontWeight: '600', flex: 1 },
  memberBarTrack: { width: 80, height: 8, backgroundColor: 'rgba(0,0,0,0.06)', borderRadius: 4, overflow: 'hidden', flexShrink: 0 },
  memberBar: { height: 8, backgroundColor: GREEN, borderRadius: 4 },
  memberCount: { fontSize: 12, fontWeight: '600', color: GREEN, width: 28, textAlign: 'right', flexShrink: 0 },

  empty: { alignItems: 'center', paddingVertical: 40 },
  emptyText: { fontSize: 14, opacity: 0.4, textAlign: 'center', lineHeight: 22 },
});