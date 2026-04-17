import { DeleteAccountButton } from '@/components/DeleteAccountButton';
import { LogoutButton } from '@/components/LogoutButton';
import { EmailSection } from '@/components/settings/EmailSection';
import { PasswordSection } from '@/components/settings/PasswordSection';
import { ProfileSection } from '@/components/settings/ProfileSection';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ScrollView, StyleSheet, View } from 'react-native';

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
});