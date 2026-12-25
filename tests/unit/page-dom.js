'use strict';
// Runs an overlay page's own inline script against a small fake DOM and a virtual clock, so page logic can be tested
// without a browser. Only what the pages use is implemented; there is no layout and no CSS (widths are 0).

const { vm, loadCore, pageHtml, inlineScripts, fakeEventSource, fakeClock, fakeNet } = require('./harness.js');

const VOID = new Set(['meta', 'link', 'input', 'img', 'br', 'path', 'circle']);

class ClassList {
  constructor() { this.set = new Set(); }
  add(...c) { c.forEach((x) => this.set.add(x)); }
  remove(...c) { c.forEach((x) => this.set.delete(x)); }
  contains(c) { return this.set.has(c); }
  toggle(c, force) {
    const on = force === undefined ? !this.set.has(c) : !!force;
    if (on) this.set.add(c); else this.set.delete(c);
    return on;
  }
}

class El {
  constructor(tag) {
    Object.assign(this, { tagName: tag, children: [], parent: null, text: '', attrs: {}, dataset: {}, listeners: {}, hidden: false, value: '', offsetWidth: 0 });
    this.classList = new ClassList();
    this.style = { setProperty(k, v) { this[k] = v; }, removeProperty(k) { delete this[k]; } };
  }
  get className() { return [...this.classList.set].join(' '); }
  set className(v) { this.classList.set = new Set(String(v).split(/\s+/).filter(Boolean)); }
  get textContent() { return this.text + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this.children = []; this.text = String(v); }
  set innerHTML(v) { this.textContent = ''; }
  get firstChild() { return this.children[0] || null; }
  get isConnected() { return this.tagName === 'html' || !!(this.parent && this.parent.isConnected); }
  appendChild(c) { c.parent = this; this.children.push(c); return c; }
  append(...list) { list.forEach((c) => this.appendChild(c)); }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter((x) => x !== this); this.parent = null; }
  get root() { return this.parent ? this.parent.root : this; }
  focus() { if (!this.disabled) this.root.focused = this; }
  // As in a browser, an element that is disabled loses the focus and does not get it back by itself.
  get disabled() { return !!this.off; }
  set disabled(v) { this.off = !!v; if (v && this.root.focused === this) this.root.focused = null; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  addEventListener(name, fn) { (this.listeners[name] = this.listeners[name] || []).push(fn); }
  click() { if (!this.disabled) (this.listeners.click || []).forEach((fn) => fn({ currentTarget: this, target: this })); }
  getBoundingClientRect() { return { width: 0, top: 0, left: 0, bottom: 0, right: 0 }; }
  descendants() { return this.children.flatMap((c) => (c instanceof El ? [c, ...c.descendants()] : [])); }
  // tag, .class, [attribute] and :not(.class), alone, combined or in a comma list.
  matches(selector) {
    return selector.split(',').some((part) => {
      const not = [...part.matchAll(/:not\(\.([\w-]+)\)/g)].map((m) => m[1]);
      const rest = part.replace(/:not\([^)]*\)/g, '').trim();
      const tag = /^\w+/.exec(rest);
      return (!tag || tag[0] === this.tagName) && !not.some((c) => this.classList.contains(c)) &&
        [...rest.matchAll(/\.([\w-]+)/g)].every((m) => this.classList.contains(m[1])) &&
        [...rest.matchAll(/\[([\w-]+)\]/g)].every((m) => m[1] in this.attrs || m[1].replace(/^data-/, '') in this.dataset);
    });
  }
  querySelectorAll(selector) { return this.descendants().filter((e) => e.matches(selector)); }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
}

