import type { ReactNode } from 'react';
import { FullWindowOverlay } from 'react-native-screens';

/**
 * Draws its children above everything, open modals included.
 *
 * iOS presents a modal route in its own view controller, over the app's root
 * view, so a plain absolutely positioned view (a toast, the app lock) ends up
 * behind it. Android and web keep modals in the same view tree, where a later
 * sibling is already on top.
 */
export function Overlay({ children, modal = false }: { children: ReactNode; modal?: boolean }) {
  if (process.env.EXPO_OS !== 'ios') return <>{children}</>;
  return <FullWindowOverlay unstable_accessibilityContainerViewIsModal={modal}>{children}</FullWindowOverlay>;
}
