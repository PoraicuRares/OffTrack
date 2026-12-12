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
