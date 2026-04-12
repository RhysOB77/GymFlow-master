import { LogoutButton } from '@/components/LogoutButton';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';

export default function Settings() {
  return (
    <ThemedView
      style={{
        flex: 1,
        justifyContent: "flex-start",
        paddingTop: 20,
        alignItems: "center",
      }}
    >
      <ThemedText>Settings page</ThemedText>
      <LogoutButton />
    </ThemedView>
  );
}
