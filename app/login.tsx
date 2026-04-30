import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Button, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedInput } from '@/components/themed-input';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { supabase } from '@/supabaseClient';

function DumbbellLogo() {
  const PLATE_COLOR = '#0BCD4C';
  const BAR_COLOR = '#09a83e';
  const COLLAR_COLOR = '#07922f';

  return (
    <View style={logo.wrapper}>
      <View style={[logo.plate, { backgroundColor: PLATE_COLOR }]} />
      <View style={[logo.collar, { backgroundColor: COLLAR_COLOR }]} />
      <View style={[logo.bar, { backgroundColor: BAR_COLOR }]} />
      <View style={[logo.collar, { backgroundColor: COLLAR_COLOR }]} />
      <View style={[logo.plate, { backgroundColor: PLATE_COLOR }]} />
    </View>
  );
}

const logo = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  plate: {
    width: 18,
    height: 64,
    borderRadius: 4,
  },
  collar: {
    width: 10,
    height: 44,
    borderRadius: 3,
  },
  bar: {
    width: 120,
    height: 20,
    borderRadius: 10,
  },
});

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

    // direct client-to-Supabase call. It's part of Supabase Auth
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.user) {
      setLoading(false);
      Alert.alert('Login Failed', error?.message ?? 'Unknown error');
      return;
    }

    // Supabase's PostgREST API - auto generates REST endpoints from your database tables
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .single();

    setLoading(false);

    // console.log('login result:', JSON.stringify({ data, error }));

    if (profileError || !profile) {
      Alert.alert('Login Failed', 'Unable to load user role');
      return;
    }

    router.replace('/');

    console.log((await supabase.auth.getSession()).data.session?.access_token)
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.logoBlock}>
          <DumbbellLogo />
          <ThemedText style={styles.title} numberOfLines={1} adjustsFontSizeToFit>
            GymFlow
          </ThemedText>
          <ThemedText style={styles.tagline}>TRAIN SMARTER</ThemedText>
        </View>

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
    justifyContent: 'center',
    gap: 16,
    maxWidth: 400,
    alignSelf: 'center',
    width: '100%',
  },
  button: { marginTop: 8 },
  logoBlock: {
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    fontSize: 52,
    fontWeight: '800',
    color: '#0BCD4C',
    letterSpacing: -2,
    textAlign: 'center',
    lineHeight: 58,
    paddingTop: 10,
  },
  tagline: {
    fontSize: 11,
    fontWeight: '600',
    color: '#07922f',
    letterSpacing: 6,
    textAlign: 'center',
    marginTop: 4,
    paddingBottom: 32,
  },
});