import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useAction } from 'convex/react';
import { useKeepAwake } from 'expo-keep-awake';
import { Stack, router, useNavigation, type Href } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { useActionSheet } from '@/components/feedback/action-sheet';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, Group, Icon, ListRow, ProgressBar } from '@/components/ui';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { schedulePresets } from '@/features/compose/schedule';
import { ADDRESS_WHY, BusinessAddressForm } from '@/features/domains/business-address';
import { useWorkspace } from '@/features/workspace/workspace';
import { useTheme } from '@/hooks/use-theme';
import { Alert } from '@/lib/alert';
import { api } from '@/lib/convex/api';
import { errorMessage } from '@/lib/convex/errors';
import { useLiveQuery } from '@/lib/convex/hooks';
import { fullDate, plural } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { exitModalStack } from '@/lib/navigation';
import { extractMergeFields } from '@/lib/merge-fields';

import { rememberCampaignMessage } from '../send-again';
import { useCampaignDraft } from './draft';
import { findUnfilledPlaceholders } from './placeholders';
import { newBatchId, sendCampaign, type SendProgress } from './send-campaign';
import { StepHeader } from './step-header';

type Phase = { kind: 'review' } | { kind: 'sending'; progress: SendProgress; scheduledAt?: number } | { kind: 'done'; progress: SendProgress; batchId: string; scheduledAt?: number; error?: string };

/** While sending, and after, the only ways out are the buttons on the screen: no back, no swipe, no Cancel. */
const NO_EXIT = { headerBackVisible: false, gestureEnabled: false, headerLeft: () => null, headerRight: () => null } as const;

