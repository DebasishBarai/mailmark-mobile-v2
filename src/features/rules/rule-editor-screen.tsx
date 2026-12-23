import { useMutation } from 'convex/react';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { useToast } from '@/components/feedback/toast';
import { ThemedText } from '@/components/themed-text';
import { Button, Chip, Field, Group, HeaderButton, Icon, ListRow, LoadingState, Segmented } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useWorkspace } from '@/features/workspace/workspace';
import { useDiscardGuard } from '@/hooks/use-discard-guard';
import { useTheme } from '@/hooks/use-theme';
import { Alert } from '@/lib/alert';
import { api } from '@/lib/convex/api';
import { errorMessage } from '@/lib/convex/errors';
import { useLiveQuery } from '@/lib/convex/hooks';
import type { Id, InboxRule, MailFolderInfo } from '@/lib/convex/types';
import { scanEmails } from '@/lib/email/address';
import { haptic } from '@/lib/haptics';

/** Create or edit one inbox rule, with the same fields as the website's editor. */
export function RuleEditorScreen() {
  const { mailboxId, ruleId } = useLocalSearchParams<{ mailboxId: string; ruleId?: string }>();
  const rules = useLiveQuery(api.inboxRules.listRules, { mailboxId: mailboxId as Id<'mailboxes'> });
  const folders = useLiveQuery(api.inboxRules.listFolders, { mailboxId: mailboxId as Id<'mailboxes'> });
  if ((ruleId && rules.status === 'loading') || folders.status === 'loading') return <LoadingState />;
  const existing = rules.data?.find((r) => r._id === ruleId);
  return (
    <Editor
      key={existing?._id ?? 'new'}
      mailboxId={mailboxId as Id<'mailboxes'>}
      rule={existing}
      folders={(folders.data ?? []).filter((f) => f.type === 'custom')}
    />
  );
}

const NEW_FOLDER = '__new__';

const lines = (text: string) =>
  text
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

