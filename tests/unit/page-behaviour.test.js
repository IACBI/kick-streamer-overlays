'use strict';
// Overlay pages run as they are, through page-dom.js: what they show for a sequence of relay frames and polls.

const { check, section, eq, ok, fakeNet, fakeClock, fakeStorage, RELAY, HEALTH, SUBS_OK } = require('./harness.js');
const { openPage } = require('./page-dom.js');

const S = (over) => Object.assign({ kanal: 'x', dil: 'en', animasyon: 'off' }, over);
const CELEBRATION = ['ko-goal-pulse', 'ko-milestone', 'ko-bump'];
const calm = (el, label) => CELEBRATION.forEach((c) => ok(!el.classList.contains(c), label + ': no ' + c));

async function testPageBars() {
  section('Pages: goal bars');

  await check('kicks-bar: the total at load is not celebrated; the first Kicks after a confirmed 0 are', async () => {
    const a = openPage('kicks-bar.html', { settings: S() });
    eq(a.$('cur').textContent, '0', 'before the first frame');
    a.relay('stats', { totals: { kicks: 1200 } });
    eq(a.$('cur').textContent, '1,200', 'value');
    ok(a.$('bar').classList.contains('is-goal'), 'goal state');
    calm(a.$('bar'), 'page load');
    const b = openPage('kicks-bar.html', { settings: S() });
    b.relay('stats', { totals: { kicks: 0 } });
    b.relay('stats', { totals: { kicks: 300 } });
    ok(b.$('bar').classList.contains('ko-milestone'), 'first Kicks of the stream');
  });

  await check('kicks-bar: a stats frame with zeros after a reconnect clears the total', () => {
    const p = openPage('kicks-bar.html', { settings: S() });
    p.relay('stats', { totals: { kicks: 1200 } });
    p.relay('stats', { totals: {}, recent: [], subTimes: [] });
    eq(p.$('cur').textContent, '0', 'total');
    ok(!p.$('bar').classList.contains('is-goal'), 'goal state gone');
  });

  await check('follower-bar: the count that follows a failed first poll is not celebrated', async () => {
    let n = 0;
    const net = fakeNet((c) => {
      if (c.url.startsWith(RELAY)) throw new TypeError('down');
      n += 1;
      return n <= 2 ? { status: 500, body: {} } : { status: 200, body: { followers_count: 1200 } };
    });
    const p = openPage('follower-bar.html', { settings: S({ takipciYedek: 10 }), fetch: net.fetch });
    await p.clock.advance(100);
    eq(p.$('cur').textContent, '10', 'fallback');
    await p.clock.advance(70000);
    eq(p.$('cur').textContent, '1,200', 'real count');
    calm(p.$('bar'), 'first real count');
  });

  await check('subscriber and combined bars: the first figure from the relay is not celebrated as a gain', async () => {
    for (const [page, bar, value, delta] of [['subscriber-bar.html', '#bar', '#val', '#delta'], ['combined-bar.html', '#subRow', '[data-val]', '[data-delta]']]) {
      let up = false;
      const net = fakeNet((c) => {
        if (!up || !c.url.startsWith(RELAY)) throw new TypeError('down');
        return c.url.includes('/health') ? HEALTH({ subscribers: true, channel: false }) : SUBS_OK(150);
      });
      const p = openPage(page, { settings: S({ aboneHedefi: 100, aboneSayisi: 20 }), fetch: net.fetch });
      const row = p.$(bar.slice(1));
      const at = (sel) => (sel[0] === '#' ? p.$(sel.slice(1)) : row.querySelector(sel));
      await p.clock.advance(100);
      eq(at(value).textContent, '20', page + ': manual count first');
      up = true;
      await p.clock.advance(6 * 60 * 1000);
      eq(at(value).textContent, '150', page + ': live count');
      eq(at(delta).hidden, true, page + ': no session gain');
      calm(row, page);
    }
  });
}

