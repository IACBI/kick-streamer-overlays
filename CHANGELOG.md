# Changelog

All notable changes to this project are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [3.4.0] - 2026-12-31

### Added

- Five themes, 18 in all: `sakura` (plum and rose), `forest` (moss and old gold), `royal` (ink violet with gold lines), `sunset` (violet to amber) and `frost` (a cool light look). Each has its own palette on every overlay.

### Changed

- Goal bars: an even fill lit from above, with a crisp edge at the value. The dark band through the middle is gone.
- Alerts arrive in order: the card, then its icon, then the lines one after another. In the pill shape the card has a smaller radius, so the text no longer runs into the curve.
- Recent events: the icons sit on a quiet tint instead of five solid accent discs.
- Info panel: the peak viewers and stream title tags use the panel's colours, so the live viewer count is what you see first.
- Calmer loops: the live dot, the Ember tip, the Aurora sweep, the Holo drift and the info panel's eye move more slowly, and the flash at a new follower or a reached goal is softer.
- Studio: the look settings fit in fewer rows, the gap above the themes is gone, and the preview tabs line up with their title. The accent warning no longer shows for themes that bring their own fill.
- Dock: inputs in one row line up when a label wraps, and section titles are larger.

### Fixed

- Studio opened from the relay: Save stays off until your saved settings are in the form. When the relay was slow to answer, saving early replaced them with the defaults.
- A typing error in a hand-edited `AYARLAR.js` is announced in the studio, and the broken file is kept as `AYARLAR.broken.js`. Before, the studio showed the defaults as if they were yours, and two saves removed the old settings for good.
- After a change of channel, the old channel's followers, gifts, Kicks and last alert no longer stay on stream.
- When Kick reports the start of a stream late, every event since the start is counted, not only the 20 most recent ones. Resetting the numbers from the dock right after going live no longer loses what comes in next.
- When Kick asks the relay to wait, it waits for the whole time (up to 15 minutes), for subscriber counts too.
- New Kick app credentials take effect at once, even while a request with the old ones is still running, and "Connect chat and alerts" recovers when Kick has revoked the token.
- An info panel for another channel no longer shows the stream status of the relay's channel.
- A setting saved in the moment an overlay was loading reaches that overlay as well.
- Announcement bar: with animations low or off, a word longer than the bar, such as a link, is shown in full, page by page, and long lines keep one text size instead of shrinking after they appear.
- On Windows the relay no longer takes a `cloudflared.cmd` for an installed cloudflared, which it could not start.
- Server mode: the studio shows the relay's own webhook address instead of asking for a tunnel, and waits for the access key before it asks the relay for anything.
- Dock: a button stays off until its request has ended, and a hidden dock no longer asks the relay for its status. A dock link copied from the relay's studio follows the saved language.
- A relay address on `[::1]` is accepted, as the documentation says.
- Info panel: with low motion, the viewer count changes at once.
- Horizontal chat in Arabic: older messages slide away from the new one instead of jumping over it.

### Security

- The overlay port drops a request that takes longer than 10 seconds to arrive, as the webhook port already did.
- The local servers of the two QA tools serve only the files the relay itself would serve, so a page open in a browser could not read the private settings files while they run.

## [3.3.2] - 2026-12-25

### Changed

- Leaderboard and recent events: rows that stay glide to their new place, and only new names fade in. Before, every update blanked the whole leaderboard for half a second.
- The number on a goal bar arrives together with the fill instead of trailing behind it.
- A new sub refills the sub train in one smooth move.
- With Turkish + English labels, the leaderboard prints a count once ("10 subs") and leaves the room to the name.
- A reached goal glows in the theme's own colour in Aurora, Holo and Ember, not in the accent colour they do not use.
- Status notes on an overlay are white on a dark plate in every theme, and the peak viewers and stream title tags are larger.
- When Kick data is late, the info panel dims only its numbers. The plate under them stays solid, so they stay readable over bright scenes.
- Pastel and Paper mark the tip of the fill, so a white or yellow bar shows how far it is.
- The studio preview fits the height of the window.

### Fixed

- A goal bar could jump a second time, one to two seconds after a goal or milestone, or snap back when two gains came close together.
- Announcement bar: with animations low or off, lines in Poppins, Nunito and Roboto Mono were shown one word at a time.
- Announcement bar: an Arabic line in an English overlay, and the other way round, scrolled in from its end. A long line is no longer cut in the middle of a scroll.
- The first alert no longer changes its font and width while it enters.
- Recent events: short names were cut with an ellipsis when the line was long.
- Chat: the glow and shadow of a bubble ended in a straight line at the edge of the feed, and very dark name colours were hard to read.
- Studio: the marks in the setup list covered their text, trying themes filled the browser's back history, and the open preview tab could be out of sight on a phone.
- Studio and dock: the save bar and the dock's message no longer cover the button that has the keyboard focus. The dock's reset button is outlined while it waits for the second press.

## [3.3.1] - 2026-12-25

### Security

- Importing a settings file in the studio can no longer point the relay address at another computer. The relay check would have sent the access key there.
- The relay refuses to start on a network address (`RELAY_HOST`) without `RELAY_PUBLIC_URL`, because its key script would hand the access key to everyone on that network.
- Recordings (`--record`) also hide what viewers typed for a reward, ban reasons and descriptions.
- A read error in `AYARLAR.local.js` never quotes the file, so a mistyped credential does not reach the log.
- The server-mode image runs on Node.js 22.24.0, pinned by its digest.