export function ReviewScreen() {
  const theme = useTheme();
  const sheet = useActionSheet();
  const { draft, reset } = useCampaignDraft();
  const { mailboxes } = useWorkspace();
  const mailbox = mailboxes.data?.find((m) => m._id === draft.mailboxId);
  const sendEmail = useAction(api.ses.sendEmail);
  const scheduleEmail = useAction(api.ses.scheduleEmail);
  const createSequence = useAction(api.sequences.createAndEnrollWithFirstSent);
  const [phase, setPhase] = useState<Phase>({ kind: 'review' });
  const [picking, setPicking] = useState(false);
  const [customDate, setCustomDate] = useState(() => new Date(Date.now() + 24 * 60 * 60 * 1000));
  const [minimumDate] = useState(() => new Date(Date.now() + 5 * 60 * 1000));
  const cancelled = useRef(false);

  const fieldsUsed = extractMergeFields(draft.subject + draft.body);
  // A template's [phone number] must never reach a customer.
  const placeholders = [
    ...findUnfilledPlaceholders(draft.subject, draft.body),
    ...draft.followUps.flatMap((f) => findUnfilledPlaceholders(f.subject, f.body)),
  ].filter((p, i, all) => all.indexOf(p) === i);
  // The sending domain's mailing address goes in every email's footer, and US
  // law (CAN-SPAM) requires one, so a campaign waits until it is saved, as on
  // the website. A domain the app cannot read is not something the owner can
  // fix here, so it never blocks.
  const domain = useLiveQuery(api.domains.getById, mailbox ? { domainId: mailbox.domainId } : 'skip');
  const needsAddress = domain.status === 'loading' || (domain.status === 'success' && !!domain.data && !domain.data.postalAddress);
  const blocked = !mailbox || placeholders.length > 0 || needsAddress;

  const start = async (scheduledAt?: number) => {
    if (!mailbox || needsAddress) return;
    cancelled.current = false;
    const batchId = newBatchId();
    // Sent copies are personalised, so keep the message as written for the
    // campaign screen's "Send again" (on this device only).
    void rememberCampaignMessage(
      batchId,
      { subject: draft.subject, body: draft.body, contentType: draft.contentType, includeSignature: draft.includeSignature, recipients: draft.recipients },
      Date.now(),
    );
    setPhase({ kind: 'sending', progress: { done: 0, total: draft.recipients.length, failed: [] }, scheduledAt });
    try {
      const progress = await sendCampaign(draft, mailbox, { sendEmail, scheduleEmail, createSequence }, {
        batchId,
        scheduledAt,
        onProgress: (p) => setPhase({ kind: 'sending', progress: p, scheduledAt }),
        isCancelled: () => cancelled.current,
      });
      haptic(progress.failed.length ? 'warning' : 'success');
      setPhase({ kind: 'done', progress, batchId, scheduledAt });
      // Sent: nothing left to lose by closing, and nothing to send twice.
      if (progress.done > progress.failed.length) reset();
    } catch (err) {
      haptic('error');
      setPhase((p) => ({
        kind: 'done',
        progress: p.kind === 'sending' ? p.progress : { done: 0, total: draft.recipients.length, failed: [] },
        batchId,
        scheduledAt,
        error: errorMessage(err, 'The follow-up sequence could not be created.'),
      }));
    }
  };

  const confirmSend = () =>
    Alert.alert(
      `Send to ${plural(draft.recipients.length, 'recipient')}?`,
      `Messages go out from ${mailbox?.fullAddress} now. Keep Mailmark open until sending finishes.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Send now', onPress: () => start() },
      ],
    );

  const openSchedule = () =>
    sheet.show({
      title: 'Schedule campaign',
      options: [
        ...schedulePresets().map((p) => ({ label: p.label, icon: 'calendar' as const, onPress: () => start(p.at.getTime()) })),
        { label: 'Pick date & time…', icon: 'calendar', onPress: () => setPicking(true) },
      ],
    });

  if (phase.kind === 'sending') return <Sending phase={phase} onCancel={() => (cancelled.current = true)} />;
  if (phase.kind === 'done') return <Done phase={phase} onRetry={() => setPhase({ kind: 'review' })} />;

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ title: 'Review' }} />
      <KeyboardAwareScrollView bottomOffset={24} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
        <View style={styles.inner}>
          <StepHeader step={4} hint="Check everything before it goes out" />
          <Group title="Campaign">
            <ListRow title="From" value={mailbox?.fullAddress} icon="at" onPress={() => router.dismissAll()} />
            <ListRow title="Recipients" value={draft.recipients.length.toLocaleString()} icon="team" onPress={() => router.dismissAll()} />
            <ListRow title="Subject" subtitle={draft.subject} icon="mail" onPress={() => router.dismissTo('/campaign-new/content')} />
            <ListRow
              title="Personalisation"
              value={fieldsUsed.length ? plural(fieldsUsed.length, 'field') : 'None'}
              icon="merge"
            />
            <ListRow title="Follow-ups" value={draft.followUps.length ? String(draft.followUps.length) : 'None'} icon="sequence" onPress={() => router.back()} />
            {domain.data?.postalAddress ? <ListRow title="Mailing address" subtitle={domain.data.postalAddress} icon="domain" /> : null}
          </Group>

          {domain.data && !domain.data.postalAddress ? (
            <Card padded={false} style={{ backgroundColor: theme.warningSoft, borderColor: theme.warningSoft }}>
              <View style={styles.addressIntro}>
                <ThemedText type="smallStrong">Add your business mailing address to send</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {ADDRESS_WHY} A P.O. box is fine. You only do this once, and can change it on the {domain.data.domain} domain screen.
                </ThemedText>
              </View>
              <BusinessAddressForm domainId={domain.data._id} />
            </Card>
          ) : null}

          <Card style={styles.note}>
            <Icon name="shield" size={16} color={theme.textSecondary} />
            <ThemedText type="caption" themeColor="textSecondary" style={styles.flex}>
              Every address is checked against your suppressions, unsubscribes and verification before sending. Refused addresses are skipped and listed when sending finishes.
            </ThemedText>
          </Card>

          {placeholders.length > 0 ? (
            <Card style={{ backgroundColor: theme.warningSoft, borderColor: theme.warningSoft }}>
              <ThemedText type="smallStrong" themeColor="warning">
                Fill in these parts before sending
              </ThemedText>
              <ThemedText type="small" themeColor="warning">
                {placeholders.join(', ')}
              </ThemedText>
            </Card>
          ) : null}

          <Button title={`Send to ${plural(draft.recipients.length, 'recipient')}`} icon="send" size="lg" fullWidth onPress={confirmSend} disabled={blocked} />
          <Button title="Schedule for later" icon="calendar" variant="secondary" size="lg" fullWidth onPress={openSchedule} disabled={blocked} />

          {picking ? (
            <Card style={styles.picker}>
              <DateTimePicker
                value={customDate}
                mode="datetime"
                display={Platform.OS === 'ios' ? 'inline' : 'default'}
                minimumDate={minimumDate}
                accentColor={theme.accent}
                onValueChange={(_, date) => setCustomDate(date)}
              />
              <Button
                title={`Schedule for ${fullDate(customDate.getTime())}`}
                onPress={() => {
                  setPicking(false);
                  void start(customDate.getTime());
                }}
              />
            </Card>
          ) : null}
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
}

function Sending({ phase, onCancel }: { phase: Extract<Phase, { kind: 'sending' }>; onCancel: () => void }) {
  useKeepAwake();
  const { progress } = phase;
  // Android's back button would return to an editable Review step while messages
  // are still going out, one tap from sending them all again.
  usePreventRemove(true, () => {
    Alert.alert('Still sending', 'Wait for this to finish, or use Stop sending first.', [{ text: 'OK' }]);
  });
  return (
    <View style={[styles.root, styles.center]}>
      <Stack.Screen options={{ title: phase.scheduledAt ? 'Scheduling' : 'Sending', ...NO_EXIT }} />
      <ThemedText type="title">{phase.scheduledAt ? 'Scheduling…' : 'Sending…'}</ThemedText>
      <ThemedText type="body" themeColor="textSecondary">
        {progress.done.toLocaleString()} of {progress.total.toLocaleString()}
      </ThemedText>
      <View style={styles.progress}>
        <ProgressBar value={progress.total ? progress.done / progress.total : 0} height={8} />
      </View>
      {progress.failed.length ? (
        <ThemedText type="small" themeColor="warning">
          {plural(progress.failed.length, 'recipient')} skipped so far
        </ThemedText>
      ) : null}
      <ThemedText type="caption" themeColor="textMuted" style={styles.centerText}>
        Keep Mailmark open until this finishes. The screen will stay on.
      </ThemedText>
      <Button title="Stop sending" variant="danger" onPress={onCancel} />
    </View>
  );
}

function Done({ phase, onRetry }: { phase: Extract<Phase, { kind: 'done' }>; onRetry: () => void }) {
  const theme = useTheme();
  const navigation = useNavigation();
  const { progress } = phase;
  const ok = progress.done - progress.failed.length;
  const leaving = useRef(false);
  const exit = (then?: Href) => {
    leaving.current = true;
    exitModalStack(then);
  };
  // Back closes the flow rather than stepping into a campaign already sent.
  usePreventRemove(ok > 0, ({ data }) => {
    if (leaving.current) navigation.dispatch(data.action);
    else exit();
  });
  return (
    <ScrollView contentContainerStyle={[styles.scroll, styles.doneScroll]}>
      <Stack.Screen options={{ title: 'Done', ...NO_EXIT }} />
      <View style={[styles.inner, styles.doneInner]}>
        <View style={[styles.doneIcon, { backgroundColor: ok > 0 ? theme.successSoft : theme.dangerSoft }]}>
          <Icon name={ok > 0 ? 'checkCircle' : 'warning'} size={32} color={ok > 0 ? theme.success : theme.danger} />
        </View>
        <ThemedText type="title" style={styles.centerText}>
          {ok === 0 ? 'Nothing was sent' : phase.scheduledAt ? `${plural(ok, 'message')} scheduled` : `${plural(ok, 'message')} sent`}
        </ThemedText>
        {phase.scheduledAt && ok > 0 ? (
          <ThemedText type="body" themeColor="textSecondary" style={styles.centerText}>
            Going out {fullDate(phase.scheduledAt)}
          </ThemedText>
        ) : null}
        {phase.error ? (
          <ThemedText type="small" themeColor="danger" style={styles.centerText}>
            {phase.error}
          </ThemedText>
        ) : null}
        {progress.done < progress.total ? (
          <ThemedText type="small" themeColor="warning" style={styles.centerText}>
            Stopped before {plural(progress.total - progress.done, 'recipient')} were sent.
          </ThemedText>
        ) : null}
        {progress.failed.length > 0 ? (
          <Group title={`${progress.failed.length} not sent`}>
            {progress.failed.slice(0, 50).map((f) => (
              <ListRow key={f.email} title={f.email} subtitle={f.reason} subtitleLines={3} icon="block" iconColor={theme.danger} />
            ))}
          </Group>
        ) : null}
        {ok > 0 ? (
          <Button
            title="View campaign"
            icon="analytics"
            fullWidth
            onPress={() => exit(`/campaign/${encodeURIComponent(phase.batchId)}`)}
          />
        ) : (
          <Button title="Back to review" fullWidth onPress={onRetry} />
        )}
        <Button title={ok > 0 ? 'Done' : 'Close'} variant="secondary" fullWidth onPress={() => exit()} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scroll: {
    alignItems: 'center',
    paddingBottom: Spacing.eight,
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    padding: Spacing.four,
    gap: Spacing.four,
  },
  addressIntro: {
    gap: Spacing.one,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
  },
  note: {
    flexDirection: 'row',
    gap: Spacing.two,
    alignItems: 'flex-start',
  },
  flex: {
    flex: 1,
  },
  picker: {
    gap: Spacing.three,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.five,
  },
  centerText: {
    textAlign: 'center',
  },
  progress: {
    width: '80%',
    maxWidth: 360,
  },
  doneScroll: {
    paddingTop: Spacing.six,
  },
  doneInner: {
    alignItems: 'stretch',
  },
  doneIcon: {
    alignSelf: 'center',
    width: 64,
    height: 64,
    borderRadius: Radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
