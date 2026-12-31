'use strict';
// The settings studio: studio.html and shared/studio.js run for real in a vm context, on a small stand-in for the DOM.
// It knows only what the studio uses; layout, focus and painting stay with tests/e2e-chrome.js.

const {
  fs, path, vm, ROOT, SETTINGS_FILE, check, section, eq, ok, loadCore, fakeStorage, fakeClock, flush
} = require('./harness.js');

const VOID = new Set(['meta', 'link', 'input', 'br', 'img', 'hr']);

class El {
  constructor(tag) {
    this.tagName = tag.toUpperCase();
    this.attrs = {};
    this.nodes = [];
    this.parent = null;
    this.listeners = {};
    this.style = { setProperty() {} };
    this.clientWidth = 600;
    const el = this;
    this.classList = {
      list: () => String(el.attrs.class || '').split(/\s+/).filter(Boolean),
      contains(c) { return this.list().includes(c); },
      add(c) { if (!this.contains(c)) el.attrs.class = this.list().concat(c).join(' '); },
      remove(c) { el.attrs.class = this.list().filter((x) => x !== c).join(' '); },
      toggle(c, on) { if (on === undefined ? !this.contains(c) : on) this.add(c); else this.remove(c); }
    };
  }
  getAttribute(n) { return n in this.attrs ? this.attrs[n] : null; }
  setAttribute(n, v) { this.attrs[n] = String(v); }
  removeAttribute(n) { delete this.attrs[n]; }
  get hidden() { return 'hidden' in this.attrs; }
  set hidden(v) { if (v) this.attrs.hidden = ''; else delete this.attrs.hidden; }
  get className() { return this.attrs.class || ''; }
  set className(v) { this.attrs.class = String(v); }
  get type() {
    const kind = { TEXTAREA: 'textarea', SELECT: 'select-one', INPUT: 'text' }[this.tagName];
    return this.attrs.type || kind || '';
  }
  set type(v) { this.attrs.type = v; }
  get value() { return this._value !== undefined ? this._value : this.attrs.value || ''; }
  set value(v) { this._value = String(v); }
  get checked() { return this._checked !== undefined ? this._checked : 'checked' in this.attrs; }
  set checked(v) {
    this._checked = !!v;
    if (v && this.type === 'radio') this.root().all().forEach((e) => { if (e !== this && e.type === 'radio' && e.name === this.name) e._checked = false; });
  }
  get textContent() { return this.nodes.map((c) => (typeof c === 'string' ? c : c.textContent)).join(''); }
  set textContent(v) { this.nodes = v === '' ? [] : [String(v)]; }
  set innerHTML(v) { this.nodes = []; parseInto(this, v); }
  get children() { return this.nodes.filter((c) => typeof c !== 'string'); }
  root() { return this.parent ? this.parent.root() : this; }
  all() { return this.nodes.flatMap((c) => (typeof c === 'string' ? [] : [c, ...c.all()])); }
  appendChild(c) { this.nodes.push(c); if (typeof c !== 'string') c.parent = this; return c; }
  append(...list) { list.forEach((c) => this.appendChild(c)); }
  remove() { if (this.parent) this.parent.nodes = this.parent.nodes.filter((c) => c !== this); }
  matches(compound) {
    return compound.match(/^[a-z]+|#[\w-]+|\.[\w-]+|\[[^\]]+\]|:last-child/g).every((part) => {
      if (part[0] === '#') return this.id === part.slice(1);
      if (part[0] === '.') return this.classList.contains(part.slice(1));
      if (part === ':last-child') return this.parent.children.pop() === this;
      const attr = /^\[([\w-]+)(?:="(.*)")?\]$/.exec(part);
      if (attr) return attr[1] in this.attrs && (attr[2] === undefined || this.attrs[attr[1]] === attr[2]);
      return this.tagName === part.toUpperCase();
    });
  }
  querySelectorAll(selector) {
    if (selector.includes(',')) {
      const any = selector.split(',').map((one) => this.querySelectorAll(one));
      return this.all().filter((el) => any.some((hits) => hits.includes(el)));
    }
    const parts = selector.trim().split(/\s+(?![^[]*\])/);
    return this.all().filter((el) => {
      if (!el.matches(parts[parts.length - 1])) return false;
      let up = el.parent;
      for (let i = parts.length - 2; i >= 0; i--) {
        while (up && !up.matches(parts[i])) up = up.parent;
        if (!up) return false;
        up = up.parent;
      }
      return true;
    });
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
  addEventListener(name, fn) { (this.listeners[name] = this.listeners[name] || []).push(fn); }
  fire(name, extra) {
    const e = Object.assign({ target: this, preventDefault() {} }, extra);
    for (let el = this; el; el = el.parent) (el.listeners[name] || []).forEach((fn) => fn(e));
  }
  click() { this.fire('click'); }
  get disabled() { return 'disabled' in this.attrs; }
  // As in a browser: a control that is disabled while it has the focus loses it.
  set disabled(v) {
    if (v) this.attrs.disabled = ''; else delete this.attrs.disabled;
    const doc = this.root();
    if (v && doc.activeElement === this) doc.activeElement = doc.body;
  }
  focus() { if (!this.disabled) this.root().activeElement = this; }
  select() {}
  scrollIntoView() {}
}
['id', 'name', 'href', 'download', 'rel', 'src'].forEach((n) => {
  Object.defineProperty(El.prototype, n, { get() { return this.attrs[n] || ''; }, set(v) { this.attrs[n] = String(v); } });
});