### Added

- Horizontal chat is previewed and exported to OBS as a 1280 × 80 strip.
- `AYARLAR.js` lists every public setting.
- The studio says why a target time, a relay address or custom CSS is not used, and keeps what you typed.
- The countdown time can be written as `20.30`.
- A second start of the relay says that one is already running, and the relay program opens its studio.
- A typing error in `AYARLAR.js` is reported with its line, and saving in the studio repairs the file.

### Changed

- The relay accepts 32 open event streams instead of 20.
- List and dock titles are no longer forced to capitals, which broke Turkish words.
- Overlays no longer ask the graphics card for a background blur. OBS draws each overlay on its own, so there was never anything behind it to blur.

### Fixed

- More than six event overlays can be open at once. A browser opens six connections per address, so the seventh overlay and every other request to the relay used to hang; each overlay now has a local address of its own.
- Overlays that reconnect to the relay show the current state again: paused alerts, announcements, countdown and stream stats.
- Goal bars no longer celebrate the number they load with, or a lost follower, and `100%` means the goal is reached. "+N this stream" starts at the right number when OBS opens before the relay.
- An alert stays on screen until its message has been read aloud. The blocked words and hidden rewards match Turkish capitals (KIZ, İSTANBUL).
- Chat no longer loses a message when the same text is sent twice while the live feed and webhooks are both on. Bans and deletions also reach messages that are not on screen yet.
- "This stream" numbers start over by themselves without a Kick app, and once per stream. User names such as `constructor` no longer stop the relay from counting.
- Changing the channel leaves the old chat at once, also after a hand edit of `AYARLAR.js`.
- Saving a setting no longer restarts a running countdown. Countdowns and sub trains stay right when the relay's clock differs from the computer's.
- The info panel keeps a new stream title instead of flipping back to the old one, and a hidden info panel or sub train no longer flashes when its source loads.
- Switching scenes no longer sends extra requests to Kick, and a pause Kick asks for is respected.
- The relay starts when Kick cannot be reached and looks the channel up later. On a busy PC it no longer mistakes a healthy `AYARLAR.js` for a broken one.
- Guided setup saves the channel into the shipped `AYARLAR.js` again, and `setup` and `subscribe` use `RELAY_DATA_DIR`.
- OBS text files are written again after another program held them open.
- Links from the studio match the preview even when `AYARLAR.js` has been edited, and an edit made while the studio saves stays marked as unsaved.
- Import accepts the English setting names, and a look link applies only its valid settings.
- Previews show your own announcements, countdown length and subscriber count.
- Setup hints are easier to read and use the setting names of the shipped `AYARLAR.js`.
- In Arabic, `+3`, `×7`, sizes, links and code read in the right order. The two-language mode no longer repeats identical labels.
- The studio's preview scrolls with the page on short windows and no longer covers the field in focus on narrow ones. Buttons in the studio and the dock keep the keyboard focus, and screen readers hear each field's hint.
- The dock refuses empty minutes instead of ending the countdown, and its messages stay in view.
- The info panel and the sub train stop animating while they are hidden.
- When Kick cannot be reached during a stream, the info panel's note no longer lies over the peak viewers tag.

## [3.3.0] - 2026-11-12

### Added

- One download per system: each release has `kick-streamer-overlays-vX.Y.Z-win-x64.zip`, `-linux-x64.zip` and `-macos-arm64.zip`, the overlay folder with that system's relay already inside. The plain zip and the bare relay executables are still released.
- The studio keeps a save bar at the bottom of the window while there are unsaved changes, and Ctrl+S (Cmd+S on macOS) saves.
- On a first visit the studio starts on the browser's label language. Saved settings and links that already exist keep theirs; the default for a setting that is left out is still both languages.
- The studio's checklist says when the relay runs on a Node.js without WebSocket, where chat without a Kick app cannot start, and points to Node.js 22 or the relay program.
- `preview=1` and `quiet=1` work in overlay links next to `onizleme=1` and `sessiz=1`.

### Changed

- The studio shows **Add to OBS** before the optional numbers and content settings, and the link cards are more compact with one main button per view.
- The shipped `AYARLAR.js` uses the English setting names (`channel`, `theme`, `language`, …). The Turkish names keep working, so a file you already have needs no change.
- The relay's `/health` answer has `live.unsupported`, true where the Node.js running it has no WebSocket.

## [3.2.3] - 2026-11-06

### Security

- The relay removes line breaks and other control characters from the error texts Kick's live feed sends before it logs them, so a crafted reason cannot add fake lines to the relay log or to the studio's relay check (CodeQL js/log-injection).

## [3.2.2] - 2026-11-06

### Added

- Live chat with no Kick app and no tunnel: the relay reads Kick's own realtime chat feed for the saved channel. Chat messages, deleted messages, bans, subscriptions, gifted subscriptions and Kicks arrive as soon as the relay runs. Follows, channel point rewards, stream start and the live subscriber total still come through a Kick app and its webhooks, and an event that arrives both ways is shown once. `RELAY_KICK_LIVE=0` turns the feed off.
- The chat overlay removes a message a moderator deleted.
- The studio's checklist and **Check relay** show the feed's state, and mark the Kick app steps as optional while the feed works.

