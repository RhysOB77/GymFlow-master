import { DatePicker } from '@/components/date-picker';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { supabase } from '@/supabaseClient';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

type UserProfile = {
  id: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  dob?: string;
  sex?: string;
  role: string;
  status?: string;
  membership_expires_at?: string;
};

const PAGE_SIZE = 20;
const GREEN = '#0BCD4C';

export default function EditModal() {
  const { id } = useLocalSearchParams<{ id?: string }>();

  const [currentUserRole, setCurrentUserRole] = useState<string | null>(null);
  const [roleLoading, setRoleLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<UserProfile[]>([]);
  const [allMembers, setAllMembers] = useState<UserProfile[]>([]);
  const [page, setPage] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [filterRole, setFilterRole] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [dobModalVisible, setDobModalVisible] = useState(false);
  const [sex, setSex] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [membershipExpiresAt, setMembershipExpiresAt] = useState('');

  useEffect(() => {
    const fetchCurrentRole = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setRoleLoading(false); return; }
      const { data: p } = await supabase.from('profiles').select('role').eq('id', user.id).single();
      setCurrentUserRole(p?.role ?? null);
      setRoleLoading(false);
    };
    fetchCurrentRole();
  }, []);

  useEffect(() => {
    if (id) loadProfile(id);
  }, [id]);

  useEffect(() => {
    if (id && !roleLoading) loadProfile(id as string);
  }, [id, roleLoading]);

  useEffect(() => {
    if (!profile) {
      setPage(0);
      fetchAllMembers(0, filterRole);
    }
  }, [filterRole, profile]);

  useEffect(() => {
    if (!profile) {
      fetchAllMembers(page, filterRole);
    }
  }, [page]);

  const fetchAllMembers = async (p: number, roleFilter: string | null) => {
    setLoading(true);
    const from = p * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;
    let query = supabase
      .from('profiles')
      .select('*', { count: 'exact' })
      .order('last_name', { ascending: true })
      .range(from, to);

    if (roleFilter) query = query.eq('role', roleFilter);

    const { data, count } = await query;
    setAllMembers(data ?? []);
    setTotalCount(count ?? 0);
    setLoading(false);
  };

  const loadProfile = async (userId: string) => {
    setLoading(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error || !data) {
      Alert.alert('Error', 'Could not load user.');
      setLoading(false);
      return;
    }

    applyProfile(data);
    setLoading(false);
  };

  const applyProfile = (p: UserProfile) => {
    setProfile(p);
    setFirstName(p.first_name ?? '');
    setLastName(p.last_name ?? '');
    setPhone(p.phone ?? '');
    setDob(p.dob ?? '');
    setSex(p.sex ?? '');
    setRole(p.role ?? '');
    setStatus(p.status ?? '');
    setMembershipExpiresAt(p.membership_expires_at ?? '');
    setSearchResults([]);
    setSearchQuery('');
  };

  const clearProfile = () => {
    setProfile(null);
    setFirstName('');
    setLastName('');
    setPhone('');
    setDob('');
    setSex('');
    setRole('');
    setStatus('');
    setMembershipExpiresAt('');
    fetchAllMembers(page, filterRole);
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    setLoading(true);
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .or(
        `first_name.ilike.%${searchQuery}%,last_name.ilike.%${searchQuery}%,phone.ilike.%${searchQuery}%`
      );
    setSearchResults(data ?? []);
    setLoading(false);
  };

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    const { error } = await supabase
      .from('profiles')
      .update({
        first_name: firstName,
        last_name: lastName,
        phone,
        dob,
        sex,
        role,
        status,
        membership_expires_at: membershipExpiresAt || null,
      })
      .eq('id', profile.id);

    setSaving(false);
    if (error) {
      Alert.alert('Error', 'Failed to save changes.');
    } else {
      Alert.alert('Saved', 'User updated successfully.', [{ text: 'OK', onPress: clearProfile }]);
    }
  };

  const fullName = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ');
  const totalPages = Math.ceil(totalCount / PAGE_SIZE);
  const displayList = searchQuery.trim() ? searchResults : allMembers;
  const availableRoles = ['member', 'trainer', 'staff', 'admin'].filter(
    (r) => !(currentUserRole === 'staff' && r === 'admin')
  );

  if (roleLoading) {
    return (
      <ThemedView style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator color={GREEN} />
      </ThemedView>
    );
  }

  if (!['admin', 'staff'].includes(currentUserRole ?? '')) {
    return (
      <ThemedView style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
        <ThemedText style={{ fontSize: 20, fontWeight: '700', marginBottom: 8 }}>Access Denied</ThemedText>
        <ThemedText style={{ fontSize: 14, opacity: 0.5, textAlign: 'center' }}>You do not have permission to view this page.</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        <View style={styles.header}>
          {profile ? (
            <Pressable onPress={clearProfile}>
              <ThemedText style={styles.backBtn}>← Back to Search</ThemedText>
            </Pressable>
          ) : (
            <ThemedText style={styles.title}>Edit Member</ThemedText>
          )}
        </View>

        {!profile && (
          <>
            <View style={styles.searchRow}>
              <TextInput
                style={styles.searchInput}
                placeholder="Search by name or phone…"
                placeholderTextColor="#999"
                value={searchQuery}
                onChangeText={(text) => {
                  setSearchQuery(text);
                  if (!text.trim()) setSearchResults([]);
                }}
                onSubmitEditing={handleSearch}
                returnKeyType="search"
              />
              <Pressable style={styles.searchBtn} onPress={handleSearch}>
                <ThemedText style={styles.searchBtnText}>Search</ThemedText>
              </Pressable>
            </View>

            {!searchQuery.trim() && (
              <View style={styles.filterRow}>
                {[null, 'member', 'trainer', 'staff', 'admin'].map((r) => (
                  <Pressable
                    key={r ?? 'all'}
                    style={[styles.filterBtn, filterRole === r && styles.filterBtnActive]}
                    onPress={() => setFilterRole(r)}
                  >
                    <ThemedText style={[styles.filterText, filterRole === r && styles.filterTextActive]}>
                      {r ? r.charAt(0).toUpperCase() + r.slice(1) : 'All'}
                    </ThemedText>
                  </Pressable>
                ))}
              </View>
            )}

            {loading ? (
              <ActivityIndicator color={GREEN} style={{ marginTop: 24 }} />
            ) : (
              <>
                <View style={styles.resultsList}>
                  {displayList.map((u) => (
                    <Pressable key={u.id} style={styles.resultItem} onPress={() => applyProfile(u)}>
                      <View style={styles.resultRow}>
                        <View>
                          <ThemedText style={styles.resultName}>
                            {[u.first_name, u.last_name].filter(Boolean).join(' ') || 'Unnamed'}
                          </ThemedText>
                          <ThemedText style={styles.resultSub}>{u.phone ?? u.id}</ThemedText>
                        </View>
                        <View style={styles.resultRight}>
                          <ThemedText style={styles.resultRole}>
                            {u.role ? u.role.charAt(0).toUpperCase() + u.role.slice(1) : ''}
                          </ThemedText>
                          <View style={[styles.statusDot, { backgroundColor: u.status === 'active' ? GREEN : '#dc3232' }]} />
                        </View>
                      </View>
                    </Pressable>
                  ))}
                </View>

                {!searchQuery.trim() && totalPages > 1 && (
                  <View style={styles.pagination}>
                    <Pressable
                      style={[styles.pageBtn, page === 0 && styles.pageBtnDisabled]}
                      onPress={() => setPage((p) => Math.max(0, p - 1))}
                      disabled={page === 0}
                    >
                      <ThemedText style={styles.pageBtnText}>← Prev</ThemedText>
                    </Pressable>
                    <ThemedText style={styles.pageInfo}>{page + 1} / {totalPages}</ThemedText>
                    <Pressable
                      style={[styles.pageBtn, page >= totalPages - 1 && styles.pageBtnDisabled]}
                      onPress={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                      disabled={page >= totalPages - 1}
                    >
                      <ThemedText style={styles.pageBtnText}>Next →</ThemedText>
                    </Pressable>
                  </View>
                )}
              </>
            )}
          </>
        )}

        {profile && (
          <>
            {loading && <ActivityIndicator color={GREEN} style={{ marginTop: 24 }} />}
            {!loading && (
              <View style={styles.form}>
                <ThemedText style={styles.formTitle}>{fullName || 'Unnamed User'}</ThemedText>

                <ThemedText style={styles.label}>First Name</ThemedText>
                <TextInput style={styles.input} value={firstName} onChangeText={setFirstName} placeholderTextColor="#999" placeholder="First name" />

                <ThemedText style={styles.label}>Last Name</ThemedText>
                <TextInput style={styles.input} value={lastName} onChangeText={setLastName} placeholderTextColor="#999" placeholder="Last name" />

                <ThemedText style={styles.label}>Phone</ThemedText>
                <TextInput style={styles.input} value={phone} onChangeText={setPhone} placeholderTextColor="#999" placeholder="Phone" keyboardType="phone-pad" />

                <ThemedText style={styles.label}>Date of Birth</ThemedText>
                <Pressable style={styles.input} onPress={() => setDobModalVisible(true)}>
                  <ThemedText style={{ fontSize: 14, color: dob ? '#000' : '#999' }}>
                    {dob || 'Select your date of birth'}
                  </ThemedText>
                </Pressable>

                <ThemedText style={styles.label}>Sex</ThemedText>
                <View style={styles.optionRow}>
                  {['male', 'female', 'other'].map((s) => (
                    <Pressable key={s} style={[styles.optionBtn, sex === s && styles.optionBtnActive]} onPress={() => setSex(s)}>
                      <ThemedText style={[styles.optionText, sex === s && styles.optionTextActive]}>
                        {s.charAt(0).toUpperCase() + s.slice(1)}
                      </ThemedText>
                    </Pressable>
                  ))}
                </View>

                <ThemedText style={styles.label}>Role</ThemedText>
                <View style={styles.optionRow}>
                  {availableRoles.map((roleOption) => (
                    <Pressable
                      key={roleOption}
                      style={[styles.optionBtn, role === roleOption && styles.optionBtnActive]}
                      onPress={() => setRole(roleOption)}
                    >
                      <ThemedText style={[styles.optionText, role === roleOption && styles.optionTextActive]}>
                        {roleOption.charAt(0).toUpperCase() + roleOption.slice(1)}
                      </ThemedText>
                    </Pressable>
                  ))}
                </View>

                <ThemedText style={styles.label}>Status</ThemedText>
                <View style={styles.optionRow}>
                  {['active', 'inactive'].map((s) => (
                    <Pressable key={s} style={[styles.optionBtn, status === s && styles.optionBtnActive]} onPress={() => setStatus(s)}>
                      <ThemedText style={[styles.optionText, status === s && styles.optionTextActive]}>
                        {s.charAt(0).toUpperCase() + s.slice(1)}
                      </ThemedText>
                    </Pressable>
                  ))}
                </View>

                <ThemedText style={styles.label}>Membership Expires</ThemedText>
                <View style={styles.expiresRow}>
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    placeholder="DD"
                    placeholderTextColor="#999"
                    value={membershipExpiresAt ? membershipExpiresAt.substring(8, 10) : ''}
                    onChangeText={(day) => {
                      const year = membershipExpiresAt.substring(0, 4) || '';
                      const month = membershipExpiresAt.substring(5, 7) || '';
                      if (month || day || year) {
                        const m = month || '01';
                        const d = day.padStart(2, '0') || '01';
                        const y = year || '2024';
                        setMembershipExpiresAt(`${y}-${m}-${d}`);
                      }
                    }}
                    keyboardType="number-pad"
                    maxLength={2}
                  />
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    placeholder="MM"
                    placeholderTextColor="#999"
                    value={membershipExpiresAt ? membershipExpiresAt.substring(5, 7) : ''}
                    onChangeText={(month) => {
                      const year = membershipExpiresAt.substring(0, 4) || '';
                      const day = membershipExpiresAt.substring(8, 10) || '';
                      if (month || day || year) {
                        const m = month.padStart(2, '0') || '01';
                        const d = day || '01';
                        const y = year || '2024';
                        setMembershipExpiresAt(`${y}-${m}-${d}`);
                      }
                    }}
                    keyboardType="number-pad"
                    maxLength={2}
                  />
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    placeholder="YYYY"
                    placeholderTextColor="#999"
                    value={membershipExpiresAt ? membershipExpiresAt.substring(0, 4) : ''}
                    onChangeText={(year) => {
                      const month = membershipExpiresAt.substring(5, 7) || '';
                      const day = membershipExpiresAt.substring(8, 10) || '';
                      if (month || day || year) {
                        const m = month || '01';
                        const d = day || '01';
                        setMembershipExpiresAt(`${year}-${m}-${d}`);
                      }
                    }}
                    keyboardType="number-pad"
                    maxLength={4}
                  />
                  {membershipExpiresAt && (
                    <Pressable
                      style={[styles.optionBtn, { paddingHorizontal: 12 }]}
                      onPress={() => setMembershipExpiresAt('')}
                    >
                      <ThemedText style={styles.optionText}>✕</ThemedText>
                    </Pressable>
                  )}
                </View>

                {currentUserRole === 'staff' && profile?.role === 'admin' ? (
                  <View style={styles.blockedBanner}>
                    <ThemedText style={styles.blockedText}>You cannot edit admin accounts.</ThemedText>
                  </View>
                ) : (
                  <Pressable style={styles.saveBtn} onPress={handleSave} disabled={saving}>
                    {saving
                      ? <ActivityIndicator color="#fff" />
                      : <ThemedText style={styles.saveBtnText}>Save Changes</ThemedText>}
                  </Pressable>
                )}
              </View>
            )}
          </>
        )}

      </ScrollView>

      <DatePicker
        visible={dobModalVisible}
        onClose={() => setDobModalVisible(false)}
        onConfirm={(dateString) => setDob(dateString)}
        initialDate={dob}
        minAge={13}
        accentColor={GREEN}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: {
    paddingTop: 64,
    paddingBottom: 48,
    paddingHorizontal: 24,
    gap: 16,
    maxWidth: 400,
    alignSelf: 'center',
    width: '100%',
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 8 },
  backBtn: { fontSize: 16, color: GREEN, fontWeight: '600' },
  title: { fontSize: 22, fontWeight: '700' },
  searchRow: { flexDirection: 'row', gap: 10 },
  searchInput: {
    flex: 1, backgroundColor: '#f2f2f2', borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: '#000',
  },
  searchBtn: {
    backgroundColor: GREEN, borderRadius: 12,
    paddingHorizontal: 16, justifyContent: 'center',
  },
  searchBtnText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  filterRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  filterBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, backgroundColor: '#f2f2f2' },
  filterBtnActive: { backgroundColor: GREEN },
  filterText: { fontSize: 12, fontWeight: '600', color: '#555' },
  filterTextActive: { color: '#fff' },
  resultsList: { borderRadius: 12, overflow: 'hidden', gap: 2 },
  resultItem: { padding: 14, backgroundColor: '#fafafa', borderRadius: 10 },
  resultRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  resultRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  resultName: { fontSize: 15, fontWeight: '600', color: '#000' },
  resultSub: { fontSize: 12, color: '#888', marginTop: 2 },
  resultRole: { fontSize: 11, color: '#888', fontWeight: '500' },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  pagination: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  pageBtn: { backgroundColor: GREEN, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10 },
  pageBtnDisabled: { backgroundColor: '#ccc' },
  pageBtnText: { color: '#fff', fontWeight: '600', fontSize: 13 },
  pageInfo: { fontSize: 13, fontWeight: '600', opacity: 0.5 },
  form: { gap: 8, marginTop: 8 },
  formTitle: { fontSize: 20, fontWeight: '700', marginBottom: 8 },
  label: { fontSize: 13, fontWeight: '600', opacity: 0.5, marginTop: 8 },
  input: {
    backgroundColor: '#f2f2f2', borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: '#000',
  },
  optionRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  expiresRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  optionBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#f2f2f2' },
  optionBtnActive: { backgroundColor: GREEN },
  optionText: { fontSize: 13, fontWeight: '600', color: '#555' },
  optionTextActive: { color: '#fff' },
  saveBtn: {
    backgroundColor: '#0BCD4C', borderRadius: 14,
    paddingVertical: 14, alignItems: 'center', marginTop: 16,
  },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  blockedBanner: {
    backgroundColor: 'rgba(220,50,50,0.08)', borderRadius: 12,
    paddingVertical: 14, alignItems: 'center', marginTop: 16,
  },
  blockedText: { color: '#dc3232', fontWeight: '600', fontSize: 14 },
});