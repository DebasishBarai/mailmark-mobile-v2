import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type FieldProps = TextInputProps & {
  label?: string;
  hint?: string;
  /** What is wrong with the value. Replaces the hint and marks the field. */
  error?: string;
  multiline?: boolean;
  /** A multiline field that starts two lines tall and grows with its text. */
  compact?: boolean;
};

export function Field({ label, hint, error, style, multiline, compact, onFocus, onBlur, ...rest }: FieldProps) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.field}>
      {label ? (
        <ThemedText type="label" themeColor="textSecondary">
          {label}
        </ThemedText>
      ) : null}
      <TextInput
        placeholderTextColor={theme.textMuted}
        multiline={multiline}
        accessibilityLabel={label ?? rest.placeholder}
        accessibilityHint={error ?? hint}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[
          styles.input,
          {
            backgroundColor: theme.inputBackground,
            borderColor: error ? theme.danger : focused ? theme.accent : theme.border,
            color: theme.text,
          },
          multiline && styles.multiline,
          multiline && compact && styles.compact,
          style,
        ]}
        {...rest}
      />
      {error ? (
        <ThemedText type="caption" themeColor="danger" accessibilityLiveRegion="polite">
          {error}
        </ThemedText>
      ) : hint ? (
        <ThemedText type="caption" themeColor="textMuted">
          {hint}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: Spacing.two,
    alignSelf: 'stretch',
  },
  input: {
    fontFamily: Fonts.sans,
    fontSize: 15,
    lineHeight: 20,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    minHeight: 44,
  },
  multiline: {
    minHeight: 120,
    textAlignVertical: 'top',
  },
  compact: {
    minHeight: 66,
  },
});
