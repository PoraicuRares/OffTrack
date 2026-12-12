# Instagram screen signatures

Recorded with `adb shell uiautomator dump` on a Galaxy S721B, Instagram **458.0.0.58.163**.
`InstagramInterceptorService` uses only these resource ids; re-check them after a big Instagram update.

| Screen | Activity | Recognised by |
|---|---|---|
| Feed (bottom tabs) | `.activity.MainTabActivity` | `feed_tab` selected (`tab_icon` child has `selected`), or visible `main_feed_action_bar` when no tab is recognised |
| DM list | `.activity.MainTabActivity` | `direct_tab` selected, `direct_inbox_action_bar` |
| DM conversation | `com.instagram.modal.ModalActivity` | `row_thread_composer_edittext`, `direct_thread_header` |
| Reels tab (dedicated) | `.activity.MainTabActivity` | `clips_tab` selected + `clips_viewer_view_pager` |
| Under the Reels tab, no viewer (creator profile, a sheet hiding it) | `.activity.MainTabActivity` | `clips_tab` selected, pager not visible → `other_tab` |
| Reel opened from the feed | `.activity.MainTabActivity` | `clips_viewer_view_pager` + `clips_author_username`, **no bottom tab bar** |
| Reel shared in a DM | `com.instagram.modal.TransparentModalActivity` | same `clips_viewer_view_pager` + `clips_author_username`; the conversation ids are gone |

Notes:

- The pager id is the only signal shared by all three reel screens, so the Service classifies by it, not by the
  activity name. A DM reel is told apart by the previous screen (`DM_THREAD`) or by a selected `direct_tab`.
- Reels opened from a profile or from search show the same viewer and count like the feed ones.
- Notification → DM → top-left Back can show Home with `main_feed_action_bar` visible but no selected tab. The fallback
  recognises Feed immediately; verified on the Galaxy S721B with Instagram 458: warning and counting start without scrolling.

## Entry rules (`ReelsEntryClassifier`, pure Kotlin, `ReelsEntryClassifierTest`)

1. **Normal entry** (feed, Reels tab, or a reel opened from the feed): counting starts at once; after 10 s on Reels,
   30 s while it is only the feed (demo values)
   "Ai terminat?" comes up once: **Gata, ies** / **Mod calm · Alege timpul** / **Mai stau 10 min**.
2. **Coming from messages**: DM list, DM thread and a DM reel are not counted and show nothing. The first
   screen outside messages shows a 3 s warning and counting starts there, **feed, search and profile
   included**, until the user is back in messages or leaves Instagram (lock and "Gata, ies" end it too). The 10 s
   card follows. No new warning until the user has been in messages again.
   A DM reel is still free only for the first one: after a swipe to another it counts.
3. **Paza** (`GuardStore`, a timed block of at most 4 h picked in the app): the feed, search, profile, Reels tab and
   every reel viewer, DM reels included, are covered. The DM list and threads are free. No warning, no counting, and
   an unrecognised screen keeps whatever is on screen. The end time is in SharedPreferences (`guardUntilMs`), so it
   survives leaving Instagram, screen-off and service restarts; a finished one is recorded as a `calm` decision.

An unrecognised screen (share sheet, a dialog, loading, a search or hashtag page without a selected tab) keeps the
current state: "was in messages" survives it, and so does an open Reels visit. **After messages** it does so for 2 s
only: then, unless `direct_thread_header` or `direct_inbox_action_bar` is visible, it counts as the feed (warning
once, then counting). If Instagram comes up unrecognised within 15 s of a DM notification (channel `ig_direct*`,
posted, since taps are not reported), that is treated as coming from messages too.

### Checked on a Pixel 7 emulator, Instagram 458.0.0.58.163

- The same ids work as on the Galaxy: `direct_tab` selected on the inbox, `row_thread_composer_edittext` in a chat,
  `clips_viewer_view_pager` in a DM reel. A DM notification opens the chat.
