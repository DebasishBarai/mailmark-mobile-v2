import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ProgressBar } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** One plan allowance in a Group: used against the limit, amber past 75% and red past 90%. */
export function UsageRow({ label, used, limit }: { label: string; used: number; limit: number | null }) {
  const theme = useTheme();
  const ratio = limit ? used / limit : 0;
  return (
    <View style={styles.usage}>
      <View style={styles.top}>
        <ThemedText type="body" style={styles.flex}>
          {label}
        </ThemedText>
        <ThemedText type="small" themeColor={ratio > 0.9 ? 'danger' : ratio > 0.75 ? 'warning' : 'textSecondary'}>
          {limit === null ? `${used.toLocaleString()} · unlimited` : `${used.toLocaleString()} of ${limit.toLocaleString()}`}
        </ThemedText>
      </View>
      {limit !== null ? <ProgressBar value={ratio} color={ratio > 0.9 ? theme.danger : ratio > 0.75 ? theme.warning : theme.accent} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  usage: {
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    gap: Spacing.two,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  flex: {
    flex: 1,
  },
});
