# UI and UX audit, December 2026

Every screen was read in code and rendered with mock data at 390pt in light and
dark, plus empty, loading, error and signed-out states. The flows that changed
were then run end to end in a browser, and later in the built apps on an iPhone
simulator (iOS 26.5) and an Android emulator (Android 14), with demo data. None
of it has been checked on a real phone; see "Check on a device" below.

## Fixed

### Could lose work, mail or privacy

| Problem | Now |
| --- | --- |
| iOS: with a draft open, the app lock was drawn behind it, so a locked app still showed the draft | The lock covers modals |
| iOS: toasts were drawn behind modals, so most errors in Compose, New campaign and the rule editor were never seen | Toasts sit above modals; errors stay 5 seconds and are read out by VoiceOver |
| An address typed in Cc or Bcc but not yet turned into a token was dropped on Send, silently | Typed addresses are included |
| Android: Back during a campaign send returned to an editable Review step while messages were still going out | Back is stopped, with an explanation; Cancel is hidden while sending |
| Android: Back on the first campaign step discarded the campaign without asking. Signature, sender group and rule edits were lost the same way on every platform | All ask first |
| A tap anywhere on a recipient deleted it | Only the × removes. A tap shows why the address was flagged, with Edit and Copy |
| "Clear" on an imported audience was final | Undo |

### Wrong or misleading

| Problem | Now |
| --- | --- |
| Review → Subject opened Follow-ups | Opens the message |
| Folders → Open appeared to do nothing, and could change the folder of a different mailbox | Opens that folder in Mail |
| Account → Contact support opened a docs page | Opens the support form |
| A campaign scheduled in two days was dated with a bare time, as if it were today | "Tomorrow" or the date |
| Domains said 1/5 records found where the domain itself said 2 of 7 | Same count in both |
| Starred and unstarred messages had the same icon on Android | Filled star |
| Signature previews showed raw Markdown | Plain words |
| Tapping an AWS account asked to disconnect it | Shows a menu first |

### Hard to read

| Problem | Now |
| --- | --- |
| 30 text and background pairs were under WCAG AA. The grey used for times, previews and hints was 2.4:1 | All resting text is 4.5:1 or better |
| Smallest text was 11pt | 12pt |
| Danger buttons lost their words while pressed (red on red) | Readable |
| Long setting names were cut off ("Confirm before sending to invali…") | They wrap |
| Badges sat at the top of their rows | Centred |

### Slower or harder to find than it should be

| Problem | Now |
| --- | --- |
| Send was greyed out with no reason, and appeared twice | One Send, in the header, that says what is missing. "Send later" is a labelled button |
| iOS modals had no visible way to close | Cancel or Done |
| Chart bars were 11pt wide tap targets | Slide anywhere on the chart; adjustable with VoiceOver |
| Release, Revoke, Remove and Stop were swipe-only | Tap for a menu; swipe still works |
| Search with no matches said to scroll a list that was empty | "Search older mail" button |
| DNS records already found took as much room as missing ones | Folded to one line |
| Campaign screen showed the same four figures twice | One funnel with counts and rates |
| New accounts saw six zero tiles and two blank charts in Insights | One message with a next step |
| Android menus with many options ran off the screen | They scroll |
| Mail settings were split across Appearance and Security | More → Reading & sending |
| The keyboard could cover the Support, Affiliate and mailing address forms | The form scrolls clear |
| Terms and Privacy on sign-in were not links | Links |

## Not done

- **Full swipe to act** (a long swipe trashes without tapping the button), as in
  most mail apps. It needs tuning by hand on a phone.
- **Search covers only loaded mail.** Real search needs a backend query.
- **Attachments are not kept in drafts.** The app says so when saving.
- **Reordering inbox rules is long-press only.** Drag handles would be clearer.
- **"Step 2 of 5" on a sequence counts the waits as steps.** "Email 1 of 3" would
  be clearer, but depends on what `currentStep` means on the server.
- **Largest accessibility text sizes** were not tested.

## Found in the built apps

| Problem | Now |
| --- | --- |
| iOS 26: Campaigns, Insights and More had no visible title. A header with a background colour hides its own large title | The titles show |
| The keyboard covered toasts. On Android, Send with nobody in To appeared to do nothing | Toasts rise above the keyboard |
| New campaign: the keyboard covered Add addresses | The button stays above it |
| The offline banner covered the page title and header buttons | It sits below the header and shrinks to an icon |
| Android: Cancel touched the title in Compose | Spaced |
| iOS: VoiceOver could not reach the To, Cc and Bcc inputs or their addresses | Reachable |

## Check on a device

1 to 4 passed in the simulator and emulator, and 5 on Android. 6 has not been
confirmed. All are worth trying on a real phone, along with signing in, which
demo data skips.

1. iOS: turn on app lock, open a draft, leave for 30 seconds, return.
2. iOS: in New campaign, paste text with no addresses. The error should show.
3. iOS: edit a signature and swipe the sheet down. It should ask.
4. Android: press Back while a campaign is sending.
5. Both: More → Help & support, focus Message. Send should stay above the keyboard.
6. iOS: in Compose, tap Send with nobody in To. A message should show above the
   keyboard. Then send an email.
