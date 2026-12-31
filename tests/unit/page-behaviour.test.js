'use strict';
// Overlay pages run as they are, through page-dom.js: what they show for a sequence of relay frames and polls.

const { check, section, eq, ok, fakeNet, fakeClock, fakeStorage, RELAY, HEALTH, SUBS_OK, jsonRes } = require('./harness.js');
const { openPage } = require('./page-dom.js');

const S = (over) => Object.assign({ kanal: 'x', dil: 'en', animasyon: 'off' }, over);
const CELEBRATION = ['ko-goal-pulse', 'ko-milestone', 'ko-bump'];
const calm = (el, label) => CELEBRATION.forEach((c) => ok(!el.classList.contains(c), label + ': no ' + c));
// Celebration classes are removed again after a second, so the page is looked at right when the value arrives.
async function until(p, done, label) {
  for (let i = 0; i < 6000; i += 1) { if (done()) return; await p.clock.advance(100); }
  throw new Error(label + ' never came');
}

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
    await until(p, () => p.$('cur').textContent === '1,200', 'real count');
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
      await until(p, () => at(value).textContent === '150', page + ': live count');
      calm(row, page);
      eq(at(delta).hidden, true, page + ': no session gain');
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

  await check('ticker: a frame with the lines already shown does not restart the rotation', async () => {
    const p = openPage('ticker.html', { settings: S({ duyuruMetinleri: 'one | two | three', duyuruSn: 10 }) });
    await p.clock.advance(12000);
    eq(p.$('line').textContent, 'two', 'rotated');
    p.relay('overlay', { target: 'ticker', lines: [] });
    eq(p.$('line').textContent, 'two', 'an empty list means the own setting, already on screen');
    p.relay('overlay', { target: 'ticker', lines: ['live'] });
    eq(p.$('line').textContent, 'live', 'dock lines');
    p.relay('overlay', { target: 'ticker', lines: [] });
    eq(p.$('line').textContent, 'one', 'back to the own setting');
  });

  await check('events and leaderboard: a stats frame with nothing in it after a reconnect empties them', () => {
    const full = { recent: [{ kind: 'follow', name: 'Mia', at: 5 }], topGifters: [{ name: 'Alex', count: 3 }] };
    for (const page of ['events.html', 'leaderboard.html']) {
      const p = openPage(page, { settings: S() });
      const rows = (cls) => p.$('list').querySelectorAll(cls).length;
      p.relay('stats', full);
      eq([rows('.ko-item'), rows('.ko-empty')], [1, 0], page + ' filled');
      p.relay('stats', { totals: {}, recent: [], topGifters: [], topKicks: [], subTimes: [] });
      eq([rows('.ko-item'), rows('.ko-empty')], [0, 1], page + ' after the reset');
    }
  });

  await check('events and leaderboard: rows that stay keep their place, only new ones enter', () => {
    const isNew = (p) => p.$('list').querySelectorAll('.ko-item').map((el) => [el.dataset.key.split('|').includes('Mia') || el.dataset.key === 'Mia', el.classList.contains('is-new')]);
    const board = openPage('leaderboard.html', { settings: S({ dil: 'both' }) });
    board.relay('stats', { topGifters: [{ name: 'Mia', count: 3 }] });
    eq(isNew(board), [[true, true]], 'enters');
    ok(/3 subs$/.test(board.$('list').textContent) && !/abonelik/.test(board.$('list').textContent), 'the count is printed once in the bilingual setting');
    board.relay('stats', { topGifters: [{ name: 'Alex', count: 9 }, { name: 'Mia', count: 4 }] });
    eq(isNew(board), [[false, true], [true, false]], 'leaderboard');
    const events = openPage('events.html', { settings: S() });
    const mia = { kind: 'follow', name: 'Mia', at: 5 };
    events.relay('stats', { recent: [mia] });
    const row = events.$('list').querySelector('.ko-item');
    events.relay('stats', { recent: [mia], totals: { kicks: 5 } });
    ok(events.$('list').querySelector('.ko-item') === row, 'an unrelated frame leaves the rows alone');
    events.relay('stats', { recent: [{ kind: 'follow', name: 'Alex', at: 9 }, mia] });
    eq(isNew(events).map((x) => x[1]), [true, false], 'events');
  });

  await check('leaderboard: a row that moved glides from its old place, but not with animations low or off', () => {
    for (const [animasyon, moves] of [['normal', 2], ['low', 0], ['off', 0]]) {
      const p = openPage('leaderboard.html', { settings: S({ animasyon }) });
      const El = p.ctx.Element, glides = [];
      const list = p.$('list');
      El.prototype.animate = function (frames) { glides.push([this.dataset.key, frames[0].transform]); };
      El.prototype.getBoundingClientRect = function () { return { top: Math.max(0, list.children.indexOf(this)) * 30 }; };
      try {
        p.relay('stats', { topGifters: [{ name: 'Mia', count: 3 }, { name: 'Alex', count: 2 }] });
        p.relay('stats', { topGifters: [{ name: 'Alex', count: 5 }, { name: 'Mia', count: 3 }] });
      } finally {
        delete El.prototype.animate;
        El.prototype.getBoundingClientRect = () => ({ width: 0, top: 0, left: 0, bottom: 0, right: 0 });
      }
      eq(glides, moves ? [['Alex', 'translateY(30px)'], ['Mia', 'translateY(-30px)']] : [], animasyon);
    }
  });

  await check('info-panel: a new title from the relay is not flipped back by a poll with older Kick data', async () => {
    let title = 'Old title';
    const net = fakeNet((c) => (c.url.includes('/health') ? HEALTH({ live: true, channel: false }) : jsonRes({
      livestream: { is_live: true, viewer_count: 5, start_time: '2026-10-01 10:00:00', session_title: title }
    })));
    const p = openPage('info-panel.html', { settings: S({ bilgiBaslik: true }), fetch: net.fetch });
    await p.clock.advance(100);
    eq(p.$('title').textContent, 'Old title', 'from Kick');
    p.relay('meta', { title: 'New title' });
    await p.clock.advance(90000);
    eq(p.$('title').textContent, 'New title', 'held while Kick still says the old one');
    title = 'Newer title';
    await p.clock.advance(150000);
    eq(p.$('title').textContent, 'Newer title', 'Kick decides again after the hold');
  });

  await check('info-panel: a panel for another channel does not follow the stream of the relay\'s channel', async () => {
    for (const [relayChannel, streams] of [['x', 1], ['other', 0], [undefined, 1]]) {
      const net = fakeNet((c) => (c.url.includes('/health')
        ? jsonRes({ ok: true, channel: relayChannel, features: { live: true, channel: false } })
        : jsonRes({ livestream: null })));
      const p = openPage('info-panel.html', { settings: S(), fetch: net.fetch });
      await p.clock.advance(100);
      eq(p.sources.length, streams, 'relay channel ' + relayChannel);
    }
  });

  await check('info-panel: the peak tag leaves its corner to the status note and comes back with the data', async () => {
    let up = true;
    const net = fakeNet(() => (up ? jsonRes({ livestream: { is_live: true, viewer_count: 5, start_time: '2026-10-01 10:00:00' } }) : { status: 500, body: {} }));
    const p = openPage('info-panel.html', { settings: S({ relayAdresi: '' }), fetch: net.fetch });
    const shown = () => [!p.$('peak').hidden, !p.$('note').classList.contains('is-hidden')];
    await p.clock.advance(100);
    eq(shown(), [true, false], 'live: the tag, no note');
    up = false;
    await p.clock.advance(30 * 60000);
    eq(shown(), [false, true], 'Kick is away: the note alone');
    up = true;
    await p.clock.advance(30 * 60000);
    eq(shown(), [true, false], 'back: the tag again');
  });

  await check('sub-train: relay times are read with the relay clock, and an empty stats frame ends the train', async () => {
    const p = openPage('sub-train.html', { settings: S({ trenSn: 120 }) });
    const now = p.clock.t - 130000;
    p.relay('stats', { now, subTimes: [{ at: now, n: 2 }] });
    ok(!p.$('bar').classList.contains('is-idle'), 'train shown');
    eq([p.$('count').textContent, p.$('left').textContent], ['×2', '2:00'], 'count and time left');
    await p.clock.advance(30000);
    const fill = () => Number(p.$('fill').style['--fill']);
    ok(Math.abs(fill() - 0.75) < 0.01, 'a quarter has drained: ' + fill());
    const later = now + 30000;
    p.relay('stats', { now: later, subTimes: [{ at: now, n: 2 }, { at: later, n: 1 }] });
    const refilled = fill();
    ok(refilled > 0.99 && p.$('fill').classList.contains('is-refill'), 'a new sub refills it in one move');
    await p.clock.advance(300);
    eq(fill(), refilled, 'the ticks do not cut the move short');
    await p.clock.advance(1000);
    ok(fill() < refilled && !p.$('fill').classList.contains('is-refill'), 'then it drains again');
    const ar = openPage('sub-train.html', { settings: S({ dil: 'ar' }) });
    ar.relay('stats', { subTimes: [{ at: ar.clock.t, n: 7 }] });
    eq(ar.$('count').textContent, '\u200E×7', 'the sign stays in front in Arabic');
    p.relay('stats', { now, subTimes: [] });
    ok(p.$('bar').classList.contains('is-idle'), 'gone after a reset');
  });
}

