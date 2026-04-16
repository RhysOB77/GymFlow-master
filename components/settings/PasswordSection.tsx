import { ThemedText } from '@/components/themed-text';
import { supabase } from '@/supabaseClient';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, TextInput, View } from 'react-native';

export function PasswordSection() {
  const [saving, setSaving] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handleSave = async () => {
    if (!newPassword || !confirmPassword) {
      Alert.alert('Error', 'Please fill in both password fields.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match.');
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters.');
      return;
    }
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setSaving(false);
    if (error) {
      Alert.alert('Error', error.message);
    } else {
      setNewPassword('');
      setConfirmPassword('');
      Alert.alert('Success', 'Your password has been updated.');
    }
  };

  return (
    <View style={styles.section}>
      <ThemedText style={styles.sectionTitle}>Change Password</ThemedText>

      <ThemedText style={styles.label}>New Password</ThemedText>
      <TextInput style={styles.input} value={newPassword} onChangeText={setNewPassword} placeholder="New password" placeholderTextColor="#999" secureTextEntry />

      <ThemedText style={styles.label}>Confirm Password</ThemedText>
      <TextInput style={styles.input} value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Confirm password" placeholderTextColor="#999" secureTextEntry />

      <Pressable style={styles.saveBtn} onPress={handleSave} disabled={saving}>
        {saving
          ? <ActivityIndicator color="#fff" />
          : <ThemedText style={styles.saveBtnText}>Update Password</ThemedText>}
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