import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import 'react-native-url-polyfill/auto';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

const getStorage = () => {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') return window.localStorage;
    return undefined;
  }
  return AsyncStorage;
};

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  {
    auth: {
      storage: getStorage(),
      detectSessionInUrl: Platform.OS === 'web',
      persistSession: true,
      autoRefreshToken: true,
    },
  }
);



