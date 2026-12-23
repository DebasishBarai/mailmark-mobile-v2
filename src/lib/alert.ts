import { Alert as NativeAlert, type AlertButton } from 'react-native';

/**
 * React Native's `Alert`, which does nothing on web. There a question becomes
 * the browser's own confirm dialog, so Sign out, Delete and Send still work in
 * the web build.
 */
function webAlert(title: string, message?: string, buttons: AlertButton[] = []) {
  const text = [title, message].filter(Boolean).join('\n\n');
  const confirm = buttons.find((b) => b.style !== 'cancel');
  const cancel = buttons.find((b) => b.style === 'cancel');
  if (!confirm || !cancel) {
    window.alert(text);
    confirm?.onPress?.();
    return;
  }
  if (window.confirm(text)) confirm.onPress?.();
  else cancel.onPress?.();
}

export const Alert: Pick<typeof NativeAlert, 'alert' | 'prompt'> =
  process.env.EXPO_OS === 'web' ? { alert: webAlert, prompt: () => {} } : NativeAlert;
