import { ThemedText } from '@/components/themed-text';
import { supabase } from '@/supabaseClient';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, TextInput, View } from 'react-native';

export function ProfileSection() {
  const [saving, setSaving] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: profile } = await supabase
        .from('profiles')
        .select('first_name, last_name, phone')
        .eq('id', user.id)
        .single();
      setFirstName(profile?.first_name ?? '');
      setLastName(profile?.last_name ?? '');
      setPhone(profile?.phone ?? '');
    };
    load();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setSaving(false); return; }
    const { error } = await supabase
      .from('profiles')
      .update({ first_name: firstName, last_name: lastName, phone })
      .eq('id', user.id);
    setSaving(false);
    if (error) {
      Alert.alert('Error', 'Failed to save profile.');
    } else {
      Alert.alert('Saved', 'Your profile has been updated.');
    }
  };

  return (
    <View style={styles.section}>
      <ThemedText style={styles.sectionTitle}>Profile</ThemedText>

      <ThemedText style={styles.label}>First Name</ThemedText>
      <TextInput style={styles.input} value={firstName} onChangeText={setFirstName} placeholder="First name" placeholderTextColor="#999" />

      <ThemedText style={styles.label}>Last Name</ThemedText>
      <TextInput style={styles.input} value={lastName} onChangeText={setLastName} placeholder="Last name" placeholderTextColor="#999" />

      <ThemedText style={styles.label}>Phone</ThemedText>
      <TextInput style={styles.input} value={phone} onChangeText={setPhone} placeholder="Phone" placeholderTextColor="#999" keyboardType="phone-pad" />

      <Pressable style={styles.saveBtn} onPress={handleSave} disabled={saving}>
        {saving
          ? <ActivityIndicator color="#fff" />
          : <ThemedText style={styles.saveBtnText}>Save Profile</ThemedText>}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { backgroundColor: '#f9f9f9', borderRadius: 16, padding: 18, gap: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 4, color: '#000' },
  label: { fontSize: 13, fontWeight: '600', opacity: 0.5, color: '#000' },
  input: { backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: '#000' },
  saveBtn: { backgroundColor: '#0BCD4C', borderRadius: 12, paddingVertical: 12, alignItems: 'center', marginTop: 8 },
  saveBtnText: { color: '#fff', fontWeight: '600', fontSize: 14 },
});