### Changed

- The relay learns the broadcaster ID from kick.com's public channel data, so webhooks are accepted before any Kick app credentials are saved.

## [3.2.1] - 2026-11-05

### Fixed

- Every translation was reviewed against English: clearer wording, one term per idea (relay, link, announcements, Sub-Train), and Brazilian Portuguese forms.
- Spanish and Arabic no longer say "ago" twice in the last-event line of the relay check.
- A reward cost reads "1 point" instead of "1 points", and Arabic uses its dual and plural forms.
- Counts that cannot agree with a noun in Portuguese and Arabic are shown as a plain number.
- Spanish names the OBS menus as the Spanish OBS shows them.

### Removed

- Weblate setup notes from docs/translating.md: languages are reviewed before each release instead.

## [3.2.0] - 2026-11-05

### Added

- Server mode: run the relay on an always-on server behind your own HTTPS address ([docs/cloud.md](docs/cloud.md)). Set `RELAY_PUBLIC_URL` and Kick posts straight to `https://your-address/kick/webhook` (no tunnel, no new URL after a restart), the studio and overlays come from that address, and chat and alerts keep working while the streaming PC is off.
- A `Dockerfile` for server mode, with settings, key and stats in a `/data` volume and a health check; CI builds the image and checks it on every pull request.
- In server mode the relay never sends its access key to a page: the studio asks for it once and keeps it in that browser (**Forget the key here** removes it), and overlay links carry it for OBS. Only the configured address is answered besides loopback.
- [docs/translating.md](docs/translating.md) lists the exact settings for connecting the translations to Weblate.

## [3.1.9] - 2026-11-05

### Changed

- Translations are now plain JSON in `i18n/overlay/` and `i18n/studio/`, ready for any editor or translation platform (Weblate, Crowdin, Tolgee). `npm run build:lang` writes the scripts in `shared/lang/` that the pages load from `file://`; CI fails when they differ.

### Added

- `npm run i18n:status` shows, per language, what is missing, still in English, or has a `{slot}` problem.
- [docs/translating.md](docs/translating.md): how to fix or add a language.

## [3.1.8] - 2026-11-05

### Added

- Theme gallery: [docs/themes.md](docs/themes.md) shows all thirteen themes in one image, and every theme and quick look has a link that opens the online studio with that look applied.
- Look links: **Copy look link** in the studio copies a link with your theme, shape, font, motion and accent. Opening it, or pasting it into **Paste a look link** (also in the studio the relay serves), applies the look; **Save** keeps it. A look link carries only those five settings, and the studio ignores anything else in it.
- Five more quick looks: Cinema, Holo, Ember, Retro and Terminal, in all six studio languages.
- `node tools/record-previews.js gallery` re-creates the gallery image.

## [3.1.7] - 2026-11-05

### Changed

- Everything the relay knows about Kick now lives in one adapter, `relay/kick.js`: reading a webhook delivery, the signature check with key rotation, turning a body into an overlay event, channel lookups, subscriber numbers and event subscriptions. `relay/server.js` keeps only HTTP, limits, the overlay stream and the studio API, so a change on Kick's side has one place to be fixed.

## [3.1.6] - 2026-11-05

### Changed

- The browser core is now written as twelve small parts in `src/core/` (settings, look, HTTP, Kick parsers, Kick REST, official API, OBS export, alert media, stats, relay stream, public API). `npm run build:core` joins them into `shared/kick-core.js`, which stays one classic script so OBS can load it from `file://`. CI fails when the built file and the parts differ.

## [3.1.5] - 2026-11-05

### Changed

- The setup guide, FAQ and security policy now start from the relay: open the studio it prints, save, and the overlays follow.
- `POST /subscribe` accepts only a JSON body, like the other studio saves, so a plain cross-site form cannot reach it.

## [3.1.4] - 2026-11-05

### Added

- A **Live features** checklist in the studio opened from the relay: channel, Kick app, tunnel (with the Webhook URL and a copy button), channel ID and the last event from Kick, refreshed every few seconds. `/health` now also reports the channel.
- The relay executable starts the Cloudflare quick tunnel by itself once Kick app credentials exist and `cloudflared` is found (next to the relay, in its install folder or on `PATH`), also right after the credentials are saved in the studio. `RELAY_TUNNEL=0` turns it off.

## [3.1.3] - 2026-11-05

### Changed

- The studio's links and its `AYARLAR.js` (downloaded or saved through the relay) use the English setting names: `channel=…&theme=neon` instead of `kanal=…&stil=neon`. The Turkish names keep working everywhere, so existing links and files need no change.
- `docs/settings.md` lists the English name first. A unit test now checks that it documents every setting with the English name and the default the code uses.

## [3.1.2] - 2026-11-05

### Added

- Record mode: `--record` (or `RELAY_RECORD=1`) saves every verified webhook to `recordings/`, with names, user IDs, pictures and message text replaced. `tools/check-recordings.js` runs them through the relay's event mapping and reports anything Kick changed.
- A daily drift check (`tools/kick-drift.js`, `.github/workflows/kick-drift.yml`) of Kick's public channel data and webhook key. A change opens an issue labelled `kick-drift`; a block or outage is only noted.

## [3.1.1] - 2026-11-05

### Added

