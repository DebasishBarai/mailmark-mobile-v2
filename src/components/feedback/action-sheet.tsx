import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ActionSheetIOS, Animated, Modal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Icon, type IconName } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { haptic } from '@/lib/haptics';

export type SheetOption = {
  label: string;
  icon?: IconName;
  destructive?: boolean;
  onPress: () => void;
};

export type SheetRequest = {
  title?: string;
  message?: string;
  options: SheetOption[];
};

type ActionSheetApi = { show: (request: SheetRequest) => void };

const ActionSheetContext = createContext<ActionSheetApi | null>(null);

/**
 * Long-press and "more" menus. iOS gets the system action sheet; Android and
 * web get a bottom sheet drawn here, since neither has an equivalent system
 * control that takes an arbitrary list of actions.
 */
export function ActionSheetProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<SheetRequest | null>(null);

  const show = useCallback((next: SheetRequest) => {
    haptic('medium');
    if (process.env.EXPO_OS === 'ios') {
      const labels = [...next.options.map((o) => o.label), 'Cancel'];
      const destructiveButtonIndex = next.options
        .map((o, i) => (o.destructive ? i : -1))
        .filter((i) => i >= 0);
      ActionSheetIOS.showActionSheetWithOptions(
        {
          title: next.title,
          message: next.message,
          options: labels,
          cancelButtonIndex: labels.length - 1,
          destructiveButtonIndex,
        },
        (index) => {
          if (index < next.options.length) next.options[index].onPress();
        },
      );
      return;
    }
    setRequest(next);
  }, []);

  const value = useMemo(() => ({ show }), [show]);

  return (
    <ActionSheetContext value={value}>
      {children}
      <BottomSheet request={request} onClose={() => setRequest(null)} />
    </ActionSheetContext>
  );
}

export function useActionSheet(): ActionSheetApi {
  const ctx = use(ActionSheetContext);
  if (!ctx) throw new Error('useActionSheet must be used inside ActionSheetProvider');
  return ctx;
}

function BottomSheet({ request, onClose }: { request: SheetRequest | null; onClose: () => void }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  // The backdrop fades with the modal and only the sheet moves, so the dimmed
  // area does not slide up with it.
  const [slide] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!request) return;
    slide.setValue(1);
    Animated.timing(slide, { toValue: 0, duration: 220, useNativeDriver: true }).start();
  }, [request, slide]);

  return (
    <Modal visible={!!request} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={[styles.backdrop, { backgroundColor: theme.overlay }]} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close menu" />
      <Animated.View
        accessibilityViewIsModal
        style={[
          styles.sheet,
          {
            backgroundColor: theme.surfaceRaised,
            paddingBottom: insets.bottom + Spacing.three,
            maxHeight: height * 0.8,
            transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [0, 240] }) }],
          },
        ]}>
        <View style={[styles.grabber, { backgroundColor: theme.borderStrong }]} />
        {request?.title ? (
          <ThemedText type="smallStrong" themeColor="textSecondary" style={styles.title} numberOfLines={2}>
            {request.title}
          </ThemedText>
        ) : null}
        {request?.message ? (
          <ThemedText type="caption" themeColor="textMuted" style={styles.title}>
            {request.message}
          </ThemedText>
        ) : null}
        {/* A long list (every mailbox, every folder) scrolls inside the sheet. */}
        <ScrollView bounces={false}>
          {request?.options.map((option) => (
            <Pressable
              key={option.label}
              accessibilityRole="button"
              onPress={() => {
                onClose();
                option.onPress();
              }}
              style={({ pressed }) => [styles.option, pressed && { backgroundColor: theme.backgroundSelected }]}>
              {option.icon ? (
                <Icon name={option.icon} size={20} color={option.destructive ? theme.danger : theme.text} />
              ) : null}
              <ThemedText type="body" themeColor={option.destructive ? 'danger' : 'text'} style={styles.optionLabel}>
                {option.label}
              </ThemedText>
            </Pressable>
          ))}
        </ScrollView>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  optionLabel: {
    flex: 1,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingTop: Spacing.two,
  },
  grabber: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    marginBottom: Spacing.two,
  },
  title: {
    paddingHorizontal: Spacing.five,
    paddingBottom: Spacing.two,
    textAlign: 'center',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.four,
    minHeight: 52,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.five,
  },
});
