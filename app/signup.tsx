import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Button, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedInput } from '@/components/themed-input';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { supabase } from '@/supabaseClient';

import { ThemedDropdown } from '@/components/themed-dropdown';

export default function SignupScreen() {
  const router = useRouter();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState(''); // YYYY-MM-DD
  const [sex, setSex] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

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

    const { error } = await supabase.auth.signUp({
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
      <ScrollView>
      <ThemedText type="title">Create Account</ThemedText>

      <ThemedInput placeholder="First Name" value={firstName} onChangeText={setFirstName} />
      <ThemedInput placeholder="Last Name" value={lastName} onChangeText={setLastName} />
      <ThemedInput placeholder="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      <ThemedInput placeholder="Date of Birth (YYYY-MM-DD)" value={dob} onChangeText={setDob} />

      <ThemedDropdown
        value={sex}
        onValueChange={setSex}
        items={[
          { label: 'Select sex', value: '' },
          { label: 'Male', value: 'male' },
          { label: 'Female', value: 'female' },
          { label: 'Other', value: 'other' },
        ]}
      />

      <ThemedInput
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />

      <ThemedInput
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      <ThemedInput
        placeholder="Confirm Password"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        secureTextEntry
      />

      <View style={styles.button}>
        <Button
          title={loading ? 'Creating account…' : 'Sign Up'}
          onPress={handleSignup}
          disabled={loading}
        />
      </View>

      <View style={styles.footer}>
        <ThemedText>Already have an account?</ThemedText>
        <ThemedText type="link" onPress={() => router.push('/login')}>
          Log in
        </ThemedText>
      </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  //container: { flex: 1, justifyContent: 'center', padding: 20, gap: 16 },
  //button: { marginTop: 8 },
  container: { flex: 1, justifyContent: 'center', padding: 20, gap: 16, paddingTop: 80 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center', // centers when content is smaller
    gap: 16,
  },
  button: { marginTop: 8 },
  footer: { marginTop: 16, alignItems: 'center', gap: 4 },
});
