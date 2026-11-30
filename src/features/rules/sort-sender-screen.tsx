import { useMutation } from 'convex/react';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { useToast } from '@/components/feedback/toast';
import { ThemedText } from '@/components/themed-text';
import { Button, Field, Group, Icon, ListRow, Segmented } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useCustomFolders } from '@/features/mail/folders';
import { useTheme } from '@/hooks/use-theme';
import { api } from '@/lib/convex/api';
import { errorMessage } from '@/lib/convex/errors';
import type { Id } from '@/lib/convex/types';
import { rawEmail } from '@/lib/email/address';
import { haptic } from '@/lib/haptics';

const NEW_FOLDER = '__new__';

/**
 * "Always send emails from this sender (or domain) to…", opened from an
 * email's menu. Creates a rule, or adds the sender to one that already files
 * into the chosen folder, as the website's quick action does.
 */
export function SortSenderScreen() {
  const { emailId, mailboxId, from } = useLocalSearchParams<{ emailId: string; mailboxId: string; from: string }>();
  const theme = useTheme();
  const toast = useToast();
  const folders = useCustomFolders(mailboxId as Id<'mailboxes'>);
  const alwaysMove = useMutation(api.inboxRules.alwaysMoveSender);
  const [scope, setScope] = useState<'sender' | 'domain'>('sender');
  const [folderKey, setFolderKey] = useState('');
  const [newFolderName, setNewFolderName] = useState('');
  const [applyToExisting, setApplyToExisting] = useState(true);
  const [busy, setBusy] = useState(false);

  const sender = rawEmail(from ?? '').toLowerCase();
  const domain = sender.split('@')[1] ?? '';
  const canSave = !busy && !!folderKey && (folderKey !== NEW_FOLDER || !!newFolderName.trim());

  const save = async () => {
    if (!canSave) return;
    setBusy(true);
    try {
      const r = await alwaysMove({
        emailId: emailId as Id<'emails'>,
        scope,
        ...(folderKey === NEW_FOLDER ? { newFolderName } : { folderKey }),
        applyToExisting,
      });
      haptic('success');
      const moved = r.applied && r.applied.matched > 0 ? `, ${r.applied.matched} more moved` : '';
      toast.show({ message: `${r.created ? 'Rule created' : 'Rule updated'}${moved}`, icon: 'check' });
      router.back();
    } catch (err) {
      haptic('error');
      toast.show({ message: errorMessage(err), tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const options = [
    ...folders.map((f) => ({ key: f.key, label: f.name, icon: 'folder' as const })),
    { key: 'archive', label: 'Archive', icon: 'archive' as const },
    { key: NEW_FOLDER, label: 'New folder…', icon: 'add' as const },
  ];

  return (
    <KeyboardAwareScrollView keyboardShouldPersistTaps="handled" style={{ backgroundColor: theme.background }} contentContainerStyle={styles.scroll}>
      <Stack.Screen options={{ title: 'Always move' }} />
      <View style={styles.inner}>
        <ThemedText type="label" themeColor="textSecondary">
          Always move mail from
        </ThemedText>
        <Segmented
          value={scope}
          onChange={setScope}
          options={[
            { value: 'sender', label: 'This sender' },
            { value: 'domain', label: 'Whole domain' },
          ]}
        />
        <ThemedText type="bodyStrong" numberOfLines={1}>
          {scope === 'sender' ? sender : `anyone at @${domain}`}
        </ThemedText>

        <Group title="To">
          {options.map((o) => (
            <ListRow
              key={o.key}
              title={o.label}
              icon={o.icon}
              iconColor={folderKey === o.key ? theme.accent : undefined}
              showChevron={false}
              right={folderKey === o.key ? <Icon name="check" size={16} color={theme.accent} /> : undefined}
              onPress={() => {
                haptic('selection');
                setFolderKey(o.key);
              }}
            />
          ))}
        </Group>
        {folderKey === NEW_FOLDER ? (
          <Field label="New folder name" value={newFolderName} onChangeText={setNewFolderName} placeholder="Clients" maxLength={60} autoFocus />
        ) : null}

        <Group>
          <ListRow title="Also move matching mail already in the inbox" icon="refresh" toggle={{ value: applyToExisting, onChange: setApplyToExisting }} />
        </Group>

        <Button title="Create rule" fullWidth loading={busy} disabled={!canSave} onPress={save} />
      </View>
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { alignItems: 'center', paddingBottom: Spacing.eight },
  inner: { width: '100%', maxWidth: MaxContentWidth, padding: Spacing.four, gap: Spacing.four },
});
