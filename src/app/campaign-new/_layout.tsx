import { Stack, useLocalSearchParams } from 'expo-router';

import { HeaderButton } from '@/components/ui';
import { CampaignDraftProvider, useCampaignDraft } from '@/features/campaigns/new/draft';
import { useDiscardGuard } from '@/hooks/use-discard-guard';
import { useStackOptions } from '@/hooks/use-stack-options';
import { Alert } from '@/lib/alert';
import { exitModalStack } from '@/lib/navigation';

const LOSS = 'Your recipients and message will be lost.';

/** New campaign: a four-step flow in its own modal stack, sharing one draft. */
export default function NewCampaignLayout() {
  const { mailboxId, handoff } = useLocalSearchParams<{ mailboxId?: string; handoff?: string }>();
  return (
    <CampaignDraftProvider mailboxId={mailboxId} handoff={handoff}>
      <Flow />
    </CampaignDraftProvider>
  );
}

function Flow() {
  const options = useStackOptions();
  const { draft } = useCampaignDraft();
  const dirty = draft.recipients.length > 0 || !!draft.subject.trim() || !!draft.body.trim();
  // Android's back button on the first step closes the whole flow.
  const leaving = useDiscardGuard(dirty, LOSS);

  const exit = () => {
    leaving();
    exitModalStack();
  };
  const cancel = () => {
    if (!dirty) return exit();
    Alert.alert('Discard this campaign?', LOSS, [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: exit },
    ]);
  };

  return (
    <Stack screenOptions={{ ...options, headerRight: () => <HeaderButton title="Cancel" onPress={cancel} /> }}>
      <Stack.Screen name="index" options={{ title: 'Audience' }} />
      <Stack.Screen name="content" options={{ title: 'Message' }} />
      <Stack.Screen name="follow-ups" options={{ title: 'Follow-ups' }} />
      <Stack.Screen name="review" options={{ title: 'Review' }} />
    </Stack>
  );
}
