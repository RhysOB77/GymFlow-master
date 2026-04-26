import { supabase } from '@/supabaseClient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text } from 'react-native';

export function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleLogout = async () => {
    setLoading(true);
    const { error } = await supabase.auth.signOut({ scope: 'global' });
    await AsyncStorage.getAllKeys();
    setLoading(false);

    if (error) {
      Alert.alert('Logout failed', error.message);
    } else {
      router.replace('/login');
    }
  };

  return (
    <Pressable
      style={({ pressed }) => [
        styles.button,
        pressed && styles.buttonPressed,
        loading && styles.buttonDisabled,
      ]}
      onPress={handleLogout}
      disabled={loading}
    >
      <Text style={styles.label}>{loading ? 'Logging out…' : 'Logout'}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    marginTop: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: '#0a7ea4',
    borderRadius: 16,
    alignItems: 'center',
  },
  buttonPressed: { opacity: 0.8 },
  buttonDisabled: { opacity: 0.5 },
  label: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
});