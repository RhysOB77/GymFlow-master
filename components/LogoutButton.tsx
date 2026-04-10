import { supabase } from '@/supabaseClient';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Button, StyleSheet } from 'react-native';
import { ThemedView } from './themed-view';

export function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleLogout = async () => {
    setLoading(true);
    const { error } = await supabase.auth.signOut();
    setLoading(false);

    if (error) {
      Alert.alert('Logout failed', error.message);
    } else {
      // Navigate to login page
      router.replace('/login');
    }
  };

  return (
    <ThemedView style={styles.container}>
      <Button
        title={loading ? 'Logging out…' : 'Logout'}
        onPress={handleLogout}
        disabled={loading}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { margin: 10 },
});
