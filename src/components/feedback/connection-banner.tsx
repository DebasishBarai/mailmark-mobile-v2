import { useConvexConnectionState } from 'convex/react';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Overlay } from './overlay';

/** How long the socket must be down before saying so, to ride out blips. */
const GRACE_MS = 2500;
/** How long the sentence stays before only its icon is left. */
const EXPLAIN_MS = 6000;
/** Below the header, a modal's included, so its title and buttons stay in view. */
const BELOW_HEADER = process.env.EXPO_OS === 'ios' ? 68 : 72;

/**
 * Shown while the connection to Mailmark is down. Everything on screen stays
 * readable; changes made meanwhile are queued by the Convex client and sent
 * when the connection returns.
 */
export function ConnectionBanner() {
  const state = useConvexConnectionState();
  const down = state.hasEverConnected && !state.isWebSocketConnected;
  const [graceOver, setGraceOver] = useState(false);

  useEffect(() => {
    if (!down) return;
    const timer = setTimeout(() => setGraceOver(true), GRACE_MS);
    return () => {
      clearTimeout(timer);
      setGraceOver(false);
    };
  }, [down]);

  if (!down || !graceOver) return null;

  return (
    <Overlay>
      <Banner />
    </Overlay>
  );
}

function Banner() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [brief, setBrief] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setBrief(true), EXPLAIN_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View pointerEvents="none" style={[styles.host, { top: insets.top + BELOW_HEADER }]}>
      <View
        accessible
        accessibilityLiveRegion="polite"
        accessibilityLabel="Offline. Changes will sync when you reconnect."
        style={[styles.banner, brief && styles.brief, { backgroundColor: theme.text }]}>
        <Icon name="wifiOff" size={14} color={theme.background} />
        {brief ? null : (
          <ThemedText type="smallStrong" color={theme.background}>
            Offline · changes will sync when you reconnect
          </ThemedText>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: Spacing.four,
    right: Spacing.four,
    // To the right: page titles and names start on the left.
    alignItems: 'flex-end',
    zIndex: 900,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    borderRadius: Radius.pill,
  },
  brief: {
    paddingHorizontal: Spacing.two,
  },
});
