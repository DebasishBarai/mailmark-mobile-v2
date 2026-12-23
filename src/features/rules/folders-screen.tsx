import { useMutation } from 'convex/react';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { useActionSheet } from '@/components/feedback/action-sheet';
import { useToast } from '@/components/feedback/toast';
import { ThemedText } from '@/components/themed-text';
import { Button, ErrorState, Field, Group, ListRow, LoadingState } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useWorkspace } from '@/features/workspace/workspace';
import { useTheme } from '@/hooks/use-theme';
import { Alert } from '@/lib/alert';
import { api } from '@/lib/convex/api';
import { errorMessage } from '@/lib/convex/errors';
import { useLiveQuery } from '@/lib/convex/hooks';
import type { Id, MailFolderInfo } from '@/lib/convex/types';
import { haptic } from '@/lib/haptics';

/** Create, rename and delete a mailbox's own folders (the website's Folders tab). */
export function FoldersScreen() {
  const { mailboxId } = useLocalSearchParams<{ mailboxId: string }>();
  const theme = useTheme();
  const toast = useToast();
  const sheet = useActionSheet();
  const { selectMailbox, setFolder } = useWorkspace();
  const folders = useLiveQuery(api.inboxRules.listFolders, { mailboxId: mailboxId as Id<'mailboxes'> });
  const createFolder = useMutation(api.inboxRules.createFolder);
  const renameFolder = useMutation(api.inboxRules.renameFolder);
  const deleteFolder = useMutation(api.inboxRules.deleteFolder);
  const [newName, setNewName] = useState('');
  const [renaming, setRenaming] = useState<{ id: Id<'mailFolders'>; name: string } | null>(null);

  const fail = (err: unknown) => {
    haptic('error');
    toast.show({ message: errorMessage(err), tone: 'error' });
  };

  const add = async () => {
    try {
      const f = await createFolder({ mailboxId: mailboxId as Id<'mailboxes'>, name: newName });
      setNewName('');
      haptic('success');
      toast.show({ message: f.created ? `Created ${f.name}` : `${f.name} already exists`, icon: 'folder' });
    } catch (err) {
      fail(err);
    }
  };

  const showMenu = (f: MailFolderInfo) => {
    if (!f.id) return;
    const id = f.id;
    sheet.show({
      title: f.name,
      options: [
        {
          label: 'Open',
          icon: 'folder',
          // This screen can belong to a mailbox other than the one open in Mail,
          // and sits in a modal over whichever tab opened it.
          onPress: () => {
            selectMailbox(mailboxId as Id<'mailboxes'>);
            setFolder(f.key);
            router.dismissTo('/');
          },
        },
        { label: 'Rename', icon: 'pencil', onPress: () => setRenaming({ id, name: f.name }) },
        {
          label: 'Delete folder',
          icon: 'trash',
          destructive: true,
          onPress: () =>
            Alert.alert(`Delete “${f.name}”?`, 'Its mail moves back to the inbox, and rules that filed into it are switched off.', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Delete', style: 'destructive', onPress: () => void deleteFolder({ folderId: id }).catch(fail) },
            ]),
        },
      ],
    });
  };

  const header = <Stack.Screen options={{ title: 'Folders' }} />;
  if (folders.status === 'loading') return <>{header}<LoadingState /></>;
  if (folders.status === 'error') return <>{header}<ErrorState error={folders.error} /></>;

  const custom = folders.data.filter((f) => f.type === 'custom');
  const system = folders.data.filter((f) => ['inbox', 'archive', 'blocked'].includes(f.key));

  return (
    <KeyboardAwareScrollView keyboardShouldPersistTaps="handled" style={{ backgroundColor: theme.background }} contentContainerStyle={styles.scroll}>
      {header}
      <View style={styles.inner}>
        <View style={styles.addRow}>
          <View style={styles.flex}>
            <Field label="New folder" value={newName} onChangeText={setNewName} placeholder="Clients or Vendors" maxLength={60} onSubmitEditing={add} returnKeyType="done" />
          </View>
          <Button title="Add" icon="add" size="sm" disabled={!newName.trim()} onPress={add} style={styles.addButton} />
        </View>

        {renaming ? (
          <View style={styles.renameBox}>
            <Field label="Rename folder" value={renaming.name} onChangeText={(name) => setRenaming({ id: renaming.id, name })} maxLength={60} autoFocus />
            <View style={styles.addRow}>
              <Button title="Cancel" variant="secondary" size="sm" onPress={() => setRenaming(null)} />
              <Button
                title="Save"
                size="sm"
                disabled={!renaming.name.trim()}
                onPress={async () => {
                  try {
                    await renameFolder({ folderId: renaming.id, name: renaming.name });
                    setRenaming(null);
                  } catch (err) {
                    fail(err);
                  }
                }}
              />
            </View>
          </View>
        ) : null}

        <Group title="Your folders" footer="Tap a folder to open, rename or delete it.">
          {custom.length === 0 ? (
            <ListRow title="No folders yet" icon="folder" showChevron={false} disabled />
          ) : (
            custom.map((f) => <ListRow key={f.key} title={f.name} icon="folder" value={String(f.total)} onPress={() => showMenu(f)} />)
          )}
        </Group>

        <Group title="Built in">
          {system.map((f) => (
            <ListRow
              key={f.key}
              title={f.name}
              subtitle={f.key === 'archive' ? 'Mail a rule kept out of the inbox' : f.key === 'blocked' ? 'Mail from blocked senders' : undefined}
              icon={f.key === 'inbox' ? 'inbox' : f.key === 'archive' ? 'archive' : 'block'}
              value={String(f.total)}
              showChevron={false}
            />
          ))}
        </Group>
        <ThemedText type="caption" themeColor="textMuted">
          Folders belong to this mailbox. Inbox rules can sort new mail into them as it arrives.
        </ThemedText>
      </View>
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { alignItems: 'center', paddingBottom: Spacing.eight },
  inner: { width: '100%', maxWidth: MaxContentWidth, padding: Spacing.four, gap: Spacing.four },
  addRow: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.two },
  addButton: { marginBottom: Spacing.one },
  renameBox: { gap: Spacing.two },
  flex: { flex: 1 },
});
