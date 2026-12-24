import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';

export type HeaderButtonProps = {
  title: string;
  onPress: () => void;
  /** The screen's main action (Save), set heavier than Cancel. */
  strong?: boolean;
  disabled?: boolean;
  label?: string;
  /** Stands before the title, which Android sets right against it. */
  leading?: boolean;
};

/** A word in a navigation header: Cancel, Save, New. */
export function HeaderButton({ title, onPress, strong, disabled, label, leading }: HeaderButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? title}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => [styles.button, leading && styles.leading, pressed && styles.pressed]}>
      <ThemedText type={strong ? 'bodyStrong' : 'body'} themeColor={disabled ? 'textMuted' : 'accentInk'}>
        {title}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    justifyContent: 'center',
    // The native header insets its items; the web one sets them flush to the edge.
    paddingHorizontal: process.env.EXPO_OS === 'web' ? Spacing.four : Spacing.one,
  },
  leading: {
    paddingRight: process.env.EXPO_OS === 'ios' ? Spacing.one : Spacing.four,
  },
  pressed: {
    opacity: 0.6,
  },
});
