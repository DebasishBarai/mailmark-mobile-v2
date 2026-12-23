import { useNavigation } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { useCallback, useRef } from 'react';

import { Alert } from '@/lib/alert';

/**
 * Asks before a form with unsaved edits closes, however it is closed: Cancel,
 * the back button or gesture, or swiping an iOS modal down. Call the returned
 * function right before leaving on purpose, after a save or a delete.
 */
export function useDiscardGuard(dirty: boolean, message = 'Your changes will be lost.') {
  const navigation = useNavigation();
  const leaving = useRef(false);

  usePreventRemove(dirty, ({ data }) => {
    const leave = () => navigation.dispatch(data.action);
    if (leaving.current) return leave();
    Alert.alert('Discard changes?', message, [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: leave },
    ]);
  });

  return useCallback(() => {
    leaving.current = true;
  }, []);
}