async function testPageRelayFrames() {
  section('Pages: relay frames');

  await check('countdown: a relay clock that is ahead or behind does not change the time left; no `now` works as before', async () => {
    for (const skew of [90000, -130000, 0]) {
      const p = openPage('countdown.html', { settings: S() });
      const now = p.clock.t + skew;
      p.relay('overlay', { target: 'countdown', deadline: now + 180000, total: 180000, now });
      eq(p.$('time').textContent, '03:00', 'skew ' + skew);
    }
    const old = openPage('countdown.html', { settings: S() });
    old.relay('overlay', { target: 'countdown', deadline: old.clock.t + 60000, total: 60000 });
    eq(old.$('time').textContent, '01:00', 'older relay');
  });

  await check('countdown: the same frame after a reconnect does not replay the title change', async () => {
    const p = openPage('countdown.html', { settings: S({ animasyon: 'normal' }) });
    const frame = { target: 'countdown', deadline: p.clock.t + 60000, total: 60000, title: 'Break' };
    p.relay('overlay', Object.assign({ now: p.clock.t }, frame));
    await p.clock.advance(1000);
    eq(p.$('title').textContent, 'Break', 'title');
    p.relay('overlay', Object.assign({ now: p.clock.t }, frame));
    ok(!p.$('title').classList.contains('is-swap'), 'no second fade');
    p.relay('overlay', Object.assign({ now: p.clock.t }, frame, { deadline: p.clock.t + 120000 }));
    ok(p.$('title').classList.contains('is-swap'), 'a new countdown does fade');
  });

  await check('countdown: a settings save keeps the running countdown; a refresh by hand or new minutes restart it', async () => {
    const storage = fakeStorage();
    const clock = fakeClock();
    let rev = 1, reloads = 0;
    const net = fakeNet((c) => (c.url.includes('/settings/rev') ? { status: 200, body: { rev } } : { status: 404, body: {} }));
    const open = (settings) => openPage('countdown.html', {
      settings: S(settings), clock, served: true, sessionStorage: storage, fetch: net.fetch,
      location: { protocol: 'http:', hostname: '127.0.0.1', origin: RELAY, reload: () => { reloads += 1; } }
    });
    const close = (p) => { p.leave(); clock.timers = []; };
    let p = open();
    await clock.advance(60000);
    eq(p.$('time').textContent, '04:00', 'before the save');
    rev = 2;
    await clock.advance(3000);
    eq(reloads, 1, 'the save reloads the page');
    close(p);
    p = open({ stil: 'neon' });
    eq(p.$('time').textContent, '03:57', 'goes on after the save');
    close(p);
    p = open({ stil: 'neon' });
    eq(p.$('time').textContent, '05:00', 'a refresh by hand starts again');
    p.relay('overlay', { target: 'countdown', deadline: clock.t + 1000, total: 1000, title: 'Break' });
    await clock.advance(2000);
    storage.setItem('ko:autoReload', '1');
    close(p);
    p = open();
    eq(p.$('time').textContent, '00:00', 'a finished dock countdown stays finished');
    storage.setItem('ko:autoReload', '1');
    close(p);
    p = open({ geriSayimDk: 10 });
    eq(p.$('time').textContent, '10:00', 'new minutes start a new countdown');
    close(p);
  });

  await check('sub-train: relay times are read with the relay clock, and an empty stats frame ends the train', async () => {
    const p = openPage('sub-train.html', { settings: S({ trenSn: 120 }) });
    const now = p.clock.t - 130000;
    p.relay('stats', { now, subTimes: [{ at: now, n: 2 }] });
    ok(!p.$('bar').classList.contains('is-idle'), 'train shown');
    eq([p.$('count').textContent, p.$('left').textContent], ['×2', '2:00'], 'count and time left');
    p.relay('stats', { now, subTimes: [] });
    ok(p.$('bar').classList.contains('is-idle'), 'gone after a reset');
  });
}

module.exports = { testPageBars, testPageRelayFrames };