async function testPageSleep() {
  section('Pages: loops pause while nothing is visible');

  await check('info-panel and sub-train: asleep at load and after the exit has finished, awake as soon as they show', async () => {
    let live = false;
    const net = fakeNet((c) => {
      if (c.url.startsWith(RELAY)) throw new TypeError('down');
      return jsonRes({ livestream: live ? { is_live: true, viewer_count: 5, start_time: '2026-10-01 10:00:00' } : null });
    });
    const info = openPage('info-panel.html', { settings: S(), fetch: net.fetch });
    const asleep = (el) => el.classList.contains('is-asleep');
    ok(asleep(info.$('panel')), 'panel at load');
    live = true;
    await info.clock.advance(34000);
    ok(!asleep(info.$('panel')) && !info.$('panel').classList.contains('is-off'), 'panel while live');
    live = false;
    const off = () => info.$('panel').classList.contains('is-off');
    for (let i = 0; i < 400 && !off(); i += 1) await info.clock.advance(100);
    ok(off() && !asleep(info.$('panel')), 'the exit still moves');
    await info.clock.advance(600);
    ok(asleep(info.$('panel')), 'panel after the exit');

    const p = openPage('sub-train.html', { settings: S({ trenSn: 30 }) });
    ok(asleep(p.$('bar')), 'train at load');
    p.relay('stats', { subTimes: [{ at: p.clock.t, n: 1 }] });
    ok(!asleep(p.$('bar')), 'train running');
    await p.clock.advance(30100);
    ok(p.$('bar').classList.contains('is-idle') && !asleep(p.$('bar')), 'train leaving');
    await p.clock.advance(600);
    ok(asleep(p.$('bar')), 'train gone');
  });
}

