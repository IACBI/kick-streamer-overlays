# Security policy

## Reporting a vulnerability

Please do not open a public issue for a security problem. Use GitHub's
[private vulnerability reporting](https://github.com/IACBI/kick-streamer-overlays/security/advisories/new)
for this repository. Include what you found, how to reproduce it, and which file is affected.

You can expect an answer within a few days.

## What matters most here

- **Kick credentials.** The client secret is read from the `KICK_CLIENT_SECRET` environment variable or from the
  git-ignored `AYARLAR.local.js`. The relay uses it for `/subscribers` and the broadcaster lookup. The
  subscriber and combined bars read it from `AYARLAR.local.js` only as a fallback, when the relay is not running.
  The studio keeps it in the page's memory, or sends it once to the relay (`POST /credentials`), which writes
  `AYARLAR.local.js`. It must never reach a URL, a saved draft, the JSON export, the generated `AYARLAR.js`, a log,
  or any page other than those two bars. The relay never serves `AYARLAR.local.js`; its own pages get an empty stub.
- **Relay, webhook port** (`127.0.0.1:8788` by default, the only port meant for a tunnel). It answers
  `POST /kick/webhook` and nothing else. Each request needs Kick's signature headers, a timestamp within five
  minutes, and a signature that verifies against Kick's public key. The key is refetched at most once a minute when
  a signature fails. Repeated message IDs are acknowledged but not shown again. Bodies are limited to 64 KiB. The
  rate is limited before the signature check (200 requests a second, shared by everyone), and verified deliveries have
  a quota of their own. A small flood of unsigned requests therefore takes nothing from real events, but one above the
  shared limit makes the relay answer `429` to Kick as well until it ends. A report that bypasses signature or freshness checks is in scope.
- **Relay, Kick chat feed** (outgoing only). The relay looks the saved channel up in kick.com's public channel data, asks `web.kick.com` for an anonymous connection token, and reads
  Kick's realtime socket for the saved channel. Apart from the channel name nothing of yours is sent: no key, credential or other setting. What
  arrives is treated as untrusted like a webhook body: only known fields are kept, as plain text, with length limits,
  and the overlays render it as text. It cannot reach the relay's API or files. `RELAY_KICK_LIVE=0` turns it off.
- **Relay, overlay port** (`127.0.0.1:8790` by default). Never put this port behind a tunnel.
  - **Pages.** It serves the pack's top-level pages and the `shared/`, `alerts/`, `badges/` and `branding/` folders,
    by file type, without a key; every other path, dot files and anything outside the folder are refused. Pages carry
    `X-Content-Type-Options: nosniff` and `frame-ancestors 'self'`. The key script `AYARLAR.relay.js` is generated for
    the relay's own pages only: every current browser says where a request comes from in `Sec-Fetch-Site`, and only
    `same-origin` and `none` are accepted. For a client that does not send that header, a referer from another host is
    refused. A browser too old to send it (before Chrome 76, Firefox 90 or Safari 16.4) is not protected if it also
    hides the referer.
  - **API.** `/health`, `/events`, `/channel`, `/subscribers`, `/stats` and `/settings/rev` are `GET`; `/test-alert`,
    `/control`, `/overlay`, `/stats/reset`, `/credentials` and `/subscribe` are `POST`; `/settings` is both.
    Saving (`/settings`, `/credentials`) and `/subscribe` also need an `Origin` header and a JSON body, are rate
    limited, and saved settings are normalized by the overlay core and written as plain data.
  - **Access key.** Every request must carry the key from the git-ignored `AYARLAR.relay.js` as a `key` query
    parameter. The relay writes that file next to the overlays on first start. Without a valid key it answers `401`.
    This matters because a sandboxed frame can send `Origin: null` and pass the origin check below.
  - **Host.** Only `127.0.0.1`, `localhost` and `[::1]` are accepted, which blocks DNS rebinding. `/events` alone is also
    answered on one name below `localhost`, such as `chat.localhost`, which browsers never look up in DNS. Anything else
    gets 403.
  - **Network.** The relay refuses to start on an address other than loopback (`RELAY_HOST`) without `RELAY_PUBLIC_URL`,
    because its key script would hand the access key to everyone on the network.
  - **Origin.** A request with no `Origin`, with `Origin: null` (an overlay opened from disk), or from a loopback
    `http(s)` origin is answered. Any other origin gets 403. The allowed origin is echoed back, never `*`, and
    `Vary: Origin` is set. A web page on another site cannot read these endpoints.
- **Server mode** (`RELAY_PUBLIC_URL`, see [docs/cloud.md](docs/cloud.md)). The overlay port then sits behind the
  owner's HTTPS reverse proxy. Only that address's host and origin are added to the loopback ones; Kick's webhook is
  taken on the same port with the same checks, while the separate webhook listener stays on loopback. The key script
  never contains the key: the studio asks for it and keeps it in that browser, and OBS links carry it. The address must
  be plain `https://`.
- **Broadcaster check.** Chat, ban and alert events are passed on only when their broadcaster ID matches your channel. The ID
  comes from `RELAY_BROADCASTER_ID`, or is looked up for the saved `channel`: in kick.com's public channel data while the
  chat feed is on, or with Kick app credentials. While the ID is unknown,
  events are dropped. `RELAY_ALLOW_ANY_BROADCASTER=1` turns the check off and is meant for testing only.
- **Upstream requests.** The relay and the overlays use timeouts and cache Kick's answers, so a stalled Kick cannot
  hang them. When Kick answers `403` or `429` to a channel lookup, the relay stops asking for the time Kick asked for
  and answers `429` with `Retry-After` in the meantime.
- **Chat and alert rendering.** Kick data, including usernames and Kicks messages in alerts, is inserted as text
  and as `<img>` elements built with the DOM API, never as markup. A report that shows script or markup injection
  is in scope.
- **Relay executable.** The release builds it in GitHub Actions from the tagged source and publishes its SHA-256 in
  `SHA256SUMS.txt`. It is not code-signed. It writes only next to itself, or in `RELAY_DATA_DIR`:
  `AYARLAR.relay.js`, `AYARLAR.js` with its backup and `AYARLAR.local.js` when you save, `kick-relay-stats.json`,
  `labels/`, and `recordings/` in record mode.
- **Settings import.** The studio's JSON import keeps only known public settings with primitive values. Anything
  else in the file, including credentials, is ignored.

## Supported versions

Only the latest release receives fixes.