- The chat window is black in `screencap`; go by the banner and logcat.
- **Keep each check cheap.** A tree walk per event (the old comment detector) put the service up to 11 s behind,
  so overlays were drawn late or never. Events are now merged into one check per burst (`CHECK_DELAY_MS`).

`adb logcat -s InstagramInterceptor` prints one line per change
(`previous -> new cameFromDm= guardOn= verdict=`) and when the warning and the guard blocker are shown and hidden.

## Debug banner: screen names and the id behind them

`InstagramInterceptorService` draws a small banner in the top-left corner with the detected screen: the name on the
first line, the Instagram resource id that proved it on the second. It is our own accessibility overlay, not a Toast:
Android blocks Toasts above a per-app quota ("above allowed toast quota"), which silently dropped screen changes.
The banner is replaced in place and never expires, so nothing is lost. `adb logcat -s InstagramInterceptor` prints
the full `com.instagram.android:id/...` (the banner shows only the last part).

| Banner name | Proven by |
|---|---|
| `feed` | `feed_tab` selected, or `main_feed_action_bar` after returning from a notification DM |
| `dm_list` | `direct_tab` selected |
| `search` | `search_tab` selected |
| `profile` | `profile_tab` selected |
| `reels_tab` | `clips_tab` selected + `clips_viewer_view_pager` visible |
| `other_tab` | `clips_tab` selected, no viewer |
| `reels_viewer` | `clips_viewer_view_pager` visible |
| `dm_reel_viewer` | same pager, after a DM list or thread / with `direct_tab` selected |
| `dm_thread` | `row_thread_composer_edittext` |
| `comments` | an editable node whose id says `comment` — verified: `layout_comment_thread_edittext_multiline` (458.0.0.58.163) |
| `other_app` | another app's window became active (its package; the banner hides 1.5 s later) |
| `unknown` | nothing matched: the banner shows the window class, e.g. the in-app browser's `ViewPager` |

`comments` is shown only by the banner: it does not change the counting rules, so a reel's comments sheet keeps the
Reels visit open while the viewer stays visible behind it. The feed's comment button is not editable, so it does not look like the sheet.
The banner is `FLAG_NOT_FOCUSABLE | FLAG_NOT_TOUCHABLE`: taps pass through and reels tracking ignores it as an overlay
(`Overlays.debugShowing` in `VisitWindowRules.isOverlay`), so it never splits a visit.

## Session lifecycle (one visit = one interval)

`InstagramInterceptorService` stores `{start, end}` per visit in `ReelsEventStore`. A visit must not be split
by anything that only draws on top of Instagram:

| Event | Effect on the visit |
|---|---|
| Volume panel, status bar, notification shade (`com.android.systemui`) | stays open |
| Our own card / guard blocker (`com.example.testaccessibilitycurrentscreen`) | stays open |
| Keyboard | stays open |
| Window change from a background app (One UI's launcher sends these while Instagram is in front) | ignored |
| Another app's window is active for > 1.5 s (`LEAVE_AFTER_MS`) | ends |
| Home / leaving Instagram | ends |
| Reels or feed → DM, search, profile, other Instagram tab | ends (after messages: only DM ends it, see Entry rules) |
| Service restarted with a visit still open | that visit is closed with zero length |
| Screen off / locked (`ACTION_SCREEN_OFF`) | ends |

Why the active window, not the event's package: on a Galaxy S721B the launcher
(`com.sec.android.app.launcher`) reports `TYPE_WINDOW_STATE_CHANGED` while Instagram is on screen, and the volume
panel opens a second window. Trusting `event.packageName` alone split one 15-minute scroll into 15 sessions of
30–60 s. `VisitWindowRules` holds the pure rule, `VisitWindowRulesTest` the tests.

Known limit: time spent with the notification shade open inside one visit is counted (the interval is a single
`{start, end}`), and a shade stay longer than the grace period is not otherwise split.

