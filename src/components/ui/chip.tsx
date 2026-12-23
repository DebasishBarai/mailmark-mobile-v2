import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, type IconName } from './icon';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ChipProps = {
  label: string;
  icon?: IconName;
  selected?: boolean;
  tone?: 'default' | 'danger' | 'warning' | 'success';
  onPress?: () => void;
  onRemove?: () => void;
};

/**
 * A token: a recipient in a To field, a filter, a merge field. Only the ×
 * removes it, so a stray tap on the words never drops a recipient.
 */
export function Chip({ label, icon, selected, tone = 'default', onPress, onRemove }: ChipProps) {
  const theme = useTheme();
  const palette = {
    default: { bg: selected ? theme.accentSoft : theme.backgroundElement, fg: selected ? theme.accentInk : theme.text },
    danger: { bg: theme.dangerSoft, fg: theme.danger },
    warning: { bg: theme.warningSoft, fg: theme.warning },
    success: { bg: theme.successSoft, fg: theme.success },
  }[tone];

  const words = (
    <>
      {icon ? <Icon name={icon} size={13} color={palette.fg} /> : null}
      <ThemedText type="smallStrong" color={palette.fg} numberOfLines={1} style={styles.label}>
        {label}
      </ThemedText>
    </>
  );

  return (
    <View style={[styles.chip, { backgroundColor: palette.bg, borderColor: selected ? theme.accent : 'transparent' }]}>
      {onPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected }}
          accessibilityLabel={label}
          hitSlop={{ top: 6, bottom: 6, left: 4 }}
          onPress={onPress}
          style={({ pressed }) => [styles.words, !onRemove && styles.wordsAlone, pressed && styles.pressed]}>
          {words}
        </Pressable>
      ) : (
        <View style={[styles.words, !onRemove && styles.wordsAlone]}>{words}</View>
      )}
      {onRemove ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Remove ${label}`}
          hitSlop={{ top: 6, bottom: 6, right: 6 }}
          onPress={onRemove}
          style={({ pressed }) => [styles.remove, pressed && styles.pressed]}>
          <Icon name="close" size={13} color={palette.fg} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.pill,
    borderWidth: 1,
    maxWidth: 280,
  },
  words: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: Spacing.one,
    minHeight: 32,
    paddingLeft: Spacing.three,
  },
  wordsAlone: {
    paddingRight: Spacing.three,
  },
  remove: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    flexShrink: 1,
  },
  pressed: {
    opacity: 0.6,
  },
});
