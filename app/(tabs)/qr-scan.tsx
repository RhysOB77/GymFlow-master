import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { supabase } from '@/supabaseClient';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

const GREEN = '#0BCD4C';

type UserProfile = {
  id: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  dob?: string;
  sex?: string;
  created_at?: string;
  role: string;
  status?: string;
};

export default function ScannerScreen() {
  const [permission, requestPermission] = useCameraPermissions(); // permission is required to access phone camera

  const [adminRole, setAdminRole] = useState<string | null>(null);
  const [adminId, setAdminId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [lookingUp, setLookingUp] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [checkedIn, setCheckedIn] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scanLock = useRef(false);

  useEffect(() => {
    const fetchRole = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setAdminRole(null); setLoading(false); return; }
      const { data: p } = await supabase
        .from('profiles').select('role').eq('id', user.id).single();
      setAdminRole(p?.role ?? 'member');
      setAdminId(user.id);
      setLoading(false);
    };
    fetchRole();
  }, []);

  const showCard = () => {
    Animated.spring(fadeAnim, { toValue: 1, useNativeDriver: true, tension: 60, friction: 8 }).start();
  };

  const validateTimestamp = (qrTime: number): boolean => {
    const now = Math.floor(Date.now() / 1000); // Unix time in seconds
    const currentRounded = Math.floor(now / 100) * 100; // Round to nearest 100 seconds
    
    // Only accept if the QR timestamp matches current 100-second bucket exactly
    return qrTime === currentRounded;
  };

  const handleScan = async (data: string) => {
    if (scanLock.current || profile || scanError) return; // Prevent scanning if locked, or result is showing
    scanLock.current = true;

    setProfile(null);
    setScanError(null);
    setCheckedIn(false);
    setLookingUp(true);
    fadeAnim.setValue(0);

    // Parse QR code: format is "userId|timestamp"
    const parts = data.split('|');
    if (parts.length !== 2) {
      setScanError('Invalid QR code format.');
      setLookingUp(false);
      showCard();
      return;
    }

    const userId = parts[0];
    const qrTimestamp = parseInt(parts[1], 10);

    // Validate timestamp connected to qr code - MUST match exactly
    if (!validateTimestamp(qrTimestamp)) {
      setScanError('QR code has expired. Please ask the member to refresh their code.');
      setLookingUp(false);
      showCard();
      return;
    }

    const { data: profileData, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error || !profileData) {
      setScanError('No user found for this QR code.');
      setLookingUp(false);
      showCard();
      return;
    }

    setProfile(profileData);

    if (profileData.status !== 'active') {
      setCheckedIn(false);
      setLookingUp(false);
      showCard();
      return;
    }

    // user status is active - add attendance
    const { error: attendanceError } = await supabase
      .from('attendance')
      .insert({
        user_id: profileData.id,
        checked_in_by: adminId,
      });

    if (attendanceError) {
      console.warn('Attendance write failed:', attendanceError.message);
    } else {
      setCheckedIn(true);
    }

    setLookingUp(false);
    showCard();
  };

  const resetScan = () => {
    scanLock.current = false;
    setProfile(null);
    setScanError(null);
    setCheckedIn(false);
    fadeAnim.setValue(0);
  };

  if (loading) {
    return (
      <ThemedView style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={GREEN} />
      </ThemedView>
    );
  }

  if (!['admin', 'staff'].includes(adminRole ?? '')) {
    return (
      <ThemedView style={styles.centred}>
        <ThemedText style={styles.accessTitle}>Access Denied</ThemedText>
        <ThemedText style={styles.accessSub}>You do not have permission to view this page.</ThemedText>
      </ThemedView>
    );
  }

  const roleBadgeColor = (role?: string) => {
    if (role === 'admin') return { bg: 'rgba(11,205,76,0.12)', text: GREEN };
    return { bg: 'rgba(0,0,0,0.06)', text: '#555' };
  };

  const fullName = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ');

  return (
    <ThemedView style={styles.container}>
      <StatusBar style="auto" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        <ThemedText style={styles.pageTitle}>Member Scanner</ThemedText>
        <ThemedText style={styles.pageSub}>Point camera at a member's QR code</ThemedText>

        <View style={styles.cameraWrap}>
          {permission?.granted ? ( // if camera permission granted do
            <CameraView
              style={styles.camera}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={({ data }) => handleScan(data)}
            />
          ) : ( //else do
            <View style={styles.permissionBox}>
              <ThemedText style={styles.permText}>Camera access needed</ThemedText>
              <Pressable style={styles.permBtn} onPress={requestPermission}>
                <ThemedText style={styles.permBtnText}>Grant Permission</ThemedText>
              </Pressable>
            </View>
          )}

          {/* Nice edges surrounding the camera view as a guide for QR-code, purely for design */}
          <View pointerEvents="none" style={StyleSheet.absoluteFill}> 
            <View style={[styles.corner, styles.cornerTL]} />
            <View style={[styles.corner, styles.cornerTR]} />
            <View style={[styles.corner, styles.cornerBL]} />
            <View style={[styles.corner, styles.cornerBR]} />
          </View>
        </View>

        {lookingUp && (
          <View style={styles.resultCard}>
            <ActivityIndicator color={GREEN} />
            <ThemedText style={{ fontSize: 14, opacity: 0.5 }}>Looking up member…</ThemedText>
          </View>
        )}

        {!lookingUp && (profile || scanError) && (
          <Animated.View style={[styles.resultCard, { opacity: fadeAnim, transform: [{ translateY: fadeAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }]}>
            {scanError ? (
              <>
                <View style={styles.errorIcon}><ThemedText style={styles.errorIconText}>!</ThemedText></View>
                <ThemedText style={styles.errorTitle}>QR Code Error</ThemedText>
                <ThemedText style={styles.errorSub}>{scanError}</ThemedText>
              </>
            ) : profile ? (
              <>
                {profile.status ? (
                  <View style={[styles.activity, { backgroundColor: profile.status === 'active' ? GREEN : '#dc3232' }]}>
                    <ThemedText style={styles.activityText}>
                      {profile.status.charAt(0).toUpperCase() + profile.status.slice(1)}
                    </ThemedText>
                  </View>
                ) : null}

                {fullName ? (
                  <ThemedText style={styles.userName}>{fullName}</ThemedText>
                ) : null}

                <View style={[styles.roleBadge, { backgroundColor: roleBadgeColor(profile.role).bg }]}>
                  <ThemedText style={[styles.roleBadgeText, { color: roleBadgeColor(profile.role).text }]}>
                    {profile.role ? profile.role.charAt(0).toUpperCase() + profile.role.slice(1) : 'Member'}
                  </ThemedText>
                </View>

                <View style={[styles.checkInBadge, {
                  backgroundColor: checkedIn ? 'rgba(11,205,76,0.1)' : 'rgba(220,50,50,0.1)'
                }]}>
                  <ThemedText style={[styles.checkInText, { color: checkedIn ? GREEN : '#dc3232' }]}>
                    {checkedIn
                      ? '✓ Checked in successfully'
                      : profile.status !== 'active'
                      ? '✗ Member is inactive — not checked in'
                      : '⚠ Attendance not recorded'}
                  </ThemedText>
                </View>

                <Pressable
                  style={styles.editBtn}
                  onPress={() => router.push({ pathname: '/editModal', params: { id: profile?.id } })}
                >
                  <ThemedText style={styles.editBtnText}>Edit User</ThemedText>
                </Pressable>

                <View style={styles.divider} />

                <View style={styles.infoRow}>
                  <ThemedText style={styles.infoLabel}>User ID</ThemedText>
                  <ThemedText style={styles.infoValue} numberOfLines={1} ellipsizeMode="middle">
                    {profile.id}
                  </ThemedText>
                </View>

                {profile.phone ? (
                  <View style={styles.infoRow}>
                    <ThemedText style={styles.infoLabel}>Phone</ThemedText>
                    <ThemedText style={styles.infoValue}>{profile.phone}</ThemedText>
                  </View>
                ) : null}

                {profile.dob ? (
                  <View style={styles.infoRow}>
                    <ThemedText style={styles.infoLabel}>Date of Birth</ThemedText>
                    <ThemedText style={styles.infoValue}>
                      {new Date(profile.dob).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </ThemedText>
                  </View>
                ) : null}

                {profile.sex ? (
                  <View style={styles.infoRow}>
                    <ThemedText style={styles.infoLabel}>Sex</ThemedText>
                    <ThemedText style={styles.infoValue}>
                      {profile.sex.charAt(0).toUpperCase() + profile.sex.slice(1)}
                    </ThemedText>
                  </View>
                ) : null}

                {profile.created_at ? (
                  <View style={styles.infoRow}>
                    <ThemedText style={styles.infoLabel}>Member since</ThemedText>
                    <ThemedText style={styles.infoValue}>
                      {new Date(profile.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </ThemedText>
                  </View>
                ) : null}
              </>
            ) : null}

            <Pressable style={styles.scanAgainBtn} onPress={resetScan}>
              <ThemedText style={styles.scanAgainText}>Scan again</ThemedText>
            </Pressable>
          </Animated.View>
        )}

      </ScrollView>
    </ThemedView>
  );
}

const CORNER = 20;
const BORDER = 3;

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { alignItems: 'center', paddingTop: 64, paddingBottom: 48, paddingHorizontal: 24, gap: 20 },
  centred: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },

  accessTitle: { fontSize: 20, fontWeight: '700', marginBottom: 8 },
  accessSub: { fontSize: 14, opacity: 0.5, textAlign: 'center' },
  pageTitle: { fontSize: 26, fontWeight: '700', textAlign: 'center', lineHeight: 34 },
  pageSub: { fontSize: 14, opacity: 0.45, textAlign: 'center' },

  // Camera
  cameraWrap: {
    width: 280, height: 280, borderRadius: 16,
    overflow: 'hidden', backgroundColor: '#111', marginVertical: 8,
  },
  camera: { width: '100%', height: '100%' },
  permissionBox: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 20 },
  permText: { fontSize: 14, textAlign: 'center', opacity: 0.6 },
  permBtn: { backgroundColor: GREEN, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
  permBtnText: { color: '#fff', fontWeight: '600', fontSize: 14 },

  // Camera frame corners
  corner: {
    position: 'absolute',
    width: CORNER,
    height: CORNER,
    borderColor: GREEN,
  },
  cornerTL: { top: 16, left: 16, borderTopWidth: BORDER, borderLeftWidth: BORDER, borderTopLeftRadius: 4 },
  cornerTR: { top: 16, right: 16, borderTopWidth: BORDER, borderRightWidth: BORDER, borderTopRightRadius: 4 },
  cornerBL: { bottom: 16, left: 16, borderBottomWidth: BORDER, borderLeftWidth: BORDER, borderBottomLeftRadius: 4 },
  cornerBR: { bottom: 16, right: 16, borderBottomWidth: BORDER, borderRightWidth: BORDER, borderBottomRightRadius: 4 },

  // Result card
  resultCard: {
    width: '100%', backgroundColor: '#fff', borderRadius: 20,
    padding: 24, alignItems: 'center', gap: 10,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08, shadowRadius: 16, elevation: 4,
  },

  activity: { width: 64, height: 64, borderRadius: 32, justifyContent: 'center', alignItems: 'center', marginBottom: 4 },
  activityText: { fontSize: 16, fontWeight: '700', color: '#000', textAlign: 'center' },
  userName: { fontSize: 20, fontWeight: '700', color: '#000', textAlign: 'center' },

  roleBadge: { paddingHorizontal: 14, paddingVertical: 4, borderRadius: 20, marginTop: 2 },
  roleBadgeText: { fontSize: 13, fontWeight: '600' },

  checkInBadge: { width: '100%', paddingVertical: 8, paddingHorizontal: 14, borderRadius: 10, alignItems: 'center' },
  checkInText: { fontSize: 13, fontWeight: '600' },

  // Edit user — proper button styling
  editBtn: { alignSelf: 'flex-end', paddingHorizontal: 12, paddingVertical: 6 },
  editBtnText: { fontSize: 13, fontWeight: '600', color: GREEN },

  divider: { width: '100%', height: 0.5, backgroundColor: 'rgba(0,0,0,0.1)', marginVertical: 4 },

  infoRow: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  infoLabel: { fontSize: 13, color: '#000', opacity: 0.4, flexShrink: 0 },
  infoValue: { fontSize: 13, color: '#000', fontWeight: '500', flex: 1, textAlign: 'right' },

  errorIcon: { width: 52, height: 52, borderRadius: 26, backgroundColor: 'rgba(220,50,50,0.1)', justifyContent: 'center', alignItems: 'center' },
  errorIconText: { fontSize: 24, color: '#dc3232', fontWeight: '700' },
  errorTitle: { fontSize: 17, fontWeight: '700', color: '#dc3232' },
  errorSub: { fontSize: 13, opacity: 0.5, textAlign: 'center', color: '#000' },

  scanAgainBtn: {
    marginTop: 8, backgroundColor: GREEN, paddingHorizontal: 28,
    paddingVertical: 12, borderRadius: 12, width: '100%', alignItems: 'center',
  },
  scanAgainText: { color: '#fff', fontWeight: '600', fontSize: 15 },
});