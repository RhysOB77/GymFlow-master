import { ThemedText } from '@/components/themed-text';
import { supabase } from '@/supabaseClient';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, TextInput, View } from 'react-native';

export function EmailSection() {
  const [saving, setSaving] = useState(false);
  const [email, setEmail] = useState('');

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setEmail(user?.email ?? '');
    };
    load();
  }, []);

  const handleSave = async () => {
    if (!email.trim()) return;
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ email });
    setSaving(false);
    if (error) {
      Alert.alert('Error', error.message);
    } else {
      Alert.alert('Check your inbox', 'A confirmation email has been sent to your new address.');
    }
  };

  return (
    <View style={styles.section}>
      <ThemedText style={styles.sectionTitle}>Email Address</ThemedText>
      <ThemedText style={styles.sectionSub}>A confirmation will be sent to your new address.</ThemedText>

      <ThemedText style={styles.label}>Email</ThemedText>
      <TextInput
        style={styles.input}
        value={email}
        onChangeText={setEmail}
        placeholder="Email"
        placeholderTextColor="#999"
        keyboardType="email-address"
        autoCapitalize="none"
      />

      <Pressable style={styles.saveBtn} onPress={handleSave} disabled={saving}>
        {saving
          ? <ActivityIndicator color="#fff" />
          : <ThemedText style={styles.saveBtnText}>Update Email</ThemedText>}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { backgroundColor: '#f9f9f9', borderRadius: 16, padding: 18, gap: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 4, color: '#000' },
  sectionSub: { fontSize: 12, opacity: 0.5, marginBottom: 4, color: '#000' },
  label: { fontSize: 13, fontWeight: '600', opacity: 0.5, color: '#000' },
  input: { backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: '#000' },
  saveBtn: { backgroundColor: '#0BCD4C', borderRadius: 12, paddingVertical: 12, alignItems: 'center', marginTop: 8 },
  saveBtnText: { color: '#fff', fontWeight: '600', fontSize: 14 },
});