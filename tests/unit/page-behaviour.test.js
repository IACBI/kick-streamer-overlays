'use strict';
// Overlay pages run as they are, through page-dom.js: what they show for a sequence of relay frames and polls.

const { check, section, eq, ok, fakeNet, RELAY, HEALTH, SUBS_OK } = require('./harness.js');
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

module.exports = { testPageBars };