- **Connect chat and alerts** in the studio's Kick app step, when the studio is opened from the relay: the relay creates the missing Kick event subscriptions (`POST /subscribe`), the same as `relay/subscribe.js`, and learns the broadcaster ID at once. No command line needed.

### Changed

- The studio opened from the relay explains in the Kick app step that the credentials are saved in the relay, not kept in the page.
- `relay/subscribe.js` shares one routine with the relay (`ensureSubscriptions`); the command line output is unchanged.

## [3.1.0] - 2026-11-05

### Added

- The relay serves the studio, the dock and every overlay at `http://127.0.0.1:8790/`. The relay executable opens the studio when it starts (`--open` with Node.js, `RELAY_OPEN=0` to turn it off). Overlay links from there carry no settings and never change, and they work in OBS where a **Local file** source cannot reach the relay.
- **Save and apply to OBS** in the studio, when it is opened from the relay: the settings go to `AYARLAR.js` (the previous file is kept as `AYARLAR.backup.js`), and every overlay the relay serves reloads within a few seconds. A hand edit of `AYARLAR.js` is picked up the same way. The studio shows when there are unsaved changes.
- **Save in the relay** for the Kick app credentials: the studio sends them to the relay, which writes `AYARLAR.local.js` and uses them at once. Pages never receive them.
- Relay endpoints `GET/POST /settings`, `GET /settings/rev` and `POST /credentials`. Saving needs the access key, a JSON body and a local `Origin`; values are normalized by the same core as the overlays and written as plain data.

### Security

- The relay serves only the pack's own pages and asset folders, by file type, never `AYARLAR.local.js`, the stats file or anything outside the folder. Its access key script goes only to the relay's own pages (`Sec-Fetch-Site`), and its pages may not be framed by another site.

## [3.0.1] - 2026-11-04

### Changed

- Pages opened from a web site (GitHub Pages) no longer try the local relay. The relay only answers `file://` and `127.0.0.1` pages, so the overlays and the dock now say the downloaded pack is needed, and the studio's relay check and test alert say why they cannot work there.
- The studio's script and styles moved to `shared/studio.js` and `shared/studio.css`; the script is now linted like the core.
- The unit tests moved to `tests/unit/`, one file per area; `tests/run.js` runs them.
- New studio screenshots with the six language buttons.

### Security

- `minimatch` (pulled in by ESLint, dev only) is pinned to 11.0.4 through `overrides`, which closes the Dependabot alert.

## [3.0.0] - 2026-11-04

### Added

