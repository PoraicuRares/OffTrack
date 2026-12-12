# Instagram screen signatures

Recorded with `adb shell uiautomator dump` on a Galaxy S721B, Instagram **458.0.0.58.163**.
`InstagramInterceptorService` uses only these resource ids; re-check them after a big Instagram update.

| Screen | Activity | Recognised by |
|---|---|---|
| Feed (bottom tabs) | `.activity.MainTabActivity` | `feed_tab` selected (`tab_icon` child has `selected`) |
| DM list | `.activity.MainTabActivity` | `direct_tab` selected, `direct_inbox_action_bar` |
| DM conversation | `com.instagram.modal.ModalActivity` | `row_thread_composer_edittext`, `direct_thread_header` |
| Reels tab (dedicated) | `.activity.MainTabActivity` | `clips_tab` selected + `clips_viewer_view_pager` |
| Reel opened from the feed | `.activity.MainTabActivity` | `clips_viewer_view_pager` + `clips_author_username`, **no bottom tab bar** |
| Reel shared in a DM | `com.instagram.modal.TransparentModalActivity` | same `clips_viewer_view_pager` + `clips_author_username`; the conversation ids are gone |

Notes:

- The pager id is the only signal shared by all three reel screens, so the Service classifies by it, not by the
  activity name. A DM reel is told apart by the previous screen (`DM_THREAD`) or by a selected `direct_tab`.
- A reel opened from the feed counts at once. A reel opened from a DM is allowed until the second one: the author
  in `clips_author_username` tells them apart.
- Reels opened from a profile or from search show the same viewer and count like the feed ones.

## Session lifecycle (one visit = one interval)

`InstagramInterceptorService` stores `{start, end}` per visit in `ReelsEventStore`. A visit must not be split
by anything that only draws on top of Instagram:

| Event | Effect on the visit |
|---|---|
| Volume panel, status bar, notification shade (`com.android.systemui`) | stays open |
| Our own card / calm blocker (`com.example.testaccessibilitycurrentscreen`) | stays open |
| Keyboard | stays open |
| Window change from a background app (One UI's launcher sends these while Instagram is in front) | ignored |
| Another app's window is active for > 1.5 s (`LEAVE_AFTER_MS`) | ends |
| Home / leaving Instagram | ends |
| Reels → feed, DM, profile, other Instagram tab | ends |
| Screen off / locked (`ACTION_SCREEN_OFF`) | ends |

Why the active window, not the event's package: on a Galaxy S721B the launcher
(`com.sec.android.app.launcher`) reports `TYPE_WINDOW_STATE_CHANGED` while Instagram is on screen, and the volume
panel opens a second window. Trusting `event.packageName` alone split one 15-minute scroll into 15 sessions of
30–60 s. `VisitWindowRules` holds the pure rule, `VisitWindowRulesTest` the tests.

Known limit: time spent with the notification shade open inside one visit is counted (the interval is a single
`{start, end}`), and a shade stay longer than the grace period is not otherwise split.

