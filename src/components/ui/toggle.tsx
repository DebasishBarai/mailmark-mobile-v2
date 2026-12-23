import { Switch } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { haptic } from '@/lib/haptics';

export type ToggleProps = {
  value: boolean;
  onChange: (value: boolean) => void;
  /** What it switches, for screen readers. */
  label: string;
  hint?: string;
  disabled?: boolean;
};

// react-native-web paints an "on" thumb teal unless told otherwise.
const WEB_THUMB = process.env.EXPO_OS === 'web' ? { activeThumbColor: '#ffffff' } : null;

/** The platform switch in the Mailmark palette. */
export function Toggle({ value, onChange, label, hint, disabled }: ToggleProps) {
  const theme = useTheme();
  return (
    <Switch
      value={value}
      disabled={disabled}
      onValueChange={(next) => {
        haptic('selection');
        onChange(next);
      }}
      trackColor={{ true: theme.accent, false: theme.borderStrong }}
      thumbColor="#ffffff"
      accessibilityLabel={label}
      accessibilityHint={hint}
      {...WEB_THUMB}
    />
  );
}
