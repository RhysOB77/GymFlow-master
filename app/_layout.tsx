import { TermsAcceptanceModal } from '@/components/legal/TermsAcceptanceModal';
import { TERMS_VERSION } from '@/components/legal/termsContent';
import { supabase } from '@/supabaseClient';
import { Stack } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { AppState } from 'react-native';

export default function RootLayout() {
  const [session, setSession] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [needsAcceptance, setNeedsAcceptance] = useState(false);
  const [acceptanceChecked, setAcceptanceChecked] = useState(false);

  useEffect(() => {
    const appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        supabase.auth.startAutoRefresh();
      } else {
        supabase.auth.stopAutoRefresh();
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION') {
        setSession(session);
        setLoading(false);
      } else {
        setSession(session);
      }

      // Reset acceptance check when session changes (login/logout)
      if (!session) {
        setNeedsAcceptance(false);
        setAcceptanceChecked(false);
      }
    });

    return () => {
      appStateSub.remove();
      subscription.unsubscribe();
    };
  }, []);

  // Check if the logged-in user has accepted the current ToS version
  useEffect(() => {
    if (!session?.user?.id) return;

    const checkTerms = async () => {
      const { data: profile } = await supabase
        .from('profiles')
        .select('terms_version')
        .eq('id', session.user.id)
        .single();

      setNeedsAcceptance(profile?.terms_version !== TERMS_VERSION);
      setAcceptanceChecked(true);
    };

    checkTerms();
  }, [session?.user?.id]);

  if (loading) return null;

  if (!session) {
    return (
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="signup" options={{ headerShown: false }} />
      </Stack>
    );
  }

  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="terms" options={{ headerShown: false }} />
      </Stack>

      {acceptanceChecked && session.user?.id && (
        <TermsAcceptanceModal
          visible={needsAcceptance}
          userId={session.user.id}
          onAccepted={() => setNeedsAcceptance(false)}
        />
      )}
    </>
  );
}