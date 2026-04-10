// app/(tabs)/_layout.tsx
import { supabase } from '@/supabaseClient';
import { Tabs } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

export default function TabsLayout() {
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRole = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setRole(null);
        setLoading(false);
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();

      setRole(profile?.role ?? 'member');
      setLoading(false);
    };

    fetchRole();
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }
  console.log("ROLE:", role);
  //const normalizedRole = role?.toLowerCase();


  return (
  <Tabs screenOptions={{ headerShown: false }}>
    <Tabs.Screen name="index" options={{ title: 'Home', headerShown: false }} />
    <Tabs.Screen name="explore" options={{ title: 'Explore', headerShown: false }} />
    <Tabs.Screen name="settings" options={{ title: 'Settings', headerShown: false }} />

    <Tabs.Screen
      name="roleHome"
      options={{
        title: 'Dashboard',
        headerShown: false,
        href:
          role &&
          ['admin', 'trainer', 'staff'].includes(role.toLowerCase())
            ? undefined
            : null, // this hides the tab completely
      }}
    />

  </Tabs>
);

}
