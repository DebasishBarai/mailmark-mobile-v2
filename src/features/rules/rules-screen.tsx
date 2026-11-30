import { useMutation } from 'convex/react';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useActionSheet, type SheetOption } from '@/components/feedback/action-sheet';
import { useToast } from '@/components/feedback/toast';
import { ThemedText } from '@/components/themed-text';
import { Badge, Button, EmptyState, ErrorState, Group, ListRow, LoadingState } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { api } from '@/lib/convex/api';
import { errorMessage } from '@/lib/convex/errors';
import { useLiveQuery } from '@/lib/convex/hooks';
import type { Id, InboxRule } from '@/lib/convex/types';
import { haptic } from '@/lib/haptics';

/**
 * A mailbox's inbox rules, in the order they run, as on the website's Rules
 * tab. Each has an on/off switch; tap to edit, long-press (or the arrows) to
 * reorder, apply to existing mail, or delete.
 */
export function RulesScreen() {
  const { mailboxId } = useLocalSearchParams<{ mailboxId: string }>();
  const theme = useTheme();
  const toast = useToast();
  const sheet = useActionSheet();
  const rules = useLiveQuery(api.inboxRules.listRules, { mailboxId: mailboxId as Id<'mailboxes'> });
  const updateRule = useMutation(api.inboxRules.updateRule);
  const deleteRule = useMutation(api.inboxRules.deleteRule);
  const reorder = useMutation(api.inboxRules.reorderRules);
  const apply = useMutation(api.inboxRules.applyRuleToExisting);
  // The order shown before the server confirms a move.
  const [order, setOrder] = useState<Id<'inboxRules'>[] | null>(null);

  const list = useMemo(() => {
    const data = rules.data ?? [];
    if (!order) return data;
    const byId = new Map(data.map((r) => [r._id, r]));
    return order.map((id) => byId.get(id)).filter((r): r is InboxRule => !!r);
  }, [rules.data, order]);

  const openEditor = (rule?: InboxRule) =>
    router.push({ pathname: '/rule-editor', params: { mailboxId, ...(rule ? { ruleId: rule._id } : {}) } });

  const move = async (index: number, to: number) => {
    const ids = list.map((r) => r._id);
    if (to < 0 || to >= ids.length || to === index) return;
    ids.splice(to, 0, ids.splice(index, 1)[0]);
    setOrder(ids);
    haptic('selection');
    try {
      await reorder({ mailboxId: mailboxId as Id<'mailboxes'>, ruleIds: ids });
    } catch (err) {
      toast.show({ message: errorMessage(err), tone: 'error' });
    } finally {
      setOrder(null);
    }
  };

  const runOnExisting = async (rule: InboxRule) => {
    try {
      const r = await apply({ ruleId: rule._id });
      haptic('success');
      toast.show({
        message: r.continuing
          ? `Sorted ${r.matched} so far; the rest continues in the background`
          : r.matched === 0
            ? 'Nothing in the inbox matches this rule'
            : `Sorted ${r.matched} email${r.matched === 1 ? '' : 's'}`,
        icon: 'check',
      });
    } catch (err) {
      toast.show({ message: errorMessage(err), tone: 'error' });
    }
  };

  const showMenu = (rule: InboxRule, index: number) => {
    const options: SheetOption[] = [{ label: 'Edit', icon: 'pencil', onPress: () => openEditor(rule) }];
    if (index > 0) {
      options.push({ label: 'Move up', icon: 'chevronUp', onPress: () => void move(index, index - 1) });
      options.push({ label: 'Move to top', icon: 'chevronUp', onPress: () => void move(index, 0) });
    }
    if (index < list.length - 1) options.push({ label: 'Move down', icon: 'chevronDown', onPress: () => void move(index, index + 1) });
    if (rule.enabled) options.push({ label: 'Apply to existing emails', icon: 'refresh', onPress: () => void runOnExisting(rule) });
    options.push({
      label: 'Delete rule',
      icon: 'trash',
      destructive: true,
      onPress: () =>
        Alert.alert(`Delete “${rule.name}”?`, 'Mail it already sorted stays where it is.', [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: async () => {
              try {
                await deleteRule({ ruleId: rule._id });
              } catch (err) {
                toast.show({ message: errorMessage(err), tone: 'error' });
              }
            },
          },
        ]),
    });
    sheet.show({ title: rule.name, options });
  };

  const header = (
    <Stack.Screen
      options={{
        title: 'Inbox rules',
        headerRight: () => (
          <Pressable onPress={() => openEditor()} hitSlop={10} accessibilityRole="button" accessibilityLabel="New rule">
            <ThemedText type="bodyStrong" themeColor="accent">
              New
            </ThemedText>
          </Pressable>
        ),
      }}
    />
  );

  if (rules.status === 'loading') return <>{header}<LoadingState /></>;
  if (rules.status === 'error') return <>{header}<ErrorState error={rules.error} onRetry={() => router.back()} /></>;

  return (
    <ScrollView style={{ backgroundColor: theme.background }} contentContainerStyle={styles.scroll} contentInsetAdjustmentBehavior="automatic">
      {header}
      <View style={styles.inner}>
        <ThemedText type="small" themeColor="textSecondary">
          Rules sort new mail as it arrives, before it reaches the inbox. They run top to bottom and the first match wins.
        </ThemedText>
        {list.length === 0 ? (
          <EmptyState
            icon="filter"
            title="No rules yet"
            description="Send mail from clients to a Clients folder, keep newsletters out of the inbox, or block a sender for good."
            actionLabel="New rule"
            onAction={() => openEditor()}
          />
        ) : (
          <Group footer="Long-press a rule to reorder it, apply it to mail already in the inbox, or delete it.">
            {list.map((rule, index) => (
              <ListRow
                key={rule._id}
                title={`${index + 1}. ${rule.name}`}
                subtitle={rule.summary !== rule.name ? rule.summary : undefined}
                subtitleLines={2}
                icon={rule.kind === 'blocklist' ? 'block' : 'filter'}
                iconColor={rule.enabled ? theme.accent : theme.textMuted}
                toggle={{
                  value: rule.enabled,
                  onChange: (enabled) => {
                    haptic('selection');
                    void updateRule({ ruleId: rule._id, enabled }).catch((err) => toast.show({ message: errorMessage(err), tone: 'error' }));
                  },
                }}
                onPress={() => openEditor(rule)}
                onLongPress={() => showMenu(rule, index)}
                accessibilityHint="Long-press for reorder, apply and delete"
              />
            ))}
          </Group>
        )}
        {list.some((r) => r.kind === 'blocklist') ? (
          <View style={styles.row}>
            <Badge label="Blocklist" tone="danger" icon="block" />
            <ThemedText type="caption" themeColor="textMuted" style={styles.flex}>
              Block sender adds addresses to this rule.
            </ThemedText>
          </View>
        ) : null}
        <Button title="Manage folders" icon="folder" variant="secondary" fullWidth onPress={() => router.push({ pathname: '/mail-folders', params: { mailboxId } })} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { alignItems: 'center', paddingBottom: Spacing.eight },
  inner: { width: '100%', maxWidth: MaxContentWidth, padding: Spacing.four, gap: Spacing.four },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  flex: { flex: 1 },
});
