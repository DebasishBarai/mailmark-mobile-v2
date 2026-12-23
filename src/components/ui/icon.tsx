import { SymbolView } from 'expo-symbols';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';
import Svg, { Path } from 'react-native-svg';

type SymbolName = ComponentProps<typeof SymbolView>['name'];

/**
 * Named icons used across the app, mapped to an SF Symbol on iOS and a Material
 * Symbol on Android and web. Keeping the map in one place stops the two symbol
 * vocabularies from leaking into screen code.
 */
export const Icons = {
  inbox: { ios: 'tray.full', android: 'inbox', web: 'inbox' },
  mail: { ios: 'envelope', android: 'mail', web: 'mail' },
  send: { ios: 'paperplane.fill', android: 'send', web: 'send' },
  outbox: { ios: 'tray.and.arrow.up', android: 'outbox', web: 'outbox' },
  drafts: { ios: 'doc.text', android: 'drafts', web: 'drafts' },
  trash: { ios: 'trash', android: 'delete', web: 'delete' },
  archive: { ios: 'archivebox', android: 'archive', web: 'archive' },
  folder: { ios: 'folder', android: 'folder', web: 'folder' },
  reply: { ios: 'arrowshape.turn.up.left', android: 'reply', web: 'reply' },
  campaign: { ios: 'megaphone', android: 'campaign', web: 'campaign' },
  domain: { ios: 'globe', android: 'domain', web: 'domain' },
  dns: { ios: 'server.rack', android: 'dns', web: 'dns' },
  settings: { ios: 'gearshape', android: 'settings', web: 'settings' },
  person: { ios: 'person.crop.circle', android: 'person', web: 'person' },
  team: { ios: 'person.2', android: 'group', web: 'group' },
  search: { ios: 'magnifyingglass', android: 'search', web: 'search' },
  compose: { ios: 'square.and.pencil', android: 'edit_square', web: 'edit_square' },
  add: { ios: 'plus', android: 'add', web: 'add' },
  minus: { ios: 'minus', android: 'remove', web: 'remove' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  check: { ios: 'checkmark', android: 'done', web: 'done' },
  checkCircle: { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' },
  pending: { ios: 'clock', android: 'schedule', web: 'schedule' },
  warning: { ios: 'exclamationmark.triangle.fill', android: 'warning', web: 'warning' },
  chevronRight: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  chevronDown: { ios: 'chevron.down', android: 'expand_more', web: 'expand_more' },
  chevronUp: { ios: 'chevron.up', android: 'expand_less', web: 'expand_less' },
  arrowRight: { ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' },
  back: { ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' },
  analytics: { ios: 'chart.bar.fill', android: 'analytics', web: 'analytics' },
  chart: { ios: 'chart.line.uptrend.xyaxis', android: 'trending_up', web: 'trending_up' },
  code: { ios: 'chevron.left.forwardslash.chevron.right', android: 'code', web: 'code' },
  api: { ios: 'curlybraces', android: 'api', web: 'api' },
  shield: { ios: 'checkmark.shield', android: 'shield', web: 'shield' },
  key: { ios: 'key', android: 'key', web: 'key' },
  bolt: { ios: 'bolt.fill', android: 'bolt', web: 'bolt' },
  flame: { ios: 'flame.fill', android: 'local_fire_department', web: 'local_fire_department' },
  rocket: { ios: 'paperplane.circle.fill', android: 'rocket_launch', web: 'rocket_launch' },
  palette: { ios: 'paintpalette', android: 'palette', web: 'palette' },
  unsubscribe: { ios: 'hand.raised', android: 'unsubscribe', web: 'unsubscribe' },
  placement: { ios: 'target', android: 'ads_click', web: 'ads_click' },
  card: { ios: 'creditcard', android: 'credit_card', web: 'credit_card' },
  logout: { ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' },
  external: { ios: 'arrow.up.right.square', android: 'open_in_new', web: 'open_in_new' },
  attach: { ios: 'paperclip', android: 'attach_file', web: 'attach_file' },
  star: { ios: 'star.fill', android: 'star', web: 'star' },
  play: { ios: 'play.circle.fill', android: 'play_circle', web: 'play_circle' },
  docs: { ios: 'book', android: 'description', web: 'description' },
  copy: { ios: 'doc.on.doc', android: 'content_copy', web: 'content_copy' },
  refresh: { ios: 'arrow.clockwise', android: 'sync', web: 'sync' },
  bell: { ios: 'bell', android: 'notifications', web: 'notifications' },
  moon: { ios: 'moon.stars', android: 'dark_mode', web: 'dark_mode' },
  starOutline: { ios: 'star', android: 'star_outline', web: 'star_outline' },
  replyAll: { ios: 'arrowshape.turn.up.left.2', android: 'reply_all', web: 'reply_all' },
  forward: { ios: 'arrowshape.turn.up.right', android: 'forward', web: 'forward' },
  markUnread: { ios: 'envelope.badge', android: 'mark_email_unread', web: 'mark_email_unread' },
  markRead: { ios: 'envelope.open', android: 'mark_email_read', web: 'mark_email_read' },
  important: { ios: 'exclamationmark.circle', android: 'priority_high', web: 'priority_high' },
  more: { ios: 'ellipsis.circle', android: 'more_horiz', web: 'more_horiz' },
  filter: { ios: 'line.3.horizontal.decrease.circle', android: 'filter_list', web: 'filter_list' },
  share: { ios: 'square.and.arrow.up', android: 'share', web: 'share' },
  download: { ios: 'arrow.down.circle', android: 'download', web: 'download' },
  photo: { ios: 'photo.on.rectangle', android: 'photo_library', web: 'photo_library' },
  camera: { ios: 'camera', android: 'photo_camera', web: 'photo_camera' },
  file: { ios: 'doc', android: 'description', web: 'description' },
  table: { ios: 'tablecells', android: 'table_chart', web: 'table_chart' },
  link: { ios: 'link', android: 'link', web: 'link' },
  calendar: { ios: 'calendar.badge.clock', android: 'schedule_send', web: 'schedule_send' },
  pause: { ios: 'pause.circle', android: 'pause_circle', web: 'pause_circle' },
  resume: { ios: 'play.circle', android: 'play_circle', web: 'play_circle' },
  stop: { ios: 'stop.circle', android: 'stop_circle', web: 'stop_circle' },
  eye: { ios: 'eye', android: 'visibility', web: 'visibility' },
  cursor: { ios: 'cursorarrow.click', android: 'ads_click', web: 'ads_click' },
  bounce: { ios: 'arrow.uturn.backward.circle', android: 'undo', web: 'undo' },
  error: { ios: 'xmark.octagon', android: 'error', web: 'error' },
  info: { ios: 'info.circle', android: 'info', web: 'info' },
  lock: { ios: 'lock', android: 'lock', web: 'lock' },
  faceId: { ios: 'faceid', android: 'fingerprint', web: 'fingerprint' },
  wifiOff: { ios: 'wifi.slash', android: 'wifi_off', web: 'wifi_off' },
  heart: { ios: 'heart.text.square', android: 'monitor_heart', web: 'monitor_heart' },
  gift: { ios: 'gift', android: 'redeem', web: 'redeem' },
  help: { ios: 'questionmark.circle', android: 'help', web: 'help' },
  cloud: { ios: 'cloud', android: 'cloud', web: 'cloud' },
  block: { ios: 'nosign', android: 'block', web: 'block' },
  sequence: { ios: 'arrow.triangle.branch', android: 'account_tree', web: 'account_tree' },
  merge: { ios: 'curlybraces.square', android: 'data_object', web: 'data_object' },
  pencil: { ios: 'pencil', android: 'edit', web: 'edit' },
  signature: { ios: 'signature', android: 'draw', web: 'draw' },
  swap: { ios: 'arrow.left.arrow.right', android: 'swap_horiz', web: 'swap_horiz' },
  terminal: { ios: 'terminal', android: 'terminal', web: 'terminal' },
  user: { ios: 'person.crop.circle.fill', android: 'account_circle', web: 'account_circle' },
  at: { ios: 'at', android: 'alternate_email', web: 'alternate_email' },
  bold: { ios: 'bold', android: 'format_bold', web: 'format_bold' },
  italic: { ios: 'italic', android: 'format_italic', web: 'format_italic' },
  underline: { ios: 'underline', android: 'format_underlined', web: 'format_underlined' },
  strikethrough: { ios: 'strikethrough', android: 'format_strikethrough', web: 'format_strikethrough' },
  listBullet: { ios: 'list.bullet', android: 'format_list_bulleted', web: 'format_list_bulleted' },
  listNumber: { ios: 'list.number', android: 'format_list_numbered', web: 'format_list_numbered' },
  font: { ios: 'textformat', android: 'font_download', web: 'font_download' },
  textSize: { ios: 'textformat.size', android: 'format_size', web: 'format_size' },
  clearFormat: { ios: 'eraser', android: 'format_clear', web: 'format_clear' },
} satisfies Record<string, SymbolName>;

export type IconName = keyof typeof Icons;

export type IconProps = {
  name: IconName;
  size?: number;
  color?: ColorValue;
};

/**
 * Material Symbols ships as an outlined font, so its "star" and "star_outline"
 * look the same and a starred message would not look starred. SF Symbols has a
 * filled star; elsewhere it is drawn here.
 */
const FILLED: Partial<Record<IconName, string>> = {
  star: 'M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z',
};

export function Icon({ name, size = 20, color }: IconProps) {
  const filled = process.env.EXPO_OS === 'ios' ? undefined : FILLED[name];
  if (filled) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path d={filled} fill={color} />
      </Svg>
    );
  }
  return <SymbolView name={Icons[name]} size={size} tintColor={color} resizeMode="scaleAspectFit" />;
}
