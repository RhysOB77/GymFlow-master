import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Button, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedInput } from '@/components/themed-input';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { supabase } from '@/supabaseClient';

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Missing fields', 'Please enter email and password');
      return;
    }

    setLoading(true);

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.user) {
      setLoading(false);
      Alert.alert('Login Failed', error?.message ?? 'Unknown error');
      return;
    }

    // Fetch user role
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .single();

    setLoading(false);

    if (profileError || !profile) {
      Alert.alert('Login Failed', 'Unable to load user role');
      return;
    }

    router.replace('/(tabs)');
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <ThemedText type="title">Login</ThemedText>

        <ThemedInput
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <ThemedInput
          placeholder="Password"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <View style={styles.button}>
          <Button
            title={loading ? 'Logging in…' : 'Login'}
            onPress={handleLogin}
            disabled={loading}
          />
        </View>

        {/* Reset Password Button */}
        <Pressable
          style={styles.button}
          onPress={() => router.push('/reset-password')}
        >
          <ThemedText type="link">Forgotten password?</ThemedText>
        </Pressable>

        <ThemedText
          type="link"
          style={{ marginTop: 8 }}
          onPress={() => router.push('/signup')}
        >
          Create an account
        </ThemedText>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center', // centers when content is smaller
    gap: 16,
  },
  button: { marginTop: 8 },
});
