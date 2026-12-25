## What changed

<!-- One or two sentences. -->

## Checklist

- [ ] `node tests/run.js` and `node tests/relay-test.js` pass
- [ ] Visual change: checked in `studio.html` (and with `?preview=1`) in more than one theme
- [ ] New setting: added to `src/core/10-settings.js`, `AYARLAR.js`, `studio.html`, every `i18n/studio/<code>.json` and `docs/settings.md`
- [ ] New or changed text: in every `i18n/` language file (`npm test` checks the keys)
- [ ] Generated files rebuilt, not edited by hand: `npm run build:core` for `shared/kick-core.js`, `npm run build:lang` for `shared/lang/`
- [ ] No secret, token or `AYARLAR.local.js` content is included