function parseInto(root, html) {
  let at = root;
  const token = /<!--[\s\S]*?-->|<![^>]*>|<\/([a-z][\w-]*)\s*>|<([a-z][\w-]*)((?:\s+[\w:-]+(?:\s*=\s*"[^"]*")?)*)\s*(\/?)>|([^<]+)/gi;
  for (const m of html.matchAll(token)) {
    if (m[5]) { if (m[5].trim()) at.appendChild(m[5]); continue; }
    if (m[1]) { while (at !== root && at.tagName !== m[1].toUpperCase()) at = at.parent; if (at !== root) at = at.parent; continue; }
    if (!m[2]) continue;
    const el = new El(m[2]);
    for (const a of m[3].matchAll(/([\w:-]+)(?:\s*=\s*"([^"]*)")?/g)) el.attrs[a[1]] = a[2] || '';
    at.appendChild(el);
    if (!m[4] && !VOID.has(m[2].toLowerCase())) at = el;
  }
}

// The studio with its page scripts in the page's own order. `settingsJs` is the AYARLAR.js next to it (the shipped
// file by default); `served` opens it from a relay. The developer's own AYARLAR.relay.js is never read.
async function openStudio(opts = {}) {
  const html = fs.readFileSync(path.join(ROOT, 'studio.html'), 'utf8');
  const doc = new El('#document');
  parseInto(doc, html);
  const root = doc.querySelector('html');
  const form = doc.querySelector('#ayar-form');
  form.elements = {
    namedItem(name) {
      const hits = form.all().filter((e) => ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.tagName) && (e.name === name || e.id === name));
      if (hits.length < 2) return hits[0] || null;
      return {
        get value() { const on = hits.find((e) => e.checked); return on ? on.value : ''; },
        set value(v) { const el = hits.find((e) => e.value === v); if (el) el.checked = true; }
      };
    }
  };
  Object.assign(doc, {
    documentElement: root, body: doc.querySelector('body'), activeElement: doc.querySelector('body'), hidden: false,
    getElementById: (id) => doc.all().find((e) => e.id === id) || null,
    createElement: (tag) => new El(tag)
  });

  const origin = opts.served || 'null';
  const page = new URL((opts.served || 'file:///C:/pack') + '/studio.html');
  const clock = fakeClock();
  const calls = [];
  const blobs = [];
  class PageUrl extends URL {}
  PageUrl.createObjectURL = (b) => { blobs.push(b); return 'blob:x'; };
  PageUrl.revokeObjectURL = () => {};
  const ctx = {
    console, URLSearchParams, AbortController, URL: PageUrl, document: doc, innerWidth: 1280, innerHeight: 900,
    setTimeout: clock.setTimeout, clearTimeout: clock.clearTimeout, setInterval: () => 1, clearInterval() {},
    crypto: globalThis.crypto, addEventListener() {}, history: { replaceState() {} },
    navigator: { languages: [opts.language || 'en'], clipboard: { writeText: async () => {} } },
    localStorage: opts.storage || fakeStorage(),
    location: { protocol: page.protocol, hostname: page.hostname, origin, href: page.href, pathname: page.pathname, search: opts.search || '', hash: '' },
    Blob: function (parts) { this.text = parts.join(''); },
    FileReader: function () { this.readAsText = (file) => { this.result = file.text; this.onload(); }; },
    fetch: async (url, init) => {
      const call = { url: String(url), method: (init && init.method) || 'GET', body: init && init.body };
      calls.push(call);
      const body = opts.route && await opts.route(call);
      if (!body) throw new TypeError('offline');
      return { ok: true, status: 200, json: async () => body };
    }
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  const relayKey = opts.served ? 'window.KICK_RELAY_SELF = true;' + (opts.key ? `window.KICK_RELAY_KEY = "${opts.key}";` : '') : 'window.KICK_RELAY_KEY = "' + 'k'.repeat(32) + '";';
  for (const script of doc.querySelectorAll('script')) {
    const src = script.src;
    let code;
    if (src === 'AYARLAR.relay.js') code = relayKey;
    else if (src === 'AYARLAR.js' && opts.settingsJs !== undefined) code = opts.settingsJs;
    else code = fs.readFileSync(path.join(ROOT, src), 'utf8');
    vm.runInContext(code, ctx, { filename: src });
  }
  await flush();

  const $ = doc.getElementById;
  const field = (name) => form.elements.namedItem(name);
  return {
    K: ctx.KickOverlay, $, field, calls, clock, doc,
    link: (id) => doc.querySelector(`[data-url="${id}"]`).value,
    // Types into a field the way a browser reports it: "input" while typing, "change" on leaving it.
    type(name, value) {
      const el = field(name);
      if (el.type === 'checkbox') el.checked = value; else el.value = value;
      ($(name) || form).fire('input');
    },
    leave(name) { ($(name) || form).fire('change'); },
    set(name, value) { this.type(name, value); this.leave(name); },
    importJson(data) {
      const text = JSON.stringify(data);
      $('iceAktarDosya').fire('change', { target: { files: [{ size: text.length, text }], value: '' } });
      return $('yedek-durum').textContent;
    },
    download(buttonId) { $(buttonId).click(); return blobs[blobs.length - 1].text; }
  };
}

async function testStudio() {
  section('studio');

  await check('studio: opens with the default links and no error', async () => {
    const s = await openStudio();
    eq(s.link('follower'), 'file:///C:/pack/follower-bar.html?language=en', 'follower link');
    s.set('kanal', 'Test_Kanal');
    s.set('stil', 'neon');
    eq(s.link('follower'), 'file:///C:/pack/follower-bar.html?channel=test_kanal&theme=neon&language=en', 'after an edit');
    eq(s.doc.querySelectorAll('[data-card]').length, 12, 'cards');
  });

  await check('studio import: only a relay address on this computer, or the page\'s own, is taken from a file', async () => {
    const s = await openStudio();
    for (const url of ['http://127.0.0.1:9000', 'http://localhost:9000/']) {
      const said = s.importJson({ settings: { relayAdresi: url, stil: 'neon' } });
      eq(s.$('relayAdresi').value, url.replace(/\/$/, ''), url);
      ok(!/ignored/.test(said), said);
    }
    for (const url of ['https://evil.example', 'https://127.0.0.1.evil.example', 'https://localhost@evil.example', 'https://127.0.0.1:9000', 'http://evil.example', '//evil.example', 'x', 7]) {
      const said = s.importJson({ settings: { relayAdresi: url, stil: 'retro' } });
      eq(s.$('relayAdresi').value, 'http://localhost:9000', 'kept after ' + url);
      ok(/1 settings imported.* 1 unknown/.test(said) && /relay address/.test(said), said);
    }
    s.$('relayKontrol').click();
    await flush();
    eq(s.calls.map((c) => new URL(c.url).origin).filter((o) => o !== 'https://api.github.com'), ['http://localhost:9000'], 'only this computer gets the key');

    const own = await openStudio({ served: 'https://overlays.example.test' });
    own.importJson({ relayAdresi: 'https://overlays.example.test', stil: 'neon' });
    eq(own.$('relayAdresi').value, 'https://overlays.example.test', 'the page\'s own address');
  });

  await check('studio: a relay address on another host can still be typed by hand', async () => {
    const s = await openStudio();
    s.set('relayAdresi', 'https://relay.example.test/');
    eq(s.$('relayAdresi').value, 'https://relay.example.test', 'typed address');
  });

  await check('studio import: English setting names work, and a Turkish name in the same file wins', async () => {
    const s = await openStudio();
    eq(s.importJson({ theme: 'neon', channel: 'Some_One' }), '2 settings imported.', 'message');
    eq([s.field('stil').value, s.field('kanal').value], ['neon', 'some_one'], 'fields');
    eq(s.importJson({ settings: { stil: 'retro', theme: 'paper', relayAddress: 'http://127.0.0.1:9000' } }), '2 settings imported.', 'both names');
    eq([s.field('stil').value, s.$('relayAdresi').value], ['retro', 'http://127.0.0.1:9000'], 'the Turkish name wins');
    eq(s.importJson({ theme: 'soft', kickClientSecret: 'x', evil: 1, channel: {} }), '1 settings imported. 3 unknown or private fields were ignored.', 'whitelist');
  });

  await check('studio: refused custom CSS stays in its box with the warning, and is never used', async () => {
    const bad = 'body { background: url(x.png) }';
    const storage = fakeStorage();
    const s = await openStudio({ storage });
    const kept = (when) => {
      eq(s.field('ozelCss').value, bad, 'text ' + when);
      ok(!s.$('css-uyari').hidden && s.$('css-uyari').textContent !== '', 'warning ' + when);
      ok(!/customCss/.test(s.link('follower')), 'link ' + when);
    };
    s.set('ozelCss', bad);
    kept('after leaving the box');
    s.set('kanal', 'someone');
    kept('after another edit');
    s.doc.querySelector('[data-preset="neon"]').click();
    kept('after a quick look');
    s.importJson({ stil: 'retro' });
    kept('after an import');
    ok(!JSON.parse(s.download('disaAktar')).settings.ozelCss, 'export');
    const again = await openStudio({ storage });
    eq(again.field('ozelCss').value, bad, 'text after a reload');
    ok(!again.$('css-uyari').hidden, 'warning after a reload');

    s.set('ozelCss', ' .ko-label { color: red } ');
    eq(s.field('ozelCss').value, '.ko-label { color: red }', 'accepted CSS is written back normalized');
    ok(s.$('css-uyari').hidden && /customCss=/.test(s.link('follower')), 'accepted CSS is used');
    s.set('ozelCss', bad);
    s.$('sifirlaEvet').click();
    eq(s.field('ozelCss').value, '', 'reset clears it');
  });

  await check('studio on the relay: an edit made while a save is under way stays unsaved', async () => {
    let answer;
    const s = await openStudio({
      served: 'http://127.0.0.1:8790',
      route: (c) => {
        if (c.url.endsWith('/settings') && c.method === 'GET') return { ok: true, settings: { kanal: 'someone' } };
        if (c.method === 'POST') return new Promise((resolve) => { answer = () => resolve({ ok: true }); });
        return null;
      }
    });
    const dirty = () => !s.$('kaydetCubuk').hidden;
    eq([s.field('kanal').value, dirty()], ['someone', false], 'loaded');
    s.set('stil', 'neon');
    ok(dirty(), 'an edit shows the save bar');
    s.$('relayKaydet').click();
    s.set('stil', 'retro');
    answer();
    await flush();
    eq(JSON.parse(s.calls.filter((c) => c.method === 'POST')[0].body).settings.stil, 'neon', 'what was sent');
    ok(dirty(), 'the later edit is still unsaved');
    ok(/unsaved/i.test(s.$('kaydet-durum').textContent), s.$('kaydet-durum').textContent);
    s.$('relayKaydet').click();
    answer();
    await flush();
    ok(!dirty(), 'the second save clears it');
    eq(s.$('kaydet-durum').textContent, s.$('toast').textContent, 'the saved message stays');
  });

  await check('studio on the relay: nothing can be saved before the saved settings are in the form', async () => {
    let up = false;
    const s = await openStudio({
      served: 'http://127.0.0.1:8790',
      route: (c) => (c.method === 'POST' ? { ok: true } : up && c.url.endsWith('/settings') ? { ok: true, settings: { kanal: 'someone' } } : null)
    });
    const posts = () => s.calls.filter((c) => c.method === 'POST').length;
    ok(s.$('relayKaydet').disabled && s.$('relayKaydetCubuk').disabled, 'both save buttons are off');
    ok(/could not be read/.test(s.$('kaydet-durum').textContent), s.$('kaydet-durum').textContent);
    s.$('relayKaydet').click();
    eq(posts(), 0, 'the defaults are not sent');
    up = true;
    await s.clock.advance(3000);
    await flush();
    eq([s.field('kanal').value, s.$('relayKaydet').disabled, s.$('kaydet-durum').textContent], ['someone', false, ''], 'loaded on the next try');
  });

  await check('studio on the relay: a settings file with a typing error is announced, not shown as saved defaults', async () => {
    const s = await openStudio({
      served: 'http://127.0.0.1:8790',
      route: (c) => (c.url.endsWith('/settings') ? { ok: true, settings: {}, unreadable: true } : null)
    });
    ok(/typing error/.test(s.$('kaydet-durum').textContent) && /AYARLAR\.broken\.js/.test(s.$('toast').textContent), s.$('kaydet-durum').textContent);
    ok(s.$('kaydetCubuk').hidden, 'nothing is marked as an edit');
  });

  await check('studio on a public relay: the webhook address is the relay\'s own, and no other one is shown', async () => {
    for (const [tunnel, shown] of [['https://relay.example/kick/webhook', true], ['https://evil.example/kick/webhook', false]]) {
      const s = await openStudio({
        served: 'https://relay.example', key: 'k'.repeat(40),
        route: (c) => (c.url.includes('/health') ? { ok: true, server: true, tunnel, channel: 'someone', features: { subscribers: true, chat: true } }
          : c.url.includes('/settings') ? { ok: true, settings: { kanal: 'someone' } } : null)
      });
      await flush();
      eq(s.doc.querySelector('body').textContent.includes(tunnel), shown, tunnel);
    }
    const locked = await openStudio({ served: 'https://relay.example', key: '' });
    eq(locked.calls.filter((c) => c.url.startsWith('https://relay.example')).length, 0, 'nothing is asked without the key');
  });

  await check('AYARLAR.js lists every public setting, each at its default', () => {
    const box = {};
    box.window = box;
    vm.runInNewContext(fs.readFileSync(SETTINGS_FILE, 'utf8'), box, { filename: SETTINGS_FILE });
    const raw = box.KICK_OVERLAY_AYARLAR;
    const { K } = loadCore();
    const names = K.aliases();
    const defaults = K.normalize({});
    const listed = {};
    Object.keys(raw).forEach((name) => { listed[names[name] || name] = raw[name]; });
    eq(K.schemaKeys().filter((k) => !(k in listed)), [], 'missing settings');
    eq(K.schemaKeys().filter((k) => listed[k] !== defaults[k]), [], 'values away from the default');
  });

  await check('studio: a link carries every setting that differs from the AYARLAR.js next to it', async () => {
    const settingsJs = 'window.KICK_OVERLAY_AYARLAR = { theme: "neon", kanal: "filechan", chatMaxMessages: 12, language: "de" };';
    const s = await openStudio({ settingsJs });
    eq([s.field('stil').value, s.field('kanal').value, s.field('dil').value], ['glass', '', 'en'], 'the form does not start from the file');
    s.set('kanal', 'someone');
    // What an overlay really ends up with: the file, then the link over it.
    const result = (id) => loadCore({ ayarlar: { theme: 'neon', kanal: 'filechan', chatMaxMessages: 12, language: 'de' }, search: new URL(s.link(id)).search }).K.readSettings();
    const chat = result('chat');
    eq([chat.stil, chat.kanal, chat.sohbetMaksMesaj, chat.dil], ['glass', 'someone', 8, 'en'], 'the overlay matches the form');
    ok(!/chatMaxMessages/.test(s.link('follower')), 'still only what the overlay reads');
    s.set('stil', 'neon');
    s.set('kanal', '');
    ok(!/theme=/.test(s.link('chat')), 'a value the file already gives is left out');
    eq(result('chat').kanal, '', 'an emptied field empties it on the overlay too');
    const scene = JSON.parse(s.download('obsIndir'));
    eq(scene.sources.find((x) => /chat\.html/.test((x.settings.url || ''))).settings.url, s.link('chat'), 'the OBS scene uses the same links');
  });

  await check('studio: with the shipped AYARLAR.js, or none, links leave the defaults out', async () => {
    for (const settingsJs of [undefined, '']) {
      const s = await openStudio({ settingsJs });
      s.set('dil', 'both');
      s.doc.querySelectorAll('[data-url]').forEach((el) => eq(new URL(el.value).search, '', el.getAttribute('data-url')));
    }
  });

  await check('studio on the relay: links stay bare whatever AYARLAR.js holds', async () => {
    const s = await openStudio({ served: 'http://127.0.0.1:8790', settingsJs: 'window.KICK_OVERLAY_AYARLAR = { theme: "neon" };' });
    s.set('stil', 'retro');
    eq(s.link('chat'), 'http://127.0.0.1:8790/chat.html', 'chat link');
  });

  await check('studio: horizontal chat is previewed and exported as a strip', async () => {
    const s = await openStudio();
    const chatItem = () => {
      const c = JSON.parse(s.download('obsIndir'));
      const src = c.sources.find((x) => /chat\.html/.test((x.settings.url || '')));
      const at = c.sources[0].settings.items.find((i) => i.source_uuid === src.uuid).pos;
      return [src.settings.width, src.settings.height, at.x, at.y];
    };
    const card = () => s.doc.querySelector('[data-card="chat"]').querySelector('.st-card-size').textContent;
    s.$('tab-chat').click();
    eq(s.$('onizleme').getAttribute('width') + ' ' + s.$('onizleme').getAttribute('height'), '460 760', 'vertical preview');
    eq([card(), chatItem()], ['460 × 760', [460, 760, 1420, 150]], 'vertical card and export');
    s.set('sohbetYatay', true);
    await s.clock.advance(1000);
    eq(s.$('onizleme').getAttribute('width') + ' ' + s.$('onizleme').getAttribute('height'), '1280 80', 'preview');
    eq(s.$('pv-boyut').textContent, '1280 × 80', 'preview size chip');
    const [w, h, x, y] = chatItem();
    eq([card(), w, h], ['1280 × 80', 1280, 80], 'card and export');
    ok(x >= 0 && y >= 0 && x + w <= 1920 && y + h <= 1080, 'the strip fits the canvas');
  });

  await check('studio: a refused target time keeps its text and says why, and is never used', async () => {
    const s = await openStudio();
    s.type('geriSayimSaat', '2');
    ok(s.$('saat-uyari').hidden, 'no warning while a time is still being typed');
    for (const bad of ['9:5', '25:99', 'x']) {
      s.set('geriSayimSaat', bad);
      s.set('kanal', 'someone');
      eq(s.field('geriSayimSaat').value, bad, 'text');
      ok(!s.$('saat-uyari').hidden && s.$('saat-uyari').textContent !== '', 'warning for ' + bad);
      ok(!/countdownTime/.test(s.link('countdown')), 'link for ' + bad);
    }
    s.type('geriSayimSaat', '9:05');
    ok(s.$('saat-uyari').hidden, 'the warning goes away as soon as the time is valid');
    s.leave('geriSayimSaat');
    eq(s.field('geriSayimSaat').value, '09:05', 'a valid time is written back normalized');
    ok(/countdownTime=09%3A05/.test(s.link('countdown')), s.link('countdown'));
  });

  await check('studio: a refused relay address keeps its text and says which address is used instead', async () => {
    const s = await openStudio();
    s.set('relayAdresi', 'http://192.168.1.5:8790');
    eq(s.$('relayAdresi').value, 'http://192.168.1.5:8790', 'text');
    ok(!s.$('relay-uyari').hidden && s.$('relay-uyari').textContent.includes('http://127.0.0.1:8790'), s.$('relay-uyari').textContent);
    ok(!/192\.168/.test(s.$('cikti').value), 'not in the settings file');
    s.$('relayKontrol').click();
    await flush();
    ok(s.calls.every((c) => !c.url.includes('192.168')), 'never asked');
    s.set('relayAdresi', 'http://localhost:9000/');
    ok(s.$('relay-uyari').hidden, 'warning gone');
    eq(s.$('relayAdresi').value, 'http://localhost:9000', 'a valid address is written back');
    s.set('relayAdresi', 'nope');
    s.$('sifirlaEvet').click();
    ok(s.$('relayAdresi').value === '' && s.$('relay-uyari').hidden, 'reset clears it');
  });

  await check('studio: a look link applies its valid settings, skips the others and fits its message to the page', async () => {
    const s = await openStudio();
    s.set('stil', 'retro');
    s.set('renk', '#ff4fd8');
    const apply = (text) => { s.$('lookInput').value = text; s.$('lookApply').click(); return s.$('lookStatus'); };
    const now = () => [s.field('stil').value, s.field('sekil').value, s.field('renk').value];
    let said = apply('?theme=bogus&accent=red');
    ok(/is-err/.test(said.className) && /valid/.test(said.textContent), said.textContent);
    eq(now(), ['retro', 'pill', '#ff4fd8'], 'nothing changed');
    said = apply('https://iacbi.github.io/kick-streamer-overlays/studio.html?theme=Neon&accent=red&shape=square');
    ok(/is-ok/.test(said.className) && !/save/i.test(said.textContent) && /copy/i.test(said.textContent), said.textContent);
    eq(now(), ['neon', 'square', '#ff4fd8'], 'only the valid ones');
    ok(/no look settings/.test(apply('?channel=x').textContent), 'no look keys at all');

    const opened = await openStudio({ search: '?accent=red' });
    ok(/valid/.test(opened.$('lookStatus').textContent), 'said for a link opened in the studio too');
    const served = await openStudio({ served: 'http://127.0.0.1:8790', route: (c) => (c.url.endsWith('/settings') ? { ok: true, settings: { kanal: 'x' } } : null), search: '?theme=neon' });
    ok(/save/i.test(served.$('lookStatus').textContent), served.$('lookStatus').textContent);
  });

  await check('studio in Arabic: sizes, code, addresses and names keep their left-to-right order', async () => {
    const s = await openStudio({ language: 'ar' });
    eq(s.doc.documentElement.dir, 'rtl', 'page direction');
    const ltr = (el) => el.getAttribute('dir') === 'ltr';
    ['cikti', 'ozelCss', 'relayAdresi', 'renkMetin', 'kanal', 'lookInput', 'geriSayimSaat', 'sohbetGizliKullanicilar', 'kickClientId', 'kickClientSecret', 'anahtarGir', 'pv-boyut']
      .forEach((id) => ok(ltr(s.$(id)), id));
    s.doc.querySelectorAll('[data-url]').forEach((el) => ok(ltr(el), 'link ' + el.getAttribute('data-url')));
    s.doc.querySelectorAll('.st-card-size').forEach((el) => ok(el.querySelector('bdi') && ltr(el.querySelector('bdi')), 'size chip'));
    const texts = JSON.parse(fs.readFileSync(path.join(ROOT, 'i18n', 'studio', 'ar.json'), 'utf8')).ui;
    eq(Object.keys(texts).filter((k) => /\d ×/.test(texts[k].replace(/\u2066\d+ × \d+\u2069/g, ''))), [], 'sizes inside sentences are isolated');
    const paths = (text) => text.replace(/\u2066[^\u2069]*\u2069/g, '').match(/(?:^|[^\w/])\/\w|\w\/(?!\w)/);
    eq(Object.keys(texts).filter((k) => paths(texts[k])), [], 'a path that starts or ends with a slash is isolated');
  });

  await check('studio: a button that is disabled during a request gets the keyboard focus back', async () => {
    const s = await openStudio({ route: () => ({ ok: true, version: '0', clients: 1 }) });
    for (const btn of [s.$('relayKontrol'), s.doc.querySelector('[data-test-alert="follow"]')]) {
      btn.focus();
      btn.click();
      ok(btn.disabled && s.doc.activeElement !== btn, 'disabled while it runs');
      await flush();
      ok(!btn.disabled && s.doc.activeElement === btn, 'focus is back');
      btn.click();
      s.$('kanal').focus();
      await flush();
      ok(s.doc.activeElement === s.$('kanal'), 'focus the user moved is left alone');
    }
  });

  await check('studio: card buttons name their overlay, and hints and warnings are linked to their fields', async () => {
    const s = await openStudio();
    for (const attr of ['data-copy', 'data-show']) {
      const names = s.doc.querySelectorAll('[' + attr + ']').map((b) => [b.textContent.trim(), b.getAttribute('aria-label')]);
      eq(new Set(names.map((n) => n[1])).size, 12, attr + ' names differ');
      names.forEach(([text, name]) => ok(text && name.startsWith(text), name));
    }
    const described = (el) => (el.getAttribute('aria-describedby') || '').split(' ').filter(Boolean).map((id) => s.$(id));
    ok(described(s.$('ozelCss')).includes(s.$('css-uyari')), 'custom CSS warning');
    ok(described(s.$('renkMetin')).includes(s.$('renk-uyari')), 'accent warning');
    ok(described(s.$('kanal')).some((p) => p && p.getAttribute('data-i18n') === 'h.kanal'), 'channel hint');
    ok(described(s.field('uyariSes')).some((p) => p.getAttribute('data-i18n') === 'h.uyariSes'), 'checkbox hint');
    eq(described(s.$('lookInput')), [], 'the quick look hint is not about the link field');
    const ids = s.doc.all().map((e) => e.id).filter(Boolean);
    eq(ids.length, new Set(ids).size, 'ids are unique');
    s.doc.querySelectorAll('[aria-describedby]').forEach((el) => ok(described(el).every(Boolean), 'broken reference on ' + (el.id || el.name)));
  });

  await check('studio texts and the settings file it writes name settings in English', async () => {
    const { K } = loadCore();
    const turkish = K.schemaKeys().filter((k) => /[A-Z]/.test(k)).concat('relayAdresi');
    const found = [];
    for (const l of ['tr', 'en', 'es', 'pt', 'de', 'ar']) {
      const texts = JSON.parse(fs.readFileSync(path.join(ROOT, 'i18n', 'studio', l + '.json'), 'utf8')).ui;
      Object.keys(texts).forEach((k) => {
        if (turkish.some((name) => texts[k].includes(name)) || /AYARLAR\.js.*\bkanal\b/.test(texts[k])) found.push(l + ' ' + k);
      });
    }
    eq(found, [], 'Turkish setting names in the texts');
    const file = (await openStudio()).$('cikti').value;
    eq(turkish.filter((name) => file.includes(name)), [], 'Turkish setting names in the generated file');
  });

  await check('studio: the preview gets the announcement, countdown and subscriber values and reloads when they change', async () => {
    const s = await openStudio();
    const src = () => new URL(s.$('onizleme').getAttribute('src'), 'http://x/');
    for (const [tab, name, value] of [
      ['ticker', 'duyuruMetinleri', 'One | Two'], ['ticker', 'duyuruSn', '9'], ['countdown', 'geriSayimBaslik', 'Back soon'],
      ['countdown', 'geriSayimDk', '12'], ['countdown', 'geriSayimSaat', '21:30'], ['subscriber', 'aboneSayisi', '55'], ['combined', 'aboneSayisi', '56']
    ]) {
      s.$('tab-' + tab).click();
      const before = src().href;
      s.set(name, value);
      await s.clock.advance(1000);
      ok(src().href !== before, tab + ' reloads for ' + name);
      eq([src().searchParams.get(name), src().searchParams.get('onizleme')], [value, '1'], tab + ' ' + name);
    }
  });
}

module.exports = { testStudio };
