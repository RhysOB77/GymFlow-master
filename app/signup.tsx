import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { DatePicker } from '@/components/date-picker';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { supabase } from '@/supabaseClient';

const GREEN = '#0BCD4C';

export default function SignupScreen() {
  const router = useRouter();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [sex, setSex] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [dobModalVisible, setDobModalVisible] = useState(false);

  const handleOpenDatePicker = () => {
    setDobModalVisible(true);
  };

  const handleConfirmDate = (dateString: string) => {
    setDob(dateString);
  };

  const handleSignup = async () => {
    if (!firstName || !lastName || !email || !password || !confirmPassword) {
      Alert.alert('Missing fields', 'Please fill in all required fields.');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Passwords do not match', 'Please make sure both passwords are the same.');
      return;
    }

    setLoading(true);

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          first_name: firstName,
          last_name: lastName,
          phone,
          dob,
          sex,
        },
      },
    });

    setLoading(false);

    if (error) {
      Alert.alert('Sign up failed', error.message);
    } else if (data.user && data.user.identities && data.user.identities.length === 0) {
      Alert.alert('Email already in use', 'An account with this email already exists.');
    } else {
      Alert.alert(
        'Check your email',
        'A confirmation link has been sent to your email address.'
      );
      router.replace('/login');
    }
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        <ThemedText style={styles.title}>Create Account</ThemedText>

        <View style={styles.form}>
          <ThemedText style={styles.label}>First Name</ThemedText>
          <TextInput
            style={styles.input}
            placeholder="First name"
            placeholderTextColor="#999"
            value={firstName}
            onChangeText={setFirstName}
          />

          <ThemedText style={styles.label}>Last Name</ThemedText>
          <TextInput
            style={styles.input}
            placeholder="Last name"
            placeholderTextColor="#999"
            value={lastName}
            onChangeText={setLastName}
          />

          <ThemedText style={styles.label}>Phone</ThemedText>
          <TextInput
            style={styles.input}
            placeholder="Phone"
            placeholderTextColor="#999"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />

          <ThemedText style={styles.label}>Date of Birth</ThemedText>
          <Pressable style={styles.input} onPress={handleOpenDatePicker}>
            <ThemedText style={{ fontSize: 14, color: dob ? '#000' : '#999' }}>
              {dob || 'Select your date of birth'}
            </ThemedText>
          </Pressable>

          <ThemedText style={styles.label}>Sex</ThemedText>
          <View style={styles.optionRow}>
            {['male', 'female', 'other'].map((s) => (
              <Pressable
                key={s}
                style={[styles.optionBtn, sex === s && styles.optionBtnActive]}
                onPress={() => setSex(s)}
              >
                <ThemedText style={[styles.optionText, sex === s && styles.optionTextActive]}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </ThemedText>
              </Pressable>
            ))}
          </View>

          <ThemedText style={styles.label}>Email</ThemedText>
          <TextInput
            style={styles.input}
            placeholder="Email"
            placeholderTextColor="#999"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <ThemedText style={styles.label}>Password</ThemedText>
          <TextInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor="#999"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <ThemedText style={styles.label}>Confirm Password</ThemedText>
          <TextInput
            style={styles.input}
            placeholder="Confirm password"
            placeholderTextColor="#999"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
          />

          <ThemedText style={styles.termsDisclaimer}>
            By signing up, you agree to our{' '}
            <ThemedText
              style={styles.termsLink}
              onPress={() => router.push('/terms')}
            >
              Terms of Service
            </ThemedText>
            .
          </ThemedText>

          <Pressable
            style={styles.saveBtn}
            onPress={handleSignup}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <ThemedText style={styles.saveBtnText}>Sign Up</ThemedText>
            )}
          </Pressable>
        </View>

        <View style={styles.footer}>
          <ThemedText style={styles.footerText}>Already have an account?</ThemedText>
          <Pressable onPress={() => router.push('/login')}>
            <ThemedText style={styles.footerLink}>Log in</ThemedText>
          </Pressable>
        </View>

      </ScrollView>

      <DatePicker
        visible={dobModalVisible}
        onClose={() => setDobModalVisible(false)}
        onConfirm={handleConfirmDate}
        initialDate={dob}
        minAge={13}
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
  title: { fontSize: 22, fontWeight: '700', marginBottom: 8 },
  form: { gap: 8, marginTop: 8 },
  label: { fontSize: 13, fontWeight: '600', opacity: 0.5, marginTop: 8 },
  input: {
    backgroundColor: '#f2f2f2',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: '#000',
  },
  optionRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  optionBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f2f2f2',
  },
  optionBtnActive: { backgroundColor: GREEN },
  optionText: { fontSize: 13, fontWeight: '600', color: '#555' },
  optionTextActive: { color: '#fff' },
  termsDisclaimer: {
    fontSize: 12,
    color: '#555',
    textAlign: 'center',
    marginTop: 12,
    lineHeight: 18,
  },
  termsLink: {
    fontSize: 12,
    color: GREEN,
    fontWeight: '600',
  },
  saveBtn: {
    backgroundColor: GREEN,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  footer: { marginTop: 16, alignItems: 'center', gap: 4 },
  footerText: { fontSize: 14 },
  footerLink: { color: GREEN, fontWeight: '600', fontSize: 14 },
});