import { useAction } from 'convex/react';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useToast } from '@/components/feedback/toast';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, Icon } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { Alert } from '@/lib/alert';
import { api } from '@/lib/convex/api';
import { errorMessage } from '@/lib/convex/errors';
import type { Email, UnsubscribeInfo } from '@/lib/convex/types';
import { haptic } from '@/lib/haptics';

const OUTGOING = ['sent', 'outbox', 'drafts'];

// Answers by email id, so reopening a message does not ask again.
const cache = new Map<string, UnsubscribeInfo>();

/**
 * The Unsubscribe button on a received email. Shown only when its
 * List-Unsubscribe headers allow an RFC 8058 one-click request or name a
 * mailto address; links in the message body are never used.
 */
export function UnsubscribeBanner({ email }: { email: Email }) {
  const theme = useTheme();
  const toast = useToast();
  const getOptions = useAction(api.inboxRulesActions.getUnsubscribeOptions);
  const unsubscribe = useAction(api.inboxRulesActions.unsubscribe);
  const [info, setInfo] = useState<UnsubscribeInfo | null>(cache.get(email._id) ?? null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const inbound = !OUTGOING.includes(email.folder);

  useEffect(() => {
    if (!inbound || cache.has(email._id)) return;
    let cancelled = false;
    getOptions({ emailId: email._id })
      .then((r) => {
        cache.set(email._id, r);
        if (!cancelled) setInfo(r);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [email._id, inbound, getOptions]);

  if (!inbound || !info?.available) return null;

  const unsubscribedAt = email.unsubscribedAt ?? info.unsubscribedAt;
  if (done || unsubscribedAt) {
    return (
      <Card style={styles.card}>
        <View style={styles.row}>
          <Icon name="checkCircle" size={18} color={theme.success} />
          <ThemedText type="small" style={styles.flex}>
            {done ?? `You unsubscribed from ${info.sender}.`}
          </ThemedText>
        </View>
      </Card>
    );
  }

  const run = (block: boolean) => {
    const what =
      info.method === 'one-click'
        ? `Mailmark will send a one-click unsubscribe request to ${info.host}.`
        : `Mailmark will email an unsubscribe request to ${info.mailtoAddress} from this mailbox.`;
    Alert.alert(block ? 'Unsubscribe and block?' : 'Unsubscribe?', `${what}${block ? ' Future mail from this sender goes to Blocked.' : ''}`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Unsubscribe',
        style: block ? 'destructive' : 'default',
        onPress: async () => {
          setBusy(true);
          try {
            const r = await unsubscribe({ emailId: email._id, block });
            haptic('success');
            const text =
              (r.method === 'one-click' ? `Unsubscribed from ${r.sender}.` : `Unsubscribe request sent to ${r.mailtoAddress ?? 'the list'}.`) +
              (r.blocked ? ' Sender blocked.' : '');
            setDone(text);
            toast.show({ message: text, icon: 'check' });
          } catch (err) {
            haptic('error');
            toast.show({ message: errorMessage(err), tone: 'error' });
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <Icon name="unsubscribe" size={18} color={theme.textSecondary} />
        <ThemedText type="small" themeColor="textSecondary" style={styles.flex}>
          This email is from a mailing list.
        </ThemedText>
      </View>
      <View style={styles.buttons}>
        <Button title="Unsubscribe" size="sm" variant="secondary" loading={busy} onPress={() => run(false)} />
        <Button title="Unsubscribe & block" size="sm" variant="ghost" disabled={busy} onPress={() => run(true)} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  flex: { flex: 1 },
});