- Overlay labels in Spanish (`es`), Brazilian Portuguese (`pt`), German (`de`) and Arabic (`ar`), next to Turkish, English and `both`. Arabic lays every overlay out right to left: bars fill from the right, rows and lists are mirrored, and the ticker runs the other way.
- Plural forms per language through `Intl.PluralRules` (Arabic has six), and numbers grouped by the label language (`1.234` in Spanish, Portuguese and German; Latin digits in Arabic).
- Text-to-speech in alerts speaks in the label language.
- The studio in all six languages, with a language button each and a right-to-left layout for Arabic. It opens in the first browser language it has.
- The studio and every overlay on GitHub Pages ([iacbi.github.io/kick-streamer-overlays](https://iacbi.github.io/kick-streamer-overlays/)), published from tracked files only, so you can try them without downloading.
- Guides in `docs/`: setup, relay, settings, troubleshooting and an FAQ. The README keeps the short path; a test checks every relative link and anchor in the README and the guides.
- Visual QA group `lang`: every overlay in every label language, with the contrast and layout gate.

### Changed

- Overlay and dock texts moved into `shared/lang/<code>.js`, one file per language with the same keys, so a translation is a small pull request. `KickOverlay.t()` replaces `KickOverlay.label()`.
- Names, chat messages, alert messages and announcements take their writing direction from their own first letter, so Arabic text reads right in a left-to-right overlay and Latin text in an Arabic one.

## [2.7.0] - 2026-11-04

### Added

- `events.html`: the latest follows, subscriptions, gifts and Kicks of the stream (`olaySayisi` / `eventsCount`, 3–10).
- `leaderboard.html`: top gifters or top Kicks senders of the stream (`liderTur` / `leaderboardType`: `gift` or `kicks`; `liderSayisi` / `leaderboardCount`, 3–10).
- The relay keeps stream stats: `GET /stats`, a throttled `stats` frame on `/events`, and `POST /stats/reset` (the dock's new **Reset stream stats**, with a confirm press). The numbers start over when the stream goes live and are saved to `kick-relay-stats.json`, so a restart keeps them. Test alerts and replays are not counted.
- Plain text files in `labels/` for OBS Text sources: latest follower, subscriber, gifter and Kicks, top gifter and Kicks sender, and totals. `RELAY_LABELS=0` turns them off.
- Studio: a tab and a settings group for both overlays; the OBS scene collection adds them hidden.
- `kicks-bar.html`: a Kicks goal bar for the stream (`kicksHedefi` / `kicksGoal`).
- `sub-train.html`: subscriptions and gifted subscriptions in a row, with the time left to keep the train going (`trenSn` / `subTrainSeconds`, 30–600 s). It hides while no train runs. The relay keeps a whole train, however long, instead of only the last 10 minutes.
- Custom CSS for every overlay: `ozelCss` (`customCss`), up to 2000 characters, with a studio field that says when a value is refused. Anything that could load from elsewhere (`url(`, `@import`, `@font-face`, `image-set`, backslash escapes) rejects the whole value, so a shared link cannot make an overlay fetch remote content.
- Chat: `sohbetYatay` (`chatHorizontal`) lays messages out in one row, newest on the right, with the same slide as the vertical feed; a message of emotes alone shows them larger.
- Goal auto-step `hedefArtis` (`goalStep`): a reached follower, subscriber or Kicks goal rises by the step, with the goal pulse when it happens live.

## [2.6.0] - 2026-11-03

### Added

- Text-to-speech for Kicks and reward messages, off by default: `uyariTts` (`alertTts`), a length limit `uyariTtsUzunluk` (`alertTtsMaxLength`, 20–200, default 120) and blocked words `uyariTtsYasak` (`alertTtsBlockedWords`): a message with one of them is not read at all, and links are never read. The card stays until the reading is likely done; **Skip** in the dock stops it. Checked in OBS 33 on Windows: its browser has the system voices (Turkish and English) and speaks. The speech plays on the computer's default output, not through the OBS source.
- `uyariOdulGizle` (`alertRewardsHidden`): reward names that never show an alert, separated by `|`.
- Dock: restart the countdown with new minutes and a title, and replace the announcement bar's lines during the stream, through the relay's new `POST /overlay`. Pages that open later get the running countdown and the current lines. `countdown.html` and `ticker.html` connect to the relay only once it has run (its key file exists).
- Guided relay setup: `node relay/setup.js` or `kick-relay setup` asks for the channel and the Kick app credentials (the secret is not echoed), checks them with Kick, and saves them to `AYARLAR.local.js` and `kanal` in `AYARLAR.js`.

### Fixed

- In OBS 33 a **Local file** source loads from `http://absolute/`, and its browser does not let that page reach the relay on `127.0.0.1`. Such pages now skip the relay and say to use the studio link, instead of retrying forever, which also wrote the relay access key into OBS's log with every attempt. Links pasted into the URL box (the studio's method) connect normally; both were checked in OBS 33.
- The text-to-speech length cut could leave one character over the limit when the message had no space (caught by a new test before release).

## [2.5.0] - 2026-11-03

### Changed

- The pack is now under the MIT License. Copies must keep the copyright notice; Kick's name and the role icons in `badges/` are not covered.
- `subscribe` now lists the existing subscriptions first and requests only the missing events, so running it again after an update cannot create duplicates.
- The README status table reflects the first checks against live Kick: chat delivered end to end, and the subscriber total read with a real app.
- The README drops the hand-written test count badge; a test keeps the theme and overlay badges in step with the code.

### Fixed

- `subscribe` failed with HTTP 400 against live Kick: it sent `broadcaster_user_id` as a string, and Kick accepts only a number. Found during the first live check; a test now pins the type.

### Added

- `docs/ROADMAP.md`: the planned milestones from v2.5 to v3.0.
- The relay passes on Kick's `livestream.status.updated` and `livestream.metadata.updated` events. With the relay running, `info-panel.html` shows or hides the moment the stream starts or ends, instead of on the next poll; for three minutes after such an event a poll that still disagrees is ignored, because Kick's public data can lag. Run `subscribe` once more to add these events.
- `bilgiBaslik` (`infoShowTitle`): shows the stream title as a tag on the info panel's bottom edge. It comes from Kick's public data and is updated at once by title changes through the relay. Off by default.
- `/health` reports `features.live`, so the info panel connects only to a relay that sends stream events.
- An alerts preview GIF in the README, and the info panel GIF shows the title tag.
- Relay `--tunnel` (or `RELAY_TUNNEL=1`): runs a Cloudflare quick tunnel itself with fixed arguments and no shell, prints the full Webhook URL for the Kick app, restarts the tunnel with backoff when it stops, and closes it with the relay. Finds cloudflared on `PATH`, in the Windows install folder, or at `RELAY_CLOUDFLARED`.
- `/health` reports the tunnel's Webhook URL and the relay's last 10 warnings and errors; the studio's relay check shows both.
- A macOS relay executable for Apple silicon (`kick-relay-macos-arm64`, ad-hoc signed as Node's single-executable docs describe), built and smoke-tested in CI and attached to releases. The README explains the SmartScreen prompt and the macOS quarantine step.
- The studio shows a notice when a newer release is out. It asks GitHub's public API at most once a day, reads only the version number, and links to the fixed releases page; offline, nothing is shown.
- OBS control dock (`dock.html`, for **Docks → Custom Browser Docks**): relay status, pause and resume alerts, skip the one on screen, replay the last one, and a test alert per kind. The relay gains `POST /control` (same key, Host and origin checks; `pause`, `resume`, `skip`, `replay`), remembers the pause for pages that connect later, and reports `alertsPaused` and `lastAlert` in `/health`. The studio copies the dock link.
- Studio: **Download OBS scene collection** builds a file for OBS's **Scene Collection → Import**: one scene with all eight overlays as Browser sources at their sizes and current links, laid out for 1920 × 1080. The combined bar and countdown come in hidden, and the alerts source routes its audio through OBS. The format follows OBS's own importer and loader.
- Channel point reward alerts: the relay handles Kick's `channel.reward.redemption.updated`, and `alerts.html` shows the redeemer, the reward, its cost and the viewer's text. A redemption is shown once even though Kick sends it again when it is accepted; rejected ones are skipped. New setting `uyariOdul` (`alertRewards`, on). Needs the **Read Channel points rewards** scope on the Kick app; run `subscribe` again to add the event.
- Alert sounds: each kind plays its own short tone, synthesized in the page so the pack ships no sound files. `uyariSes` (`alertSound`, on by default) and `uyariSesSeviye` (`alertVolume`, 0–100, default 60). Previews and sample mode stay silent.
- Custom alert sound and art from the new `alerts/` folder: `follow`, `sub`, `gift` or `kicks` as `.mp3`/`.ogg`/`.wav` for the sound and `.webm`/`.png`/`.gif`/`.webp` for the card. Only these fixed local names are tried; nothing is loaded from a URL.
- `POST /test-alert?kind=…` on the relay's events port sends a fixed sample alert to the open alerts pages. Same key, Host and origin checks as the other routes, at most one every 1.5 s, and no request text reaches the stream.
- Studio: a sound switch, a volume field, **Play the sound here**, and one test alert button per kind.
- A logo (`branding/logo.svg`, with a 512 px PNG): a camera viewfinder framing a live dot and a goal bar. It heads the README and is the studio's tab icon.

## [2.4.0] - 2026-11-03

### Added
- Alerts overlay (`alerts.html`, 640 × 200) for new followers, new and renewed subscriptions, gifted subscriptions and Kicks. One card at a time; with five or more waiting each card stays half as long (at least 3 s), and during a raid the queue keeps at most 25 and drops the oldest follows first. New settings: `uyariSn` (3–30 s) and a switch per type (`uyariTakip`, `uyariAbone`, `uyariHediye`, `uyariKicks`). Usernames and Kicks messages are inserted as text.
- Relay: verifies and forwards Kick's `channel.followed`, `channel.subscription.new`, `channel.subscription.renewal`, `channel.subscription.gifts` and `kicks.gifted` events as `follow`, `sub`, `gift` and `kicks`. `relay/subscribe.js` subscribes to them.
- Relay executable for Windows and Linux in every release, so the relay runs without Node.js. `kick-relay-… subscribe` replaces `node relay/subscribe.js`. Each release also has the overlay zip and `SHA256SUMS.txt`.
- Relay: `RELAY_LOG_FORMAT=json` writes one `{time, level, msg}` object per line. `/health` reports `lastEventAt` and `features.alerts`.
- Studio: an Alerts tab and settings group, and a step-by-step relay check (reachable, access key, chat and alerts ready, last event received).
- Every setting has an English name (`channel`, `theme`, `followerGoal` …), accepted in `AYARLAR.js`, in links and by the relay. When both names are given, the Turkish one wins.

### Changed
- The version lives only in `package.json`; `npm version` copies it into `shared/kick-core.js`, and CI fails when they differ.
- CI adds ESLint, a JSDoc type check, the Chrome tests with the relay, a visual contrast and layout gate, a build and smoke test of the relay executable on Ubuntu and Windows, and CodeQL. Pushing a `vX.Y.Z` tag publishes the release.
- Development tools are pinned in `package.json` and tracked by Dependabot. The overlays and the relay still need no packages.

### Fixed
- Relay: Ctrl+C or a service stop closes the listeners and open overlay streams before the process exits.

## [2.3.6] - 2026-11-02

### Security
- Relay: a `RELAY_KEY` that is not 32–128 characters of `A-Z a-z 0-9 _ -` now stops the relay at startup instead of being accepted as a weak access key.

### Fixed
- Relay: `RELAY_WEBHOOK_PORT` and `RELAY_EVENTS_PORT` are validated; a typo now fails with a clear message instead of binding a random port or crashing.
- Relay and CI comments no longer state an outdated Node.js minimum or action tag.

## [2.3.5] - 2026-11-02

### Changed
- Studio: on desktop the preview tabs wrap onto a second row, so all seven overlays are visible without a scrollbar.
- Studio: every hover and state transition uses one easing curve and two durations; the language switch, preview tabs and background buttons now have hover states.
- Studio: the three setup steps are more compact on phones, so the settings start higher on the screen.
- Countdown: when the time runs out, the time pulses three times and then rests instead of pulsing forever.
- Studio: editing a setting updates the preview in place. The overlay no longer fades out and counts up from zero after every change; switching tabs or changing the motion setting still shows the intro.
- Studio: with no channel set, one notice above the link cards explains the setup hint and jumps to the channel field. The affected cards show a short "Needs channel" chip instead of repeating the sentence.
- Info panel: the live dot pulses more calmly.
- Theme shadows are tighter (4px offset, 14px blur), so they end inside the OBS source instead of being cut into a line at its edge on light footage.
- Studio: the theme cards show five per row where their names fit, so no theme sits alone on the last row at common desktop and tablet widths.
- Countdown: a long title wraps into two even lines on a narrow source.
- Studio: where the theme cards still leave one card alone on the last row (three or two per row), that card spans the row, so the grid always ends on a full row.
- README images are re-recorded from the current pages.

### Fixed
- Studio: the error toast in dark mode and the "Copied" button in light mode had text below 4.5:1 contrast; both now measure at least 5:1.
- Studio: the Pastel and Paper theme swatches keep a visible edge in light mode.
- Info panel: the live dot keeps a thin ring in the text colour, so it stays visible when the accent is close to the panel (violet or red on dark themes, yellow on Pastel).
- Subscriber bar and combined bar sat 16px low in their OBS source with their shadow cut off; they are centred now. Bars inside a wrapper no longer overhang it by 2px.
- Countdown: the Aurora fill is visible against its track (3:1 or more, was about 1.1:1).
- Studio: the setup steps are inside the page header landmark, and the preview panel (not the frame inside it) takes the keyboard stop, with a visible focus ring.

## [2.3.4] - 2026-10-22

### Security
- The relay's overlay port now requires a local access key. On first start the relay writes it to `AYARLAR.relay.js` next to the overlays (git-ignored, never commit it), and the overlays read it from there. Requests without a valid key get `401`, so a sandboxed page that sends `Origin: null` can no longer read the relay.
- Webhook rate limiting is split into a pre-auth ceiling and a separate quota for verified Kick deliveries, so unsigned traffic cannot starve real events.

## [2.3.3] - 2026-10-20

### Changed
- The milestone and goal glow is now a ready-drawn ring inside the bar that only fades in and out, so the bar is no longer repainted on every frame. Under heavy CPU load a milestone holds about 60 fps instead of about 53. The ring sits just inside the bar edge.

## [2.3.2] - 2026-10-20

### Changed
- More contrast headroom for OBS scaling and stream compression: small text (labels, titles, chips, chat) now measures at least 5.3:1 and large numbers at least 4.5:1 in every theme and accent, over light, dark and busy footage. Chip backgrounds darken by themselves until their text clears 6:1.
- Chat slides are cheaper: positions are measured once per frame for the whole burst, only visible rows move, and a ban that removes several messages no longer forces a layout per message. Under heavy CPU load a new message runs at about 55 fps instead of about 49.

### Fixed
- The gift badge count in chat is readable on every theme (7.6:1).
- `tools/visual-qa.js` and `tools/motion-qa.js` pick a free port, use a throwaway Chrome profile, and always close Chrome and their servers, even after a crash. A scenario that times out is retried once and listed at the end instead of stopping the run.

## [2.3.1] - 2026-10-19

### Fixed
- Readability over any footage: every theme now keeps value, label and goal text at 4.5:1 or better on light, dark and busy backgrounds (several were near 1:1 on light footage). Translucent themes get a real backing, and chat bubbles stay readable on bright scenes.
- Chip text picks dark or white automatically from the accent colour, and chips keep a thin outline so they never melt into the fill.
- The progress fill slides in instead of stretching, so the pill end, retro dots, terminal stripes and the ember tip keep their shape at any level.
- Chat: older messages slide up smoothly when a new one arrives or one leaves, and the oldest fades out instead of vanishing.
- Ticker: each line now enters from below, the progress line no longer snaps back, long lines scroll a little faster with soft edges, and with reduced motion they wrap or page instead of being cut off.
- A milestone no longer triggers a second bump; the goal-reached look arrives when the count finishes, with one pulse.
- Numbers no longer jitter with the Poppins font (digits use Inter there).
- The bar label stays put while the number counts, and the two rows of the combined bar line up.
- Reduced motion now also stops the count-up and the bar slides; low motion keeps every transition short.
- Countdown: retro keeps square corners, and the bar no longer redraws every second in low or reduced motion.

### Changed
- Lighter animations: the holo shine and the streamer badge no longer repaint every frame (holo idle CPU went from about 29 % to 0 % under load), the endless shimmer is now a short shine after a new follower or subscriber, and chat bubbles no longer use background blur.
- Entrances and exits share one set of durations and easing across all overlays.

### Added
- `tools/visual-qa.js` (screenshot grids of every overlay, theme and accent over light, dark and busy backgrounds, with measured contrast and colour-blindness views) and `tools/motion-qa.js` (frame timing, layout and paint counts, and filmstrips of every animation).

## [2.3.0] - 2026-10-19

### Added
- Relay endpoints: `GET /health` (version and features), `GET /channel?slug=` (cached Kick channel data, v2 with a v1 fallback) and `GET /subscribers?slug=` (official subscriber total, using the app credentials the relay holds).
- The relay finds your broadcaster ID from `kanal`, so chat works without `RELAY_BROADCASTER_ID`. The variable still works and takes precedence.
- Settings: `geriSayimSaat` (countdown to a clock time), `sohbetKomutGizle` (hide `!` commands), `sohbetGizliKullanicilar` (hide named users, e.g. bots), `sohbetSilinmeSn` (chat messages fade after N seconds), `hataNotu` (show or hide the on-screen status note) and `hedefKutlama` (goal milestones at 25, 50 and 75 %, and a goal-reached state).
- `relayAdresi` can be set in `AYARLAR.js`.
- `kanal` accepts a full `kick.com` link or an `@name`. Boolean settings accept `yes`, `no`, `on` and `off` as well.
- `?debug=1` shows a small status box in each overlay: data source, status, last poll and time to the next one.
- The info panel shows peak viewers and a note when its data may be out of date. Long ticker lines scroll as a marquee.
- Chat reconnects by itself after the relay restarts or the connection drops, with backoff.
- Studio: the new settings, copy-all-links, JSON export and import of the look (secrets are never included), an accent contrast warning, a relay health check and a confirmation before reset.
- CI runs on Node.js 24 as well, and checks the syntax of every tracked `.js` file. Dependabot keeps the pinned actions up to date.

### Changed
- Overlays poll with jitter, exponential backoff and `Retry-After`, and pause while the page is hidden.
- Overlays read Kick data through the relay when it is running, and go to Kick directly when it is not.
- Only the selected font is loaded.
- The goal bar fill uses a transform instead of animating width.
- Reduced motion is respected everywhere: `prefers-reduced-motion`, `animasyon` set to `low` or `off`.
- The studio preview no longer reloads on every edit. It shows sample data until you press "Live data".
- **Upgrade note:** `AYARLAR.local.js` is now loaded only by `subscriber-bar.html` and `combined-bar.html`. If you set `relayAdresi` in `AYARLAR.local.js`, move it to `AYARLAR.js`.

### Fixed
- Contrast of the `minimal` and `soft` themes, the broadcaster badge, and chat names on light backgrounds.
- Accessibility fixes in the studio (labels, focus, keyboard use).

### Security
- The relay no longer sends `Access-Control-Allow-Origin: *`. It accepts requests with no origin, `Origin: null` (files opened from disk) or a loopback origin (`127.0.0.1`, `localhost`, `[::1]`). Any other origin gets 403.
- The Kick client secret stays in the relay (from `KICK_CLIENT_SECRET` or `AYARLAR.local.js`). The subscriber bars use it directly only when the relay is not running.
- Kick app credentials (`kickClientId`, `kickClientSecret`) are read only from `AYARLAR.local.js`. Values placed in `AYARLAR.js` are ignored.
- Chat events are accepted only for the broadcaster's user ID. `RELAY_ALLOW_ANY_BROADCASTER=1` turns this check off.
- Relay requests to Kick have timeouts and caching, and the relay answers 429 with `Retry-After` when Kick limits it. Webhook timestamps and bodies are validated more strictly.

## [2.2.0] - 2026-10-16

### Added
- Studio rebuilt as a guided, two-language (Turkish and English) page: channel, look, content, then **Add to OBS**.
- A ready link for every overlay (Copy link). It holds only the settings that overlay reads and only the ones that differ from the defaults, never Kick app credentials.
- One sticky preview with a tab per overlay, four preview backgrounds, and "open in a new tab". On phones the preview stays pinned and compact at the top.
- Settings are grouped per overlay; the group of the overlay being previewed opens by itself. A reset button keeps the channel.
- Light and dark page following the system, skip link, keyboard-operable tabs, toast feedback.
- Tests for the studio: links, tabs, presets, language switch, reset, and a check that both languages define every text.
- `screenshots/studio.png`.

### Changed
- The AYARLAR.js file moved into an optional "Settings file method" section; links are now the main way to use the pack in OBS.
- The chat preview in the studio always shows sample messages, since live chat needs the local relay.
- README (English and Turkish) describes the link-based setup.

## [2.1.1] - 2026-10-16

### Fixed
- Countdown title read "BIRAZDAN" with a plain I: CSS uppercase on an English page broke the Turkish dotted İ. The title now keeps its normal case.
- Status notes on the subscriber and combined bars were Turkish only; they now follow the `dil` setting.
- Stale chat troubleshooting entry in the studio (it still described the old Pusher feed).

### Changed
- Numbers use Turkish separators (1.234) when `dil` is `tr`, and the page language follows `dil`.
- Wording, link and date fixes in the README and changelog; consistent header comments in the overlay pages.

## [2.1.0] - 2026-10-16

### Added
- `countdown.html`: a "starting soon" countdown (settings `geriSayimDk`, `geriSayimBaslik`).
- `ticker.html`: an announcement bar that rotates up to 12 lines (settings `duyuruMetinleri`, `duyuruSn`).
- Studio: previews and inputs for both new overlays.
- `tools/record-previews.js`: re-creates every README image from the real overlay pages.
- Project files: `CONTRIBUTING.md`, `SECURITY.md`, issue and pull request templates, a GitHub Actions workflow, `package.json`, `.editorconfig`, `.gitattributes`.
- README hero image and animations for the new overlays.

### Changed
- Chat: the streamer label is now a readable gradient badge; user names are darkened on light themes (`pastel`, `paper`); status messages follow the `dil` setting.
- `soft` theme: darker fill and a stronger text shadow so the white text stays readable.
- Node.js 20 or newer is now the documented requirement for the relay and the tests.

### Fixed
- Studio previews were painted on an opaque white background in Chrome, so white text was invisible.
- Studio section numbers were out of order, and the "Minimal" preset button wrapped on narrow screens.
- `AYARLAR.js` listed 8 of the 13 themes.
- Removed a pass-through helper and an ineffective theme rule from the chat overlay.

## [2.0.0] - 2026-10-16

### Added
- Thirteen themes, three corner shapes, four fonts, three motion levels and a preview mode (`?onizleme=1`).
- Studio (`studio.html`) with live previews, presets and a downloadable `AYARLAR.js`.
- Live chat through the local relay in `relay/`, with Kick signature verification.
- Subscriber total from Kick's official API with your own app credentials.

### Changed
- Documentation rewritten in English and Türkçe.

### Removed
- The old Pusher chat and subscriber feed, which Kick no longer accepts.

## [1.0.1] - 2026-06-25

Bug fixes. Superseded by 2.0.0.

## [1.0.0] - 2026-06-24

First release. Superseded by 2.0.0.
