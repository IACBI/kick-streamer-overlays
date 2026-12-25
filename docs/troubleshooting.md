# Troubleshooting

Messages appear in the language set by `language`. Setting names are the ones in the shipped `AYARLAR.js`; a file with the older Turkish names (`kanal`, `duyuruMetinleri`, …) works the same way, see [settings](settings.md).

- **`⚙ Set channel in AYARLAR.js`** is shown: enter your channel name in the studio and copy the link again (or set `channel` in `AYARLAR.js` and refresh the source).
- **Kick app credentials rejected**: check `kickClientId` and `kickClientSecret` in `AYARLAR.local.js`. The studio's connection test shows the same error.
- **Kick unreachable** or **Kick error, showing last value**: the last value stays on screen and the overlay tries again, waiting longer after each failure.
- **Kick rate limit, showing last value**: Kick asked the overlay to slow down. It waits for the time Kick gave and then carries on.
- **Chat relay not running** (`chat.html`) or **Alert relay not running** (`alerts.html`): start the relay (`node relay/server.js`, or the relay executable). Until then the chat stays empty and no alerts appear. The studio's **Check relay** button shows which step fails.
- **No subscriber data**: the Kick app answered without a subscriber figure for this channel.
- **Subscriber count is 0**: no Kick app is set up, so the value comes from `subscriberCount`.
- **The countdown restarted**: it counts from the moment the source loads. Refreshing the source, or switching scenes with *Shutdown source when not visible* on, starts it again. Saving other settings in the relay's studio does not. To count to a fixed time instead, set `countdownTime`.
- **`⚙ Set announcements in AYARLAR.js`** on the announcement bar: fill in `announcements`, then refresh the source.
- **Anything else**: add `?debug=1` to the link. A small box at the bottom left shows the data source, the status, the last poll and the next one. Remove the parameter when you are done.

For relay problems, the studio's **Check relay** button goes through every step and says which one fails. See also the [FAQ](faq.md).

---

[← README](../README.md)
