import { TERMS_OF_SERVICE } from '@/components/legal/termsContent';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet } from 'react-native';

const GREEN = '#0BCD4C';

export default function TermsScreen() {
  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={true}
      >
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ThemedText style={styles.backText}>← Back</ThemedText>
        </Pressable>

        <ThemedText style={styles.body}>{TERMS_OF_SERVICE}</ThemedText>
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
    maxWidth: 600,
    alignSelf: 'center',
    width: '100%',
  },
  backBtn: { marginBottom: 16 },
  backText: { fontSize: 16, color: GREEN, fontWeight: '600' },
  body: {
    fontSize: 14,
    lineHeight: 22,
  },
});