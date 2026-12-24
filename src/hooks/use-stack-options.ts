import { useMemo } from 'react';
import { Platform } from 'react-native';

import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * A tab's first screen: a large title that shrinks as the page scrolls (iOS).
 *
 * From iOS 26 a header with a background colour hides its own large title, so
 * these headers are clear there and show the page behind them, which is the same
 * colour. Whatever scrolls on such a screen has to be inset by the header
 * (contentInsetAdjustmentBehavior), or it shows through.
 */
export const largeTitle = {
  headerLargeTitleEnabled: true,
  // Cuts scrolled content off under the header, instead of blurring it behind the title.
  scrollEdgeEffects: { top: 'hard' as const },
  ...(Platform.OS === 'ios' && parseInt(Platform.Version, 10) >= 26 ? { headerStyle: { backgroundColor: 'transparent' } } : null),
};

/** Native stack headers, painted with the Mailmark palette and type. */
export function useStackOptions() {
  const theme = useTheme();

  return useMemo(
    () => ({
      headerTintColor: theme.accent,
      headerStyle: { backgroundColor: theme.background },
      headerTitleStyle: { fontFamily: Fonts.sansBold, color: theme.text },
      headerLargeTitleStyle: { fontFamily: Fonts.sansExtraBold, color: theme.text },
      headerLargeTitleShadowVisible: false,
      headerShadowVisible: false,
      headerBackButtonDisplayMode: 'minimal' as const,
      contentStyle: { backgroundColor: theme.background },
    }),
    [theme],
  );
}
