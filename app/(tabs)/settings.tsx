import { DeleteAccountButton } from '@/components/settings/DeleteAccountButton';
import { EmailSection } from '@/components/settings/EmailSection';
import { LogoutButton } from '@/components/settings/LogoutButton';
import { PasswordSection } from '@/components/settings/PasswordSection';
import { ProfileSection } from '@/components/settings/ProfileSection';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

const GREEN = '#0BCD4C';

export default function Settings() {
  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <ThemedText style={styles.pageTitle}>Settings</ThemedText>
        <ProfileSection />
        <EmailSection />
        <PasswordSection />

        <View style={styles.section}>
          <ThemedText style={styles.sectionTitle}>Account</ThemedText>
          <LogoutButton />
          <DeleteAccountButton />
        </View>

        <View style={styles.section}>
          <ThemedText style={styles.sectionTitle}>Legal</ThemedText>
          <Pressable style={styles.linkRow} onPress={() => router.push('/terms')}>
            <ThemedText style={styles.linkText}>Terms of Service</ThemedText>
            <ThemedText style={styles.linkArrow}>›</ThemedText>
          </Pressable>
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: {
    paddingTop: 64,
    paddingBottom: 48,
    paddingHorizontal: 24,
    gap: 24,
    maxWidth: 400,
    alignSelf: 'center',
    width: '100%',
  },
  pageTitle: { fontSize: 26, fontWeight: '700' },
  section: { backgroundColor: '#f9f9f9', borderRadius: 16, padding: 18, gap: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 4, color: '#000' },
  linkRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  linkText: { fontSize: 15, color: '#000', fontWeight: '500' },
  linkArrow: { fontSize: 20, color: '#999', fontWeight: '400' },
});