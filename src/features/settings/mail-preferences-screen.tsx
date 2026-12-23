import { Group, ListRow, Screen } from '@/components/ui';

import { usePreferences } from './preferences';

/** How mail is opened and sent from this device. */
export function MailPreferencesScreen() {
  const { prefs, update } = usePreferences();
  return (
    <Screen>
      <Group title="Reading" footer="You can still load the images in one message from the message itself.">
        <ListRow
          title="Block remote images"
          subtitle="Stops senders seeing when you open their mail"
          icon="photo"
          toggle={{ value: prefs.blockRemoteImages, onChange: (v) => update('blockRemoteImages', v) }}
        />
      </Group>
      <Group title="Sending" footer="These settings apply to this device only.">
        <ListRow
          title="Confirm before sending to invalid addresses"
          subtitle="Asks first when an address does not seem to accept mail"
          icon="shield"
          toggle={{ value: prefs.confirmSend, onChange: (v) => update('confirmSend', v) }}
        />
      </Group>
    </Screen>
  );
}
