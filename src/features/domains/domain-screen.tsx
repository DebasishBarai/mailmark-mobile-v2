import * as Clipboard from 'expo-clipboard';
import { useAction, useMutation } from 'convex/react';
import { Stack, router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Pressable, Share, StyleSheet, View } from 'react-native';

import { useActionSheet } from '@/components/feedback/action-sheet';
import { useToast } from '@/components/feedback/toast';
import { ThemedText } from '@/components/themed-text';
import { Avatar, Badge, Button, Card, ErrorState, Group, Icon, IconButton, ListRow, LoadingState, ProgressBar, Screen } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { AVATAR_NOTE, pickAvatarImage } from '@/features/mailboxes/pick-avatar';
import { useWorkspace } from '@/features/workspace/workspace';
import { useTheme } from '@/hooks/use-theme';
import { Alert } from '@/lib/alert';
import { WebLinks } from '@/lib/config';
import { api } from '@/lib/convex/api';
import { errorMessage } from '@/lib/convex/errors';
import { useLiveQuery, useRefreshKey } from '@/lib/convex/hooks';
import type { DomainWithRegion, Id } from '@/lib/convex/types';
import { timeAgo } from '@/lib/format';
import { haptic } from '@/lib/haptics';

import { ADDRESS_WHY, BusinessAddressForm } from './business-address';
import { DNS_RECORD_GROUPS, canRetryMailFrom, dnsProgress, dnsRecords, fullHost, zoneFile, type DnsRecord, type DnsRecordGroup } from './dns';
import { RemovalNotice } from './removal-notice';

export function DomainScreen({ id }: { id: string }) {
  const { key, refreshing, refresh } = useRefreshKey();
  const domain = useLiveQuery(api.domains.getById, { domainId: id as Id<'domains'> });
  if (domain.status === 'loading') return <LoadingState />;
  if (domain.status === 'error') return <ErrorState error={domain.error} onRetry={refresh} />;
  if (!domain.data) return <ErrorState title="Domain not found" error={new Error('It may have been removed.')} onRetry={() => router.back()} />;
  return <DomainDetail key={key} domain={domain.data} refreshing={refreshing} onRefresh={refresh} />;
}

