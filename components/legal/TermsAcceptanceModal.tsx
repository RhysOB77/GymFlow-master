import { ThemedText } from '@/components/themed-text';
import { supabase } from '@/supabaseClient';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import Markdown from 'react-native-markdown-display';
import { TERMS_OF_SERVICE, TERMS_VERSION } from './termsContent';

const GREEN = '#0BCD4C';

type Props = {
  visible: boolean;
  userId: string;
  onAccepted: () => void;
};

export function TermsAcceptanceModal({ visible, userId, onAccepted }: Props) {
  const [saving, setSaving] = useState(false);
  const [scrolledToBottom, setScrolledToBottom] = useState(false);

  const handleAccept = async () => {
    setSaving(true);
    const { error } = await supabase
      .from('profiles')
      .update({
        terms_accepted_at: new Date().toISOString(),
        terms_version: TERMS_VERSION,
      })
      .eq('id', userId);

    setSaving(false);
    if (error) {
      console.error('Terms acceptance save failed:', error);
      return;
    }
    onAccepted();
  };

  const handleDecline = async () => {
    await supabase.auth.signOut();
    router.replace('/login');
  };

  const handleScroll = (e: any) => {
    const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
    const nearBottom =
      layoutMeasurement.height + contentOffset.y >= contentSize.height - 40;
    if (nearBottom) setScrolledToBottom(true);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <ThemedText style={styles.title}>Terms of Service</ThemedText>
          <ThemedText style={styles.subtitle}>
            Please read and accept our terms before using the app.
          </ThemedText>

          <ScrollView
            style={styles.scrollArea}
            onScroll={handleScroll}
            scrollEventThrottle={100}
            nestedScrollEnabled
          >
            <Markdown style={markdownStyles}>{TERMS_OF_SERVICE}</Markdown>
          </ScrollView>

          {!scrolledToBottom && (
            <ThemedText style={styles.hint}>
              Scroll to the bottom to continue
            </ThemedText>
          )}

          <View style={styles.actions}>
            <Pressable style={styles.declineBtn} onPress={handleDecline}>
              <ThemedText style={styles.declineText}>Decline</ThemedText>
            </Pressable>
            <Pressable
              style={[
                styles.acceptBtn,
                !scrolledToBottom && styles.acceptBtnDisabled,
              ]}
              onPress={handleAccept}
              disabled={!scrolledToBottom || saving}
            >
              {saving ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <ThemedText style={styles.acceptText}>I Accept</ThemedText>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const markdownStyles = {
  body: { fontSize: 13, lineHeight: 20, color: '#000' },
  heading1: { fontSize: 20, fontWeight: '700' as const, marginTop: 16, marginBottom: 8, color: '#000' },
  heading2: { fontSize: 16, fontWeight: '600' as const, marginTop: 12, marginBottom: 6, color: '#000' },
  strong: { fontWeight: '700' as const },
  bullet_list: { marginVertical: 6 },
  list_item: { marginVertical: 2 },
  link: { color: GREEN },
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 500,
    maxHeight: '90%',
    gap: 12,
  },
  title: { fontSize: 20, fontWeight: '700', color: '#000' },
  subtitle: { fontSize: 14, color: '#555' },
  scrollArea: {
    maxHeight: 400,
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 10,
    padding: 12,
  },
  hint: { fontSize: 12, color: '#999', textAlign: 'center', fontStyle: 'italic' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  declineBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ccc',
    alignItems: 'center',
  },
  declineText: { color: '#555', fontWeight: '600' },
  acceptBtn: {
    flex: 2,
    padding: 12,
    borderRadius: 10,
    backgroundColor: GREEN,
    alignItems: 'center',
  },
  acceptBtnDisabled: { backgroundColor: '#ccc' },
  acceptText: { color: '#fff', fontWeight: '600' },
});