async function testPageAlerts() {
  section('Pages: alerts and chat');

  await check('alerts: a pause ends with the resume a restarted relay greets with; a resume while running changes nothing', async () => {
    const p = openPage('alerts.html', { settings: S({ animasyon: 'normal' }) });
    const cards = () => p.$('stage').children.length;
    p.relay('control', { action: 'pause' });
    p.relay('follow', { id: '1', username: 'A' });
    await p.clock.advance(20000);
    eq(cards(), 0, 'paused');
    p.relay('control', { action: 'resume' });
    eq(cards(), 1, 'shown after the resume');
    p.relay('follow', { id: '2', username: 'B' });
    await p.clock.advance(6400);   // 6 s, then 350 ms to leave and a gap of 250 ms
    eq(cards(), 0, 'gap between two cards');
    p.relay('control', { action: 'resume' });
    eq(cards(), 0, 'the gap is not cut short');
    await p.clock.advance(300);
    eq(cards(), 1, 'next card');
  });

  // events: what the voice reports, as [ms after speak(), 'start' | 'end' | 'error'].
  function speaking(events) {
    const clock = fakeClock();
    const log = [];
    const p = openPage('alerts.html', { clock, settings: S({ uyariTts: true, uyariSn: 6 }), globals: {
      SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } },
      speechSynthesis: {
        getVoices: () => [], cancel: () => log.push('cancel'),
        speak: (u) => events.forEach(([ms, name]) => clock.setTimeout(() => u['on' + name] && u['on' + name](), ms))
      }
    } });
    p.relay('kicks', { id: 'k', username: 'Luna', amount: 5, message: 'x'.repeat(100) });   // estimate: 9.45 s
    return { p, log, cards: () => p.$('stage').children.length, at: async (ms) => clock.advance(ms - (clock.t - 1.7e12)) };
  }

  await check('alerts: a card being read stays until a slow voice ends, and leaves early when a fast one is done', async () => {
    const slow = speaking([[50, 'start'], [15000, 'end']]);
    await slow.at(14900);
    eq(slow.cards(), 1, 'past the estimate, still reading');
    await slow.at(15100);
    eq(slow.cards(), 0, 'gone when the voice ends');
    const fast = speaking([[50, 'start'], [2000, 'end']]);
    await fast.at(5900);
    eq(fast.cards(), 1, 'never shorter than the alert time');
    await fast.at(6100);
    eq(fast.cards(), 0, 'no wait for the estimate');
    const failed = speaking([[10, 'error']]);
    await failed.at(6100);
    eq(failed.cards(), 0, 'an error counts as done');
  });

  await check('alerts: without voice events the estimate holds; a voice that never ends is stopped after 30 s', async () => {
    const silent = speaking([]);
    await silent.at(9300);
    eq(silent.cards(), 1, 'estimate');
    await silent.at(9600);
    eq(silent.cards(), 0, 'left after the estimate');
    const endless = speaking([[50, 'start']]);
    await endless.at(29900);
    eq([endless.cards(), endless.log.length], [1, 1], 'still up; only the cancel before speaking');
    await endless.at(30100);
    eq([endless.cards(), endless.log.length], [0, 2], 'ceiling reached, voice stopped');
  });

  await check('chat: a ban or a deletion also reaches the messages still waiting for the font', async () => {
    const p = openPage('chat.html', { settings: S(), fonts: { load: () => new Promise(() => {}) } });
    const say = (id, senderId, username) => p.relay('chat', { id, senderId, username, message: 'text ' + id });
    say('m1', '9', 'troll'); say('m2', '8', 'ann'); say('m3', '7', 'bob'); say('m4', '', 'Eve');
    p.relay('ban', { userId: '9', username: 'troll' });
    p.relay('delete', { id: 'm2' });
    p.relay('ban', { username: 'eve' });
    eq(p.$('feed').children.length, 0, 'held');
    await p.clock.advance(1600);
    eq(p.$('feed').children.map((c) => c.textContent), ['bob text m3'], 'shown once the wait is over');
  });
}

