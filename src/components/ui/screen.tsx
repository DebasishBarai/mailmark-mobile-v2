import type { ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View, type ScrollViewProps } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Room above the keyboard for the button under the last field. */
const FORM_CLEARANCE = 80;

export type ScreenProps = {
  children: ReactNode;
  scroll?: boolean;
  padded?: boolean;
  /** Vertical gap between direct children. */
  gap?: number;
  refreshing?: boolean;
  onRefresh?: () => void;
  contentContainerStyle?: ScrollViewProps['contentContainerStyle'];
  /** Has text fields: scrolls the focused one, and what follows it, clear of the keyboard. */
  form?: boolean;
} & Omit<ScrollViewProps, 'children' | 'contentContainerStyle' | 'refreshControl'>;

/**
 * The scrolling body of a pushed screen. Content is capped to a readable
 * width on tablets, the native header handles the top inset (automatic
 * content insets), and the bottom gets room for the tab bar.
 */
export function Screen({
  children,
  scroll = true,
  padded = true,
  gap = Spacing.five,
  refreshing,
  onRefresh,
  contentContainerStyle,
  form,
  ...rest
}: ScreenProps) {
  const theme = useTheme();

  const content = <View style={[styles.inner, padded && styles.padded, { gap }]}>{children}</View>;

  if (!scroll) {
    return <View style={[styles.root, { backgroundColor: theme.background }]}>{content}</View>;
  }

  const scrollProps: ScrollViewProps = {
    style: [styles.root, { backgroundColor: theme.background }],
    contentContainerStyle: [styles.scrollContent, contentContainerStyle],
    contentInsetAdjustmentBehavior: 'automatic',
    keyboardShouldPersistTaps: 'handled',
    keyboardDismissMode: 'interactive',
    refreshControl: onRefresh ? (
      <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={theme.accent} colors={[theme.accent]} />
    ) : undefined,
    ...rest,
  };

  if (form) {
    return (
      <KeyboardAwareScrollView bottomOffset={FORM_CLEARANCE} {...scrollProps}>
        {content}
      </KeyboardAwareScrollView>
    );
  }
  return <ScrollView {...scrollProps}>{content}</ScrollView>;
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingTop: Spacing.three,
    paddingBottom: Spacing.eight + Spacing.five,
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
  },
  padded: {
    paddingHorizontal: Spacing.four,
  },
});
