import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const STEPS = 4;

/** Where this screen sits in the New campaign flow: a four-part bar and what the step is for. */
export function StepHeader({ step, hint }: { step: 1 | 2 | 3 | 4; hint: string }) {
  const theme = useTheme();
  return (
    <View style={styles.header} accessible accessibilityLabel={`Step ${step} of ${STEPS}. ${hint}`}>
      <View style={styles.bar}>
        {Array.from({ length: STEPS }, (_, i) => (
          <View key={i} style={[styles.part, { backgroundColor: i < step ? theme.accent : theme.backgroundSelected }]} />
        ))}
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        Step {step} of {STEPS} · {hint}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: Spacing.two,
  },
  bar: {
    flexDirection: 'row',
    gap: Spacing.one,
  },
  part: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
});