function DomainDetail({ domain, refreshing, onRefresh }: { domain: DomainWithRegion; refreshing: boolean; onRefresh: () => void }) {
  const theme = useTheme();
  const toast = useToast();
  const sheet = useActionSheet();
  const verify = useAction(api.domains.verifyDns);
  const retryMailFrom = useAction(api.domains.retryMailFromVerification);
  const removeDomain = useAction(api.domains.remove);
  const updateDisplayName = useMutation(api.mailboxes.updateDisplayName);
  const setDomainAvatar = useAction(api.mailboxes.setDomainAvatar);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const { mailboxes } = useWorkspace();
  const [busy, setBusy] = useState<'verify' | 'retry' | 'remove' | null>(null);

  const records = dnsRecords(domain);
  const { done, total } = dnsProgress(records);
  const domainMailboxes = (mailboxes.data ?? []).filter((m) => m.domainId === domain._id);

  const check = async () => {
    setBusy('verify');
    try {
      const result = await verify({ domainId: domain._id });
      haptic(result.verified ? 'success' : 'warning');
      toast.show({
        message: result.verified ? 'All records found. Your domain is verified.' : result.error ? result.error : 'Some records are still missing. DNS changes can take a while to spread.',
        tone: result.verified ? 'success' : 'default',
        icon: result.verified ? 'checkCircle' : 'pending',
      });
    } catch (err) {
      toast.show({ message: errorMessage(err), tone: 'error' });
    } finally {
      setBusy(null);
    }
  };

  const retry = async () => {
    setBusy('retry');
    try {
      await retryMailFrom({ domainId: domain._id });
      toast.show({ message: 'Asked AWS to check the MAIL FROM record again.', icon: 'refresh' });
    } catch (err) {
      toast.show({ message: errorMessage(err), tone: 'error' });
    } finally {
      setBusy(null);
    }
  };

  const remove = () =>
    Alert.alert(`Remove ${domain.domain}?`, `This deletes the domain and its ${domainMailboxes.length} mailbox(es), including their mail, and removes it from AWS SES. This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove domain',
        style: 'destructive',
        onPress: async () => {
          setBusy('remove');
          try {
            await removeDomain({ domainId: domain._id });
            haptic('success');
            router.back();
          } catch (err) {
            toast.show({ message: errorMessage(err), tone: 'error' });
            setBusy(null);
          }
        },
      },
    ]);

  const copy = async (text: string, what: string) => {
    await Clipboard.setStringAsync(text);
    haptic('light');
    toast.show({ message: `${what} copied`, icon: 'copy' });
  };

  const shareZone = () =>
    sheet.show({
      title: 'DNS records',
      options: [
        { label: 'Copy as zone file', icon: 'copy', onPress: () => copy(zoneFile(domain.domain, records), 'Zone file') },
        { label: 'Share zone file', icon: 'share', onPress: () => void Share.share({ title: `${domain.domain} DNS`, message: zoneFile(domain.domain, records) }) },
        { label: 'Setup guide', icon: 'docs', onPress: () => void WebBrowser.openBrowserAsync(WebLinks.domainSetup) },
      ],
    });

  // One profile image for every mailbox on the domain.
  const applyAvatar = async (remove: boolean) => {
    setAvatarBusy(true);
    try {
      const image = remove ? null : await pickAvatarImage();
      if (!remove && image === null) return; // picker cancelled
      const count = await setDomainAvatar({ domainId: domain._id, image });
      haptic('success');
      toast.show({
        message: `${remove ? 'Removed the profile image from' : 'Profile image set on'} ${count} mailbox${count === 1 ? '' : 'es'}`,
        icon: 'check',
      });
    } catch (err) {
      toast.show({ message: errorMessage(err), tone: 'error' });
    } finally {
      setAvatarBusy(false);
    }
  };

  const chooseDomainAvatar = () =>
    sheet.show({
      title: 'Profile image for all mailboxes',
      message: `Replaces the profile image on all ${domainMailboxes.length} mailbox${domainMailboxes.length === 1 ? '' : 'es'} on ${domain.domain}. You can still change one mailbox afterwards. ${AVATAR_NOTE}`,
      options: [
        { label: 'Choose image', icon: 'photo', onPress: () => void applyAvatar(false) },
        ...(domainMailboxes.some((m) => m.avatarUrl)
          ? [{ label: 'Remove from all', icon: 'trash' as const, destructive: true, onPress: () => void applyAvatar(true) }]
          : []),
      ],
    });

  const editName = (id: Id<'mailboxes'>, current?: string) => {
    if (process.env.EXPO_OS === 'ios') {
      Alert.prompt('Display name', 'Shown to recipients in the From line.', async (value) => {
        try {
          await updateDisplayName({ mailboxId: id, displayName: value ?? '' });
        } catch (err) {
          toast.show({ message: errorMessage(err), tone: 'error' });
        }
      }, 'plain-text', current ?? '');
    } else {
      router.push(`/mailbox-settings/${id}`);
    }
  };

  return (
    <Screen form refreshing={refreshing} onRefresh={onRefresh}>
      <Stack.Screen
        options={{
          title: domain.domain,
          headerRight: () => <IconButton icon="share" label="Share DNS records" color={theme.accent} onPress={shareZone} />,
        }}
      />
      <Card style={styles.status}>
        <View style={styles.statusTop}>
          <View style={[styles.statusIcon, { backgroundColor: domain.verified ? theme.successSoft : theme.warningSoft }]}>
            <Icon name={domain.verified ? 'checkCircle' : 'pending'} size={22} color={domain.verified ? theme.success : theme.warning} />
          </View>
          <View style={styles.flex}>
            <ThemedText type="heading">{domain.verified ? 'Verified' : 'Waiting for DNS'}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {done} of {total} records found
              {domain.lastVerificationCheckAt ? ` · checked ${timeAgo(domain.lastVerificationCheckAt)}` : ''}
            </ThemedText>
          </View>
        </View>
        <ProgressBar value={total ? done / total : 0} color={domain.verified ? theme.success : theme.accent} />
        {domain.lastVerificationError && !domain.verified ? (
          <ThemedText type="small" themeColor="warning">
            {domain.lastVerificationError}
          </ThemedText>
        ) : null}
        {/* The nightly cleanup removes domains still unverified after 7 days,
            and nothing else tells the owner (see src/lib/domain-removal.ts). */}
        {!domain.verified ? <RemovalNotice createdAt={domain._creationTime} domainId={domain._id} domain={domain.domain} /> : null}
        {!domain.verified ? (
          <ThemedText type="small" themeColor="textSecondary">
            Add the required records below at your DNS provider first. Tap a value to copy it. Changes usually appear within minutes but can take up to 48 hours.
          </ThemedText>
        ) : null}
        <Button title="Check DNS now" icon="refresh" variant={domain.verified ? 'secondary' : 'primary'} loading={busy === 'verify'} disabled={busy !== null} onPress={check} />
        {canRetryMailFrom(domain) ? (
          <View style={styles.retry}>
            <ThemedText type="small" themeColor="textSecondary">
              AWS stopped checking your MAIL FROM record after an earlier failure. The record now looks right, so ask it to look again.
            </ThemedText>
            <Button title="Retry MAIL FROM verification" variant="secondary" size="sm" loading={busy === 'retry'} disabled={busy !== null} onPress={retry} />
          </View>
        ) : null}
      </Card>

      <View style={styles.records}>
        <ThemedText type="label" themeColor="textSecondary" style={styles.sectionLabel}>
          DNS records
        </ThemedText>
        {DNS_RECORD_GROUPS.map((group) => (
          <View key={group} style={styles.records}>
            <GroupIntro group={group} domain={domain} />
            {records
              .filter((r) => r.group === group)
              .map((r) => (
                <RecordCard key={r.key} record={r} domain={domain.domain} onCopy={copy} />
              ))}
          </View>
        ))}
      </View>

      {!domain.verified ? (
        <Group title="Stuck? We'll set it up with you">
          <ListRow
            title="Request a free setup call"
            subtitle="We'll go through these records with you, step by step."
            icon="help"
            onPress={() => router.push({ pathname: '/setup-call', params: { domainId: domain._id, domain: domain.domain } })}
          />
        </Group>
      ) : null}

      <Group title="Business mailing address" footer={`${ADDRESS_WHY.replace('you send.', `you send from ${domain.domain}.`)} A P.O. box is fine.`}>
        <BusinessAddressForm domainId={domain._id} saved={domain.postalAddress} />
      </Group>

      <Group
        title="Mailboxes"
        accessory={
          <Pressable onPress={() => router.push({ pathname: '/new-mailbox', params: { domainId: domain._id } })} hitSlop={8}>
            <ThemedText type="smallStrong" themeColor="accentInk">
              Add
            </ThemedText>
          </Pressable>
        }
        footer={domainMailboxes.length === 0 ? 'Create a mailbox such as hello@ or support@ to send and receive mail.' : undefined}>
        {domainMailboxes.map((m) => (
          <ListRow
            key={m._id}
            title={m.fullAddress}
            subtitle={m.displayName || 'No display name'}
            left={<Avatar name={m.displayName || m.address} size={32} imageUrl={m.avatarUrl} />}
            onPress={() => router.push(`/mailbox-settings/${m._id}`)}
            onLongPress={() => editName(m._id, m.displayName)}
          />
        ))}
        {domainMailboxes.length > 0 ? (
          <ListRow
            title={avatarBusy ? 'Saving...' : 'Profile image for all mailboxes'}
            icon="photo"
            disabled={avatarBusy}
            onPress={chooseDomainAvatar}
          />
        ) : null}
      </Group>

      <Group title="Danger zone">
        <ListRow title="Remove domain" icon="trash" destructive disabled={busy !== null} onPress={remove} showChevron={false} />
      </Group>
    </Screen>
  );
}

function GroupIntro({ group, domain }: { group: DnsRecordGroup; domain: DomainWithRegion }) {
  const theme = useTheme();
  if (group === 'required') {
    const count = domain.sesDkimTokens?.length ?? 0;
    return (
      <View style={styles.groupIntro}>
        <ThemedText type="smallStrong">Required to send email</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {count > 0 ? `Add these ${count} records first.` : 'Add these records first.'} Your domain is ready to send as soon as we find them.
        </ThemedText>
      </View>
    );
  }
  if (group === 'recommended') {
    return (
      <View style={styles.groupIntro}>
        <ThemedText type="smallStrong">Recommended</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          These help your emails reach the inbox instead of the spam folder. Add them now or later. They do not block sending.
        </ThemedText>
      </View>
    );
  }
  // Already pointing at Mailmark: this owner receives mail here on purpose, so
  // the "skip this" warning would read as advice to remove a record their inbox
  // depends on.
  if (domain.mxVerified) {
    return (
      <View style={styles.groupIntro}>
        <ThemedText type="smallStrong">Receiving email in Mailmark</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          This record is set up, so email sent to @{domain.domain} arrives in your Mailmark inbox. Keep it as it is.
        </ThemedText>
      </View>
    );
  }
  return (
    <View style={styles.groupIntro}>
      <ThemedText type="smallStrong">Optional: only to receive email in Mailmark</ThemedText>
      <View style={[styles.mxWarning, { backgroundColor: theme.warningSoft }]}>
        <Icon name="warning" size={16} color={theme.warning} />
        <ThemedText type="small" themeColor="warning" style={styles.flex}>
          Skip this record if you already get email at @{domain.domain} through Gmail, Outlook, GoDaddy or any other provider. Changing it moves your inbox to Mailmark, and new email will stop arriving where you read it today. You do not need it to send emails.
        </ThemedText>
      </View>
    </View>
  );
}

function RecordCard({ record, domain, onCopy }: { record: DnsRecord; domain: string; onCopy: (text: string, what: string) => void }) {
  const theme = useTheme();
  const optional = record.group === 'receiving' && !record.verified;
  // A record already in place needs nothing from the owner, so it folds to one
  // line and leaves the screen to the ones still missing.
  const [open, setOpen] = useState(false);
  if (record.verified && !open) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: false }}
        accessibilityLabel={`${record.purpose}, ${record.type} record, found. Show details`}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.record, { backgroundColor: pressed ? theme.backgroundSelected : theme.surfaceRaised, borderColor: theme.border }]}>
        <View style={styles.recordTop}>
          <Badge label={record.type} />
          <ThemedText type="smallStrong" style={styles.flex}>
            {record.purpose}
          </ThemedText>
          <Badge label="Found" tone="success" icon="check" />
          <Icon name="chevronDown" size={14} color={theme.textMuted} />
        </View>
      </Pressable>
    );
  }
  return (
    <View style={[styles.record, { backgroundColor: theme.surfaceRaised, borderColor: record.verified || optional ? theme.border : theme.warningSoft }]}>
      <View style={styles.recordTop}>
        <Badge label={record.type} />
        <ThemedText type="smallStrong" style={styles.flex}>
          {record.purpose}
        </ThemedText>
        {record.verified ? <Badge label="Found" tone="success" icon="check" /> : optional ? <Badge label="Optional" /> : <Badge label="Missing" tone="warning" />}
        {record.verified ? <IconButton icon="chevronUp" label={`Hide ${record.purpose} details`} size={14} color={theme.textMuted} onPress={() => setOpen(false)} style={styles.fold} /> : null}
      </View>
      <ThemedText type="caption" themeColor="textMuted">
        {record.explanation}
      </ThemedText>
      <CopyField label="Host" value={record.name} hint={fullHost(record, domain)} onCopy={() => onCopy(record.name, 'Host')} />
      {record.priority ? <CopyField label="Priority" value={record.priority} onCopy={() => onCopy(record.priority!, 'Priority')} /> : null}
      <CopyField label="Value" value={record.value} onCopy={() => onCopy(record.value, 'Value')} />
      {record.note ? (
        <ThemedText type="caption" themeColor="warning">
          {record.note}
        </ThemedText>
      ) : null}
      {record.current ? (
        <View style={[styles.current, { backgroundColor: theme.warningSoft }]}>
          <ThemedText type="caption" themeColor="warning">
            Currently found: {record.current}
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
}

function CopyField({ label, value, hint, onCopy }: { label: string; value: string; hint?: string; onCopy: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}. Double tap to copy`}
      onPress={onCopy}
      style={({ pressed }) => [styles.field, { backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement }]}>
      <View style={styles.flex}>
        <ThemedText type="caption" themeColor="textMuted">
          {label}
          {hint && hint !== value ? ` · ${hint}` : ''}
        </ThemedText>
        <ThemedText type="mono" selectable>
          {value}
        </ThemedText>
      </View>
      <Icon name="copy" size={16} color={theme.accent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  status: {
    gap: Spacing.three,
  },
  statusTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  statusIcon: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: {
    flex: 1,
    minWidth: 0,
  },
  retry: {
    gap: Spacing.two,
  },
  records: {
    gap: Spacing.three,
  },
  groupIntro: {
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
  },
  mxWarning: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Radius.md,
    marginTop: Spacing.one,
  },
  sectionLabel: {
    paddingHorizontal: Spacing.two,
  },
  record: {
    padding: Spacing.three,
    borderRadius: Radius.lg,
    borderWidth: 1,
    gap: Spacing.two,
  },
  recordTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  fold: {
    width: 28,
    height: 28,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Radius.md,
  },
  current: {
    padding: Spacing.two,
    borderRadius: Radius.sm,
  },
});