function Editor({ mailboxId, rule, folders }: { mailboxId: Id<'mailboxes'>; rule?: InboxRule; folders: MailFolderInfo[] }) {
  const theme = useTheme();
  const toast = useToast();
  const { mailboxes } = useWorkspace();
  const createRule = useMutation(api.inboxRules.createRule);
  const updateRule = useMutation(api.inboxRules.updateRule);
  const deleteRule = useMutation(api.inboxRules.deleteRule);
  const createFolder = useMutation(api.inboxRules.createFolder);
  const apply = useMutation(api.inboxRules.applyRuleToExisting);

  // An unnamed rule carries its summary as its name; start it blank so the
  // server names it after what it does once saved.
  const [name, setName] = useState(rule && rule.name !== rule.summary ? rule.name : '');
  const [match, setMatch] = useState<'any' | 'all'>(rule?.match ?? 'any');
  const [fromText, setFromText] = useState((rule?.conditions.fromAddresses ?? []).join('\n'));
  const [domainText, setDomainText] = useState((rule?.conditions.fromDomains ?? []).map((d) => `@${d}`).join('\n'));
  const [subjectText, setSubjectText] = useState((rule?.conditions.subjectContains ?? []).join('\n'));
  const [toText, setToText] = useState((rule?.conditions.toAddresses ?? []).join('\n'));
  const [folderKey, setFolderKey] = useState(rule?.actions.moveToFolder ?? '');
  const [newFolderName, setNewFolderName] = useState('');
  const [markRead, setMarkRead] = useState(rule?.actions.markRead ?? false);
  const [markImportant, setMarkImportant] = useState(rule?.actions.markImportant ?? false);
  const [skipInbox, setSkipInbox] = useState(rule?.actions.skipInbox ?? false);
  const [blockSender, setBlockSender] = useState(rule?.actions.blockSender ?? false);
  const [applyNow, setApplyNow] = useState(!rule);
  const [busy, setBusy] = useState(false);

  const current = mailboxes.data?.find((m) => m._id === mailboxId);
  const domainMailboxes = (mailboxes.data ?? []).filter((m) => m.domainId === current?.domainId);
  const fromCount = scanEmails(fromText).length;
  const toCount = scanEmails(toText).length;

  const hasCondition = !!(fromText.trim() || domainText.trim() || subjectText.trim() || toText.trim());
  const hasAction = !!folderKey || markRead || markImportant || skipInbox || blockSender;
  const canSave = hasCondition && hasAction && !busy && (folderKey !== NEW_FOLDER || !!newFolderName.trim());

  const values = JSON.stringify([name, match, fromText, domainText, subjectText, toText, folderKey, newFolderName, markRead, markImportant, skipInbox, blockSender]);
  const [saved] = useState(values);
  const leaving = useDiscardGuard(values !== saved, rule ? undefined : 'This rule has not been created yet.');

  const save = async () => {
    if (!canSave) return;
    setBusy(true);
    try {
      let destination = folderKey === NEW_FOLDER ? '' : folderKey;
      if (folderKey === NEW_FOLDER) destination = (await createFolder({ mailboxId, name: newFolderName })).key;
      // Pasted lists go up as typed: the server splits and validates them,
      // and says which entries it could not read.
      const conditions = {
        ...(fromText.trim() ? { fromAddresses: [fromText] } : {}),
        ...(domainText.trim() ? { fromDomains: [domainText] } : {}),
        ...(subjectText.trim() ? { subjectContains: lines(subjectText) } : {}),
        ...(toText.trim() ? { toAddresses: [toText] } : {}),
      };
      const actions = {
        ...(destination ? { moveToFolder: destination } : {}),
        ...(markRead ? { markRead } : {}),
        ...(markImportant ? { markImportant } : {}),
        ...(skipInbox ? { skipInbox } : {}),
        ...(blockSender ? { blockSender } : {}),
      };
      let id: Id<'inboxRules'>;
      if (rule) {
        await updateRule({ ruleId: rule._id, name, match, conditions, actions });
        id = rule._id;
      } else {
        id = await createRule({ mailboxId, ...(name.trim() ? { name } : {}), match, conditions, actions });
      }
      if (applyNow) {
        const r = await apply({ ruleId: id });
        if (r.matched > 0) toast.show({ message: `Sorted ${r.matched} email${r.matched === 1 ? '' : 's'}${r.continuing ? ' so far' : ''}`, icon: 'check' });
      }
      haptic('success');
      leaving();
      router.back();
    } catch (err) {
      haptic('error');
      toast.show({ message: errorMessage(err), tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = () =>
    rule &&
    Alert.alert(`Delete “${rule.name}”?`, 'Mail it already sorted stays where it is.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteRule({ ruleId: rule._id });
            leaving();
            router.back();
          } catch (err) {
            toast.show({ message: errorMessage(err), tone: 'error' });
          }
        },
      },
    ]);

  const folderOptions: { key: string; label: string; icon: 'close' | 'archive' | 'folder' | 'add' }[] = [
    { key: '', label: "Don't move", icon: 'close' },
    { key: 'archive', label: 'Archive', icon: 'archive' },
    ...folders.map((f) => ({ key: f.key, label: f.name, icon: 'folder' as const })),
    { key: NEW_FOLDER, label: 'New folder…', icon: 'add' },
  ];

  return (
    <KeyboardAwareScrollView keyboardShouldPersistTaps="handled" style={{ backgroundColor: theme.background }} contentContainerStyle={styles.scroll}>
      <Stack.Screen
        options={{
          title: rule ? 'Edit rule' : 'New rule',
          headerRight: () => <HeaderButton title="Save" strong disabled={!canSave} onPress={save} />,
        }}
      />
      <View style={styles.inner}>
        <Field label="Name" value={name} onChangeText={setName} placeholder="Clients (optional)" maxLength={100} />

        <View style={styles.section}>
          <ThemedText type="label" themeColor="textSecondary">
            When an email arrives
          </ThemedText>
          <Segmented
            value={match}
            onChange={setMatch}
            options={[
              { value: 'any', label: 'Match any' },
              { value: 'all', label: 'Match all' },
            ]}
          />
        </View>

        <Field
          label="From any of these addresses"
          value={fromText}
          onChangeText={setFromText}
          multiline
          compact
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          placeholder={'Paste a list, one per line or comma separated'}
          hint={fromCount > 0 ? `${fromCount} address${fromCount === 1 ? '' : 'es'}` : undefined}
        />
        <Field
          label="From any of these domains"
          value={domainText}
          onChangeText={setDomainText}
          multiline
          compact
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="@client.com"
        />
        <Field label="Subject contains (one phrase per line)" value={subjectText} onChangeText={setSubjectText} multiline compact placeholder="invoice" />
        <View style={styles.section}>
          <Field
            label="Sent to (To or Cc)"
            value={toText}
            onChangeText={setToText}
            multiline
            compact
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            placeholder="sales@yourdomain.com"
            hint={toCount > 0 ? `${toCount} address${toCount === 1 ? '' : 'es'}` : undefined}
          />
          {domainMailboxes.length > 0 ? (
            <View style={styles.chips}>
              {domainMailboxes.map((m) => (
                <Chip
                  key={m._id}
                  label={m.fullAddress}
                  icon="add"
                  onPress={() => {
                    if (!scanEmails(toText).includes(m.fullAddress.toLowerCase())) setToText((t) => (t.trim() ? `${t.trim()}\n${m.fullAddress}` : m.fullAddress));
                  }}
                />
              ))}
            </View>
          ) : null}
        </View>

        <Group title="Move to folder">
          {folderOptions.map((o) => (
            <ListRow
              key={o.key || 'none'}
              title={o.label}
              icon={o.icon}
              iconColor={folderKey === o.key ? theme.accent : undefined}
              showChevron={false}
              disabled={blockSender}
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

        <Group title="Also">
          <ListRow title="Mark as read" icon="markRead" toggle={{ value: markRead, onChange: setMarkRead }} />
          <ListRow title="Mark as important" icon="important" toggle={{ value: markImportant, onChange: setMarkImportant }} />
          <ListRow title="Skip inbox" subtitle={folderKey ? undefined : 'Goes to Archive'} icon="archive" toggle={{ value: skipInbox, onChange: setSkipInbox }} />
          <ListRow title="Block sender" subtitle="Goes to Blocked" icon="block" destructive toggle={{ value: blockSender, onChange: setBlockSender }} />
        </Group>

        <Group>
          <ListRow title="Also apply to emails already in the inbox" icon="refresh" toggle={{ value: applyNow, onChange: setApplyNow }} />
        </Group>

        <Button title={rule ? 'Save rule' : 'Create rule'} fullWidth loading={busy} disabled={!canSave} onPress={save} />
        {!hasCondition || !hasAction ? (
          <ThemedText type="caption" themeColor="textMuted" style={styles.center}>
            {!hasCondition ? 'Add at least one condition.' : 'Pick at least one action.'}
          </ThemedText>
        ) : null}
        {rule ? <Button title="Delete rule" variant="danger" fullWidth onPress={confirmDelete} /> : null}
      </View>
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { alignItems: 'center', paddingBottom: Spacing.eight },
  inner: { width: '100%', maxWidth: MaxContentWidth, padding: Spacing.four, gap: Spacing.four },
  section: { gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  center: { textAlign: 'center' },
});
