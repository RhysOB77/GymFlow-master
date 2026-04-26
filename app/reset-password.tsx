import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Button, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedInput } from '@/components/themed-input';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { supabase } from '@/supabaseClient';

export default function ResetPasswordScreen() {
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleResetPassword = async () => {
    // input validation on email
    if (!email) {
      Alert.alert('Missing email', 'Please enter your email address.');
      return;
    }

    setLoading(true); // shows a spinner and prevents user from pressing the submit button again

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: 'yourapp://reset-password', //replace later
    });

    setLoading(false);

    if (error) {
      Alert.alert('Error', error.message);
    } else {
      Alert.alert(
        'Check your email',
        'A password reset link has been sent to your email.'
      );
      router.replace('/login');
    }
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled">
        <ThemedText type="title">Reset Password</ThemedText>

        <ThemedText>
          Enter your email and we'll send you a reset link.
        </ThemedText>

        <ThemedInput
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <View style={styles.button}>
          <Button
            title={loading ? 'Sending…' : 'Send Reset Link'}
            onPress={handleResetPassword}
            disabled={loading}
          />
        </View>

        <View style={styles.footer}>
          <ThemedText type="link" onPress={() => router.back()}>
            Back
          </ThemedText>
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
    gap: 16,
  },
  scrollContent: 
  {
    flexGrow: 1,
    justifyContent: 'center',
    gap: 16,
    maxWidth: 400,
    alignSelf: 'center',
    width: '100%',
  },
  button: {
    marginTop: 8,
  },
  footer: {
    marginTop: 16,
    alignItems: 'center',
    borderRadius: 12,
  },
});
