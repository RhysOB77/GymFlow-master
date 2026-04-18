import { ThemedText } from '@/components/themed-text';
import { supabase } from '@/supabaseClient';
import { router } from 'expo-router';
import { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Modal,
    Platform,
    Pressable,
    StyleSheet,
    TextInput,
    TouchableWithoutFeedback,
    View,
} from 'react-native';

const CONFIRMATION_WORD = 'DELETE';

export function DeleteAccountButton() {
  const [modalVisible, setModalVisible] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);

  const canConfirm = confirmText.trim().toUpperCase() === CONFIRMATION_WORD;

  const handleOpenModal = () => {
    setConfirmText('');
    setModalVisible(true);
  };

  const handleCloseModal = () => {
    if (deleting) return;
    setModalVisible(false);
    setConfirmText('');
  };

  const performDelete = async () => {
    setDeleting(true);

    try {
      // Call the RPC to delete all user data + auth row
      const { error } = await supabase.rpc('delete_user_account');

      if (error) {
        throw error;
      }

      // Sign out locally to clear the session
      await supabase.auth.signOut();

      setModalVisible(false);
      setConfirmText('');

      // Route back to the login screen
      router.replace('/login');
    } catch (error: any) {
      console.error('Account deletion error:', error);
      if (Platform.OS === 'web') {
        window.alert(`Could not delete account: ${error.message ?? 'Unknown error'}`);
      } else {
        Alert.alert('Error', `Could not delete account: ${error.message ?? 'Unknown error'}`);
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <Pressable style={styles.deleteBtn} onPress={handleOpenModal}>
        <ThemedText style={styles.deleteBtnText}>Delete account</ThemedText>
      </Pressable>

      <Modal visible={modalVisible} animationType="fade" transparent>
        <TouchableWithoutFeedback onPress={handleCloseModal}>
          <View style={styles.overlay}>
            <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
              <View style={styles.card}>
                <ThemedText style={styles.title}>Delete account?</ThemedText>
                <ThemedText style={styles.body}>
                  This will permanently erase your profile, event registrations, and all other
                  data linked to your account. This cannot be undone.
                </ThemedText>
                <ThemedText style={styles.bodyStrong}>
                  {`Type ${CONFIRMATION_WORD} below to confirm.`}
                </ThemedText>

                <TextInput
                  style={styles.input}
                  value={confirmText}
                  onChangeText={setConfirmText}
                  placeholder={CONFIRMATION_WORD}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  editable={!deleting}
                />

                <View style={styles.actions}>
                  <Pressable
                    style={[styles.btn, styles.cancelBtn]}
                    onPress={handleCloseModal}
                    disabled={deleting}
                  >
                    <ThemedText style={styles.cancelBtnText}>Cancel</ThemedText>
                  </Pressable>
                  <Pressable
                    style={[
                      styles.btn,
                      styles.confirmBtn,
                      (!canConfirm || deleting) && styles.confirmBtnDisabled,
                    ]}
                    onPress={performDelete}
                    disabled={!canConfirm || deleting}
                  >
                    {deleting ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <ThemedText style={styles.confirmBtnText}>Delete forever</ThemedText>
                    )}
                  </Pressable>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  deleteBtn: {
    backgroundColor: 'rgba(220,50,50,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(220,50,50,0.3)',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  deleteBtnText: {
    color: '#dc3232',
    fontWeight: '600',
    fontSize: 14,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    gap: 12,
    width: '100%',
    maxWidth: 400,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000',
  },
  body: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  bodyStrong: {
    fontSize: 14,
    color: '#000',
    fontWeight: '600',
    marginTop: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.2)',
    borderRadius: 8,
    padding: 10,
    fontSize: 15,
    color: '#000',
    marginTop: 4,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  btn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtn: {
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.15)',
  },
  cancelBtnText: {
    color: '#000',
    fontWeight: '600',
  },
  confirmBtn: {
    backgroundColor: '#dc3232',
  },
  confirmBtnDisabled: {
    opacity: 0.4,
  },
  confirmBtnText: {
    color: '#fff',
    fontWeight: '600',
  },
});