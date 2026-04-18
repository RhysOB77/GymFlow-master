import { supabase } from '@/supabaseClient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Button, StyleSheet } from 'react-native';
import { ThemedView } from '../themed-view';

export function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleLogout = async () => {
    setLoading(true);
    const { error } = await supabase.auth.signOut({ scope: 'global' });

    const keys = await AsyncStorage.getAllKeys();
    // console.log('=== ASYNCSTORAGE AFTER LOGOUT:', keys);

    setLoading(false);

    if (error) {
      Alert.alert('Logout failed', error.message);
    } else {
      router.replace('/login');
    }
  };

  return (
    <ThemedView style={styles.container}>
      <Button
        title={loading ? 'Logging out…' : 'Logout'}
        onPress={handleLogout}
        disabled={loading}
        color= '#FFF'
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { margin: 10, backgroundColor:'#0a7ea4', borderRadius: 12, },
});