'use strict';
// Settings shared by the relay server and the subscribe script: Kick app credentials and the
// channel name. Environment variables win, then AYARLAR.local.js / AYARLAR.js next to the repo.

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

// Inside the single-file executable the files live next to the executable, not next to this source.
function isSea() {
  try { return require('node:sea').isSea(); } catch (e) { return false; }
}
const ROOT = isSea() ? path.dirname(process.execPath) : path.resolve(__dirname, '..');
const FETCH_TIMEOUT_MS = 10000;
const RELAY_KEY_FILE = 'AYARLAR.relay.js';
const RELAY_KEY_FORMAT = /^[A-Za-z0-9_-]{32,128}$/;

/**
 * The folder with the settings files, the access key and the stats: RELAY_DATA_DIR, else next to the relay. Every
 * entry point (server, setup, subscribe) uses this one.
 * @param {NodeJS.ProcessEnv} [env]
 */
function dataDir(env) {
  const dir = (env || process.env).RELAY_DATA_DIR;
  return dir ? path.resolve(dir) : ROOT;
}

// The value of window.<key> after running a classic settings script, away from the relay's own context.
function evalSetting(text, key, filename) {
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  // Only meant for a file that never ends. On a PC busy with a stream, a healthy file can take a second.
  vm.runInContext(text, sandbox, { filename, timeout: 10000 });
  return sandbox.window[key];
}

// Reads window.<key> from a classic settings file. The file is the user's own local config.
function readSetting(file, key) {
  return fs.existsSync(file) ? evalSetting(fs.readFileSync(file, 'utf8'), key, file) : undefined;
}

// Why a settings file could not be read. An error message can quote the file ("abc123 is not defined" for a secret
// typed without quotes), so for the private file only the kind of error and its line are given.
function readProblem(file, e) {
  const stack = String(e.stack), at = stack.indexOf(`${file}:`);
  const line = at < 0 ? 0 : parseInt(stack.slice(at + file.length + 1), 10);
  const what = file === 'AYARLAR.local.js' ? e.name || 'error' : e.message;
  return `${file} could not be read (${what}${line ? `, line ${line}` : ''})`;
}

// Same normalization as the overlay's channel setting, so both sides agree on the slug.
function normalizeSlug(value) {
  let s = String(value == null ? '' : value).trim();
  s = s.replace(/^(?:https?:\/\/)?(?:www\.)?kick\.com\//i, '').replace(/^@/, '');
  s = s.split(/[/?#\s]/)[0].replace(/^@/, '');
  return s.toLowerCase().slice(0, 40);
}

// Never throws: a broken settings file is reported in `warnings` and treated as absent.
function loadConfig(opts) {
  const o = Object.assign({ root: '', env: process.env }, opts || {});
  const root = o.root || dataDir(o.env);
  const warnings = [], broken = [];
  const safe = (file, key) => {
    try { return readSetting(path.join(root, file), key); } catch (e) {
      warnings.push(readProblem(file, e));
      broken.push(file);
      return undefined;
    }
  };
  const local = safe('AYARLAR.local.js', 'KICK_OVERLAY_YEREL') || {};
  const pub = safe('AYARLAR.js', 'KICK_OVERLAY_AYARLAR') || {};
  const id = o.env.KICK_CLIENT_ID || local.kickClientId;
  const secret = o.env.KICK_CLIENT_SECRET || local.kickClientSecret;
  return {
    credentials: id && secret ? { id: String(id), secret: String(secret) } : null,
    // "channel" is the English name the overlays also accept; "kanal" wins when both are set.
    slug: normalizeSlug(o.env.KICK_CHANNEL || (pub.kanal !== undefined ? pub.kanal : pub.channel)),
    publicOk: !broken.includes('AYARLAR.js'),
    warnings
  };
}

// fetch with a hard timeout, so a stalled upstream can never hang a request or the relay.
function fetchTimeout(fetchImpl, url, options, ms) {
  return fetchImpl(url, Object.assign({}, options, { signal: AbortSignal.timeout(ms || FETCH_TIMEOUT_MS) }));
}

// The events port key. Overlays read it from AYARLAR.relay.js; a sandboxed iframe can send
// Origin "null" too, so this key is what keeps other local pages out of the events API.
function loadRelayKey(opts) {
  const o = Object.assign({ root: '', env: process.env }, opts || {});
  if (typeof o.env.RELAY_KEY === 'string' && o.env.RELAY_KEY) {
    // A short or odd key would silently weaken the only real gate on the events API.
    if (!RELAY_KEY_FORMAT.test(o.env.RELAY_KEY)) throw new Error('RELAY_KEY must be 32-128 characters of A-Z, a-z, 0-9, "_" or "-"');
    return o.env.RELAY_KEY;
  }
  const file = path.join(o.root || dataDir(o.env), RELAY_KEY_FILE);
  let key;
  try { key = readSetting(file, 'KICK_RELAY_KEY'); } catch (e) { key = undefined; }
  if (typeof key === 'string' && RELAY_KEY_FORMAT.test(key)) return key;
  key = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(file, `window.KICK_RELAY_KEY = "${key}";\n`, { mode: 0o600 });
  return key;
}

// Port from an environment variable. Unset uses the default; anything else must be 1-65535,
// so a typo fails at startup instead of binding a random port (Number('') is 0) or throwing NaN.
function parsePort(value, fallback, name) {
  if (value === undefined || value === '') return fallback;
  const s = String(value).trim();
  const n = /^\d+$/.test(s) ? Number(s) : NaN;
  if (!Number.isInteger(n) || n < 1 || n > 65535) throw new Error(`${name} must be a port number between 1 and 65535`);
  return n;
}

module.exports = { ROOT, FETCH_TIMEOUT_MS, isSea, dataDir, evalSetting, readSetting, normalizeSlug, loadConfig, fetchTimeout, loadRelayKey, parsePort };