async function testDock() {
  section('Pages: dock');

  async function dock(net) {
    const sent = [];
    const fetch = fakeNet((c) => {
      const path = c.url.slice(RELAY.length).replace(/[?&]key=k$/, '');
      if (path === '/health') return HEALTH({});
      sent.push(path);
      return net ? net(path) : { status: 200, body: { ok: true, clients: 1 } };
    }).fetch;
    const p = openPage('dock.html', { settings: S(), fetch });
    await p.clock.advance(50);
    return { p, sent };
  }

  await check('dock: an empty minutes field is refused, 0 is sent', async () => {
    const { p, sent } = await dock();
    for (const bad of ['', '  ', '1.5', '721']) {
      p.$('cd-min').value = bad;
      p.$('cd-start').click();
      await p.clock.advance(50);
      eq([sent.length, p.$('msg').textContent, p.$('msg').className], [0, 'Minutes must be a whole number from 0 to 720.', 'err'], JSON.stringify(bad));
    }
    p.$('cd-min').value = '0';
    p.$('cd-start').click();
    await p.clock.advance(50);
    eq(sent, ['/overlay?target=countdown&minutes=0&title='], 'sent');
  });

  await check('dock: a status check does not free a button whose request still runs', async () => {
    let answer;
    const { p } = await dock(() => new Promise((resolve) => { answer = () => resolve({ status: 200, body: { ok: true, clients: 1 } }); }));
    p.$('skip').click();
    await p.clock.advance(1000);
    p.$('replay').click();
    const first = answer;
    ok(p.$('skip').disabled && p.$('replay').disabled, 'both are off');
    first();
    await p.clock.advance(50);
    ok(p.$('skip').disabled && !p.$('replay').disabled, 'only the answered one is free after the check that follows');
  });

  await check('dock: the reset button looks armed only while it waits for the second press', async () => {
    const { p, sent } = await dock();
    const reset = p.$('st-reset');
    const armed = () => reset.classList.contains('armed');
    reset.click();
    eq([armed(), sent.length], [true, 0], 'first press');
    reset.click();
    await p.clock.advance(50);
    eq([armed(), sent.length], [false, 1], 'second press sends');
    reset.click();
    await p.clock.advance(10000);
    eq([armed(), sent.length], [false, 1], 'left alone it disarms');
  });

  await check('dock: a button keeps the keyboard focus after its request, unless the user moved on', async () => {
    let answer;
    const { p } = await dock(() => new Promise((resolve) => { answer = () => resolve({ status: 200, body: { ok: true, clients: 1 } }); }));
    const skip = p.$('skip');
    skip.focus();
    skip.click();
    ok(skip.disabled && p.document.activeElement !== skip, 'disabled while the request runs');
    await p.clock.advance(10);
    answer();
    await p.clock.advance(50);
    ok(p.document.activeElement === skip, 'focus is back');
    skip.click();
    await p.clock.advance(10);
    p.$('cd-title').focus();
    answer();
    await p.clock.advance(50);
    ok(p.document.activeElement === p.$('cd-title'), 'focus stays where the user put it');
    eq(p.$('pause').attrs['aria-pressed'], undefined, 'the changing label is the only state');
  });
}

