import * as Clipboard from 'expo-clipboard';
import { useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { useActionSheet } from '@/components/feedback/action-sheet';
import { ThemedText } from '@/components/themed-text';
import { Chip } from '@/components/ui';
import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { isValidEmail, splitAddresses } from '@/lib/email/address';
import { haptic } from '@/lib/haptics';

export type Verification = { isValid: boolean; result?: string; reason?: string };

export type RecipientFieldProps = {
  label: string;
  value: string[];
  onChange: (next: string[]) => void;
  /** Named groups added to this field (To only). */
  groups?: { id: string; name: string; count: number }[];
  onRemoveGroup?: (id: string) => void;
  suggestions?: { email: string; name: string }[];
  verification?: Record<string, Verification>;
  autoFocus?: boolean;
  trailing?: React.ReactNode;
  /** What is typed but not yet a token, so a send does not leave it out. */
  onPendingChange?: (text: string) => void;
  onFocus?: () => void;
};

function verdictText(v: Verification | undefined): string | undefined {
  if (!v) return undefined;
  if (!v.isValid) return `This address does not seem to accept mail${v.reason ? ` (${v.reason.replace(/_/g, ' ')})` : ''}.`;
  if (v.result === 'catch_all' || v.result === 'unknown') return 'Mailmark could not confirm that this address exists.';
  return 'Checked: this address accepts mail.';
}

/**
 * An address field that turns typed addresses into tokens on space, comma or
 * return, shows each token's verification verdict (MillionVerifier through
 * verification.verifyForCurrentUser, as the website's compose does), and
 * suggests people from the address book while typing. Tapping a token shows its
 * verdict and lets it be edited or copied; only its × removes it.
 */
export function RecipientField({
  label,
  value,
  onChange,
  groups = [],
  onRemoveGroup,
  suggestions = [],
  verification = {},
  autoFocus,
  trailing,
  onPendingChange,
  onFocus,
}: RecipientFieldProps) {
  const theme = useTheme();
  const sheet = useActionSheet();
  const [text, setRawText] = useState('');
  const [rejected, setRejected] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const input = useRef<TextInput>(null);

  const setText = (next: string) => {
    setRawText(next);
    onPendingChange?.(next);
  };

  const commit = (raw: string) => {
    const parts = splitAddresses(raw);
    const valid = parts.filter(isValidEmail);
    const invalid = parts.filter((p) => !isValidEmail(p));
    if (valid.length > 0) {
      const lower = new Set(value.map((v) => v.toLowerCase()));
      onChange([...value, ...valid.filter((v) => !lower.has(v.toLowerCase()))]);
      haptic('selection');
    }
    setText(invalid.join(' '));
    setRejected(invalid.length > 0 ? invalid.join(' ') : null);
  };

  const type = (next: string) => {
    setRejected(null);
    // A comma, semicolon or return ends an address. A space only does once what
    // precedes it is one, so a person's full name can be typed to find them.
    const done = /[,;\n]$/.test(next) || (/\s$/.test(next) && splitAddresses(next).every(isValidEmail));
    if (done && next.trim()) commit(next);
    else setText(next);
  };

  const showToken = (email: string) =>
    sheet.show({
      title: email,
      message: verdictText(verification[email.toLowerCase()]),
      options: [
        {
          label: 'Edit address',
          icon: 'pencil',
          onPress: () => {
            onChange(value.filter((v) => v !== email));
            setText(email);
            input.current?.focus();
          },
        },
        { label: 'Copy address', icon: 'copy', onPress: () => void Clipboard.setStringAsync(email) },
        { label: 'Remove', icon: 'close', destructive: true, onPress: () => onChange(value.filter((v) => v !== email)) },
      ],
    });

  const matches = useMemo(() => {
    const term = text.trim().toLowerCase();
    if (term.length < 1) return [];
    const taken = new Set(value.map((v) => v.toLowerCase()));
    return suggestions
      .filter((s) => !taken.has(s.email.toLowerCase()))
      .filter((s) => s.email.toLowerCase().includes(term) || s.name.toLowerCase().includes(term))
      .slice(0, 5);
  }, [text, suggestions, value]);

  const toneFor = (email: string) => {
    const v = verification[email.toLowerCase()];
    if (!v) return 'default' as const;
    if (!v.isValid) return 'danger' as const;
    if (v.result === 'catch_all' || v.result === 'unknown') return 'warning' as const;
    return 'default' as const;
  };

  return (
    <View>
      {/* A tap anywhere on the row starts typing. It is not itself an element to
          a screen reader: iOS would then hide the input and tokens inside it. */}
      <Pressable
        accessible={false}
        style={[styles.row, { borderBottomColor: theme.border }]}
        onPress={() => input.current?.focus()}>
        <ThemedText type="body" themeColor="textMuted" style={styles.label}>
          {label}
        </ThemedText>
        <View style={styles.tokens}>
          {groups.map((g) => (
            <Chip key={g.id} label={`${g.name} (${g.count})`} icon="team" selected onRemove={() => onRemoveGroup?.(g.id)} />
          ))}
          {value.map((email) => (
            <Chip
              key={email}
              label={email}
              tone={toneFor(email)}
              icon={toneFor(email) === 'danger' ? 'warning' : undefined}
              onPress={() => showToken(email)}
              onRemove={() => onChange(value.filter((v) => v !== email))}
            />
          ))}
          <TextInput
            ref={input}
            value={text}
            autoFocus={autoFocus}
            onChangeText={type}
            onSubmitEditing={() => commit(text)}
            onBlur={() => {
              setFocused(false);
              if (text.trim()) commit(text);
            }}
            onFocus={() => {
              setFocused(true);
              onFocus?.();
            }}
            onKeyPress={(e) => {
              if (e.nativeEvent.key === 'Backspace' && !text && value.length > 0) {
                onChange(value.slice(0, -1));
              }
            }}
            placeholder={value.length === 0 && groups.length === 0 ? 'name@example.com' : ''}
            placeholderTextColor={theme.textMuted}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
            submitBehavior="submit"
            accessibilityLabel={`${label} recipients`}
            style={[styles.input, !focused && value.length + groups.length > 0 && styles.inputAtRest, { color: theme.text }]}
          />
        </View>
        {trailing}
      </Pressable>
      {rejected ? (
        <ThemedText type="caption" themeColor="danger" accessibilityLiveRegion="polite" style={styles.rejected}>
          “{rejected}” is not an email address.
        </ThemedText>
      ) : null}
      {focused && matches.length > 0 ? (
        <View style={[styles.suggestions, { backgroundColor: theme.surfaceRaised, borderColor: theme.border }]}>
          {matches.map((m) => (
            <Pressable
              key={m.email}
              accessibilityRole="button"
              onPress={() => {
                commit(m.email);
                setText('');
              }}
              style={({ pressed }) => [styles.suggestion, pressed && { backgroundColor: theme.backgroundSelected }]}>
              <ThemedText type="smallStrong" numberOfLines={1}>
                {m.name || m.email}
              </ThemedText>
              {m.name ? (
                <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
                  {m.email}
                </ThemedText>
              ) : null}
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
    paddingVertical: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
    minHeight: 52,
  },
  label: {
    width: 44,
    paddingTop: 6,
  },
  tokens: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.one,
    minHeight: 36,
  },
  input: {
    flexGrow: 1,
    minWidth: 120,
    fontFamily: Fonts.sans,
    fontSize: 15,
    paddingVertical: 8,
  },
  // Not being typed in: sits beside the last token instead of on an empty line.
  inputAtRest: {
    minWidth: 24,
    width: 24,
  },
  rejected: {
    paddingTop: Spacing.one,
  },
  suggestions: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    marginTop: Spacing.one,
    overflow: 'hidden',
  },
  suggestion: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
});