function parseBody(html) {
  const body = new El('body');
  let at = body;
  const markup = html.slice(html.indexOf('<body')).replace(/<script\b[\s\S]*?<\/script>/g, '').replace(/^<body[^>]*>/, '');
  for (const m of markup.matchAll(/<(\/?)([a-z][\w-]*)([^>]*)>|([^<]+)/g)) {
    if (m[4] !== undefined) { if (!at.children.length) at.text += m[4].trim(); continue; }
    if (m[1]) { if (at.tagName === m[2] && at !== body) at = at.parent; continue; }
    const el = new El(m[2]);
    for (const a of m[3].matchAll(/([\w-]+)(?:="([^"]*)")?/g)) {
      el.attrs[a[1]] = a[2] || '';
      if (a[1] === 'class') el.className = a[2];
      if (a[1] === 'hidden') el.hidden = true;
    }
    at.appendChild(el);
    if (!VOID.has(m[2]) && !/\/$/.test(m[3])) at = el;
  }
  return body;
}

/**
 * Loads a page and runs its script. opts: settings, search, location, fetch, clock, fonts, sessionStorage, served
 * (a page the relay serves), globals (extra window properties, such as speechSynthesis).
 */
function openPage(name, opts = {}) {
  const html = pageHtml(name);
  const clock = opts.clock || fakeClock();
  const root = new El('html');
  const body = parseBody(html);
  root.append(new El('head'), body);
  const docListeners = {}, winListeners = {}, sources = [];
  const document = {
    documentElement: root, body, head: root.children[0], hidden: false, fonts: opts.fonts,
    getElementById: (id) => root.descendants().find((e) => (e.id || e.attrs.id) === id) || null,
    createElement: (tag) => new El(tag),
    createElementNS: (ns, tag) => new El(tag),
    createTextNode: (text) => ({ textContent: String(text), remove() {} }),
    createRange: () => ({ selectNodeContents() {}, getBoundingClientRect: () => ({ width: 0 }) }),
    get activeElement() { return root.focused || body; },
    querySelector: (s) => root.querySelector(s),
    querySelectorAll: (s) => root.querySelectorAll(s),
    addEventListener(n, fn) { (docListeners[n] = docListeners[n] || []).push(fn); },
    removeEventListener() {}
  };
  const every = (fn, ms) => {
    const t = { id: null };
    const next = () => { t.id = clock.setTimeout(() => { next(); fn(); }, ms); };
    next();
    return t;
  };
  const location = Object.assign({ protocol: 'file:', hostname: '', pathname: '/C:/pack/' + name, search: opts.search || '' }, opts.location);
  const { K, ctx } = loadCore(Object.assign({}, clock.opts(), {
    document, location, ayarlar: opts.settings || {}, sessionStorage: opts.sessionStorage,
    fetch: opts.fetch || fakeNet(() => { throw new TypeError('offline'); }).fetch,
    EventSource: fakeEventSource(sources),
    setInterval: every, clearInterval: (t) => { if (t) clock.clearTimeout(t.id); },
    addEventListener(n, fn) { (winListeners[n] = winListeners[n] || []).push(fn); }, removeEventListener() {}
  }));
  Object.assign(ctx, {
    KICK_RELAY_KEY: 'k', Element: El, HTMLImageElement: class {},
    getComputedStyle: () => ({ getPropertyValue: () => '', animationDuration: '', fontFamily: 'Inter' }),
    requestAnimationFrame: (fn) => clock.setTimeout(() => fn(clock.t), 16),
    cancelAnimationFrame: (id) => clock.clearTimeout(id),
    performance: { now: () => clock.t }
  }, opts.served ? { KICK_RELAY_SELF: true } : {}, opts.globals);
  inlineScripts(html).forEach((code) => vm.runInContext(code, ctx, { filename: name }));
  return {
    K, ctx, clock, document, sources,
    $: (id) => document.getElementById(id),
    // A frame on the newest relay stream, as the relay sends it.
    relay: (kind, data) => sources[sources.length - 1].emit(kind, JSON.stringify(data)),
    leave: () => (winListeners.pagehide || []).forEach((fn) => fn())
  };
}

module.exports = { openPage };