async function testPagePreviews() {
  section('Pages: previews');
  const preview = (page, settings) => openPage(page, { search: '?preview=1', settings: S(settings) });

  await check('ticker preview shows the typed announcements, and samples only when there are none', () => {
    eq(preview('ticker.html', { duyuruMetinleri: 'My own line' }).$('line').textContent, 'My own line', 'typed');
    ok(/Follow the channel/.test(preview('ticker.html').$('line').textContent), 'sample');
  });

  await check('countdown preview follows the minutes or the clock time and opens part-way through', () => {
    const fill = (p) => Number(p.$('fill').style['--fill']).toFixed(2);
    const a = preview('countdown.html');
    eq([a.$('time').textContent, fill(a)], ['04:32', '0.91'], 'default 5 minutes');
    const b = preview('countdown.html', { geriSayimDk: 60 });
    eq([b.$('time').textContent, fill(b)], ['54:24', '0.91'], '60 minutes');
    const t = new Date(1.7e12 + 90 * 60000);
    const c = preview('countdown.html', { geriSayimSaat: t.getHours() + ':' + String(t.getMinutes()).padStart(2, '0') });
    ok(/^1:(29|30):\d\d$/.test(c.$('time').textContent), 'time left to the clock: ' + c.$('time').textContent);
    eq(fill(c), '0.91', 'clock fill');
  });

  await check('subscriber and combined previews use the typed subscriber count', () => {
    eq(preview('subscriber-bar.html', { aboneSayisi: 77 }).$('val').textContent, '77', 'subscriber');
    eq(preview('subscriber-bar.html').$('val').textContent, '42', 'sample');
    eq(preview('combined-bar.html', { aboneSayisi: 77 }).$('subRow').querySelector('[data-val]').textContent, '77', 'combined');
  });
}

module.exports = { testPageBars, testPageRelayFrames, testPageSleep, testPageAlerts, testDock, testPagePreviews };
