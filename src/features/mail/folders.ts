import type { IconName } from '@/components/ui';
import { api } from '@/lib/convex/api';
import { useLiveQuery } from '@/lib/convex/hooks';
import type { Id, MailFolderInfo } from '@/lib/convex/types';

/**
 * A folder key: one of the built-in folders below, or a custom folder the user
 * made, keyed "custom-<id>" (convex/inboxRules.ts in the website repo).
 */
// Old: export type MailFolder = 'inbox' | 'sent' | 'outbox' | 'drafts' | 'trash';
export type MailFolder = string;

export type BuiltInFolder = 'inbox' | 'sent' | 'outbox' | 'drafts' | 'trash' | 'archive' | 'blocked';

/**
 * The folders the backend keeps for every mailbox. Archive and Blocked are
 * filled by inbox rules ("skip inbox" and "block sender") and the website
 * lists them too, so mail filed there stays reachable from both apps. Swipe to
 * Trash (with undo) is still what the list offers where a mail app would
 * offer Archive.
 */
export const FOLDERS: { key: BuiltInFolder; label: string; icon: IconName; description: string }[] = [
  { key: 'inbox', label: 'Inbox', icon: 'inbox', description: 'Mail received by this mailbox' },
  { key: 'sent', label: 'Sent', icon: 'send', description: 'Delivered, opened and bounced sends' },
  { key: 'outbox', label: 'Outbox', icon: 'outbox', description: 'Scheduled mail waiting to go out' },
  { key: 'drafts', label: 'Drafts', icon: 'drafts', description: 'Saved drafts' },
  { key: 'trash', label: 'Trash', icon: 'trash', description: 'Mail moved to trash' },
  { key: 'archive', label: 'Archive', icon: 'archive', description: 'Mail your rules kept out of the inbox' },
  { key: 'blocked', label: 'Blocked', icon: 'block', description: 'Mail from senders you blocked' },
];

export const CUSTOM_FOLDER_PREFIX = 'custom-';

export function isCustomFolder(key: string): boolean {
  return key.startsWith(CUSTOM_FOLDER_PREFIX) && key.length > CUSTOM_FOLDER_PREFIX.length;
}

/** Whether a deep link may open this folder. */
export function isKnownFolder(key: string): boolean {
  return FOLDERS.some((f) => f.key === key) || isCustomFolder(key);
}

// Old: export function folderLabel(folder: string): string {
//   return FOLDERS.find((f) => f.key === folder)?.label ?? folder;
// }
/** A folder's name. Pass the custom folders to name those too. */
export function folderLabel(folder: string, custom?: MailFolderInfo[]): string {
  return (
    FOLDERS.find((f) => f.key === folder)?.label ??
    custom?.find((f) => f.key === folder)?.name ??
    (isCustomFolder(folder) ? 'Folder' : folder)
  );
}

/** What the empty state and the title show for a folder, built in or custom. */
export function folderMeta(folder: string, custom?: MailFolderInfo[]): { label: string; icon: IconName; description: string } {
  const builtIn = FOLDERS.find((f) => f.key === folder);
  if (builtIn) return builtIn;
  return { label: folderLabel(folder, custom), icon: 'folder', description: 'Mail your rules, or you, filed here' };
}

/** The mailbox's custom folders, live. Empty while loading or without a mailbox. */
export function useCustomFolders(mailboxId: Id<'mailboxes'> | undefined): MailFolderInfo[] {
  const folders = useLiveQuery(api.inboxRules.listFolders, mailboxId ? { mailboxId } : 'skip');
  return (folders.data ?? []).filter((f) => f.type === 'custom');
}
