import AttendanceCalendar from '@/components/AttendanceCalendar';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { supabase } from '@/supabaseClient';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';

const GREEN = '#0BCD4C';

export default function Index() {
  const [userId, setUserId] = useState<string | null>(null);
  const [name, setUserName] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [activity, setActivity] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [qrKey, setQrKey] = useState(0);

  const qrSize = Math.min(Dimensions.get('window').width - 120, 260);

  const generateQRValue = () => {
    const now = Math.floor(Date.now() / 1000); // Unix time (current time in milliseconds since 1 January 1970) in seconds
    const roundedTime = Math.floor(now / 100) * 100; // Round to nearest 100 seconds
    return `${userId}|${roundedTime}`;
  };

  const [refreshKey, setRefreshKey] = useState(0);

  // load user  role, activity status and first name 
  const loadUser = async (uid: string) => {
    const { data: profile } = await supabase
      .from('profiles')
      //  only fetches the three columns needed. Small optimisation, reduces bandwidth
      .select('role, status, first_name')
      .eq('id', uid) // where 'id' == uid
      .maybeSingle(); // returns null if no row is found rather than error if .single() used
    setUserName(profile?.first_name ?? null);
    setRole(profile?.role ?? null);
    setActivity(profile?.status ?? null);
    setRefreshKey(k => k + 1); // bump on every load
    setLoading(false);
  };
  

  useEffect(() => {
    // console.log('AttendanceCalendar useEffect fired', { userId, refreshKey });
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN') {
          if (session?.user) {
            setLoading(true);
            setUserId(session.user.id);
            await loadUser(session.user.id);
          } else { // signed in but no user object -> reset everything
            setUserName(null);
            setUserId(null);
            setRole(null);
            setActivity(null);
            setLoading(false);
          }
        }
        if (event === 'SIGNED_OUT') {
          // user signed out -> clear everything
          setUserName(null);
          setUserId(null);
          setRole(null);
          setActivity(null);
          setLoading(false);
        }
      }
    );
    return () => subscription.unsubscribe();
  }, []);

  // Refresh QR code every 50 seconds to ensure validity
  useEffect(() => {
    const interval = setInterval(() => {
      setQrKey(k => k + 1);
    }, 50000); // 50 seconds in ms
    return () => clearInterval(interval);
  }, []);

  // manual refresh Qr code
  const refresh = async () => {
    if (!userId) return;
    setLoading(true);
    await loadUser(userId);
    setQrKey(k => k + 1); // Refresh QR code
  };

  const roleLabel = role ? role.charAt(0).toUpperCase() + role.slice(1) : null;

  const [refreshing, setRefreshing] = useState(false); // pull down refresh controll
  const onRefresh = async () => {
  if (!userId) return;
    setRefreshing(true);
    await loadUser(userId); // refetch user
    setQrKey(k => k + 1); // Refresh QR code
    setRefreshing(false);
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView 
        contentContainerStyle={styles.scroll} 
        showsVerticalScrollIndicator={false} 
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={GREEN} />
        }
      >
        <View style={styles.header}>
          <ThemedText style={styles.title} numberOfLines={1} adjustsFontSizeToFit>
            Welcome, {name}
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
                  key={qrKey}
                  value={generateQRValue()} 
                  size={qrSize} 
                  color="#000000" 
                  backgroundColor="#ffffff" 
                />
              </View>
              <View style={styles.cardFooter}>
                <View style={[styles.dot, { backgroundColor: activity === 'active' ? GREEN : 'rgba(255,0,0,0.83)' }]} />
                <ThemedText style={styles.cardLabel}>Scan to check in</ThemedText>
                <View style={[styles.dot, { backgroundColor: activity === 'active' ? GREEN : 'rgba(255,0,0,0.83)' }]} />
              </View>
              <ThemedText style={styles.memberId} numberOfLines={1} ellipsizeMode="middle">
                ID: {userId}
              </ThemedText>
            </>
          ) : (
            <ThemedText style={styles.errorText}>Not signed in</ThemedText>
          )}
        </View>

        <Pressable style={styles.refreshBtn} onPress={refresh}>
          <ThemedText style={styles.refreshBtnText}>Refresh QR</ThemedText>
        </Pressable>

        {userId && <AttendanceCalendar userId={userId} key={refreshKey} refreshKey={refreshKey} />}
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
  header: { alignItems: 'center', gap: 6, width: '100%' },
  title: {
    fontSize: 42, fontWeight: '700', color: GREEN,
    letterSpacing: -0.5, width: '100%', textAlign: 'center', lineHeight: 52, paddingTop: 8,
  },
  subtitle: { fontSize: 14, opacity: 0.5, letterSpacing: 0.3 },
  roleBadge: { marginTop: 4, paddingHorizontal: 14, paddingVertical: 4, borderRadius: 20 },
  roleText: { fontSize: 13, fontWeight: '600', letterSpacing: 0.3 },
  card: {
    backgroundColor: '#ffffff', borderRadius: 24, padding: 28,
    alignItems: 'center', gap: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08, shadowRadius: 16, elevation: 4,
    width: '100%', maxWidth: 360,
  },
  qrWrapper: { padding: 12, backgroundColor: '#ffffff', borderRadius: 12 },
  cardFooter: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  cardLabel: { fontSize: 13, color: '#000000', opacity: 0.5, letterSpacing: 0.5 },
  memberId: { fontSize: 11, color: '#000000', opacity: 0.3, fontFamily: 'monospace', maxWidth: '100%' },
  errorText: { opacity: 0.4, fontSize: 14 },
  refreshBtn: {
    backgroundColor: GREEN, paddingHorizontal: 28, paddingVertical: 12,
    borderRadius: 12, width: '100%', maxWidth: 360, alignItems: 'center',
  },
  refreshBtnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
});