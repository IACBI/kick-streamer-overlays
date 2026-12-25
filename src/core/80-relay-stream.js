  // ---- Live chat from the local relay (relay/server.js). ----

  var ES_CLOSED = 2;
  // Event names the relay streams (relay/server.js). Each page acts on the kinds it shows and ignores the rest.
  var RELAY_EVENTS = ['chat', 'ban', 'delete', 'follow', 'sub', 'gift', 'kicks', 'reward', 'live', 'meta', 'control', 'overlay', 'stats'];

  // Relay times are read on this computer's clock: frames with times also carry the relay's `now`, and the difference
  // is what to add to them. 0 for a frame from an older relay. Matters when the relay runs on another machine.
  function clockOffset(ev) {
    var now = ev && ev.now;
    return typeof now === 'number' && isFinite(now) && now > 0 ? Date.now() - now : 0;
  }

  // Chromium opens at most six connections per host name and a stream holds one for good, so a seventh overlay on
  // 127.0.0.1 would hang, along with every other request to the relay. Each page therefore opens its stream on a name
  // of its own, such as chat.localhost, which browsers resolve to this computer. Returns '' for an address that is not
  // plain http on this computer.
  function streamAlias(url) {
    var path = global.location && global.location.pathname;
    if (typeof path !== 'string') return '';
    var name = path.split('/').pop().replace(/\.html?$/i, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40).replace(/^-+|-+$/g, '');
    var out = url.replace(/^http:\/\/(?:127\.0\.0\.1|localhost)(?=[:/]|$)/i, 'http://' + (name || 'overlay') + '.localhost');
    return out === url ? '' : out;
  }

  var ALIAS_FALLBACK_MS = 100;    // the plain address is tried at once, so a relay that refuses the alias costs no time
  var RELAY_WAIT_MS = 3000;       // while the relay is not running: about the browser's own retry pace

  // Server-Sent Events: the relay sends chat, ban, alert and stream frames (RELAY_EVENTS) already in the overlay's shape.
  // h = { onMessage(event), onStatus(status) }. Status: 'connecting', 'open', 'reconnecting', or 'blocked' (see relayBlocked; nothing is tried).
  // A browser retries a dropped stream by itself, but gives up for good after some failures
  // (readyState CLOSED); then we reopen it ourselves with backoff: 1 s, 2 s, ... up to 30 s.
  // Until a stream has opened once, the alias and the plain address take turns: an older relay refuses the alias, and
  // some setups may not resolve it. The one that works is kept.
  function connectRelay(url, h) {
    var es = null, timer = null, stopped = false, attempt = 0;
    var alias = streamAlias(url), address = alias || url, settled = !alias;
    function status(st) { if (h.onStatus) h.onStatus(st); }
    function attach(src) {
      function forward(name) {
        src.addEventListener(name, function (e) {
          var ev; try { ev = JSON.parse(e.data); } catch (err) { return; }
          if (ev && typeof ev === 'object') { ev.kind = name; if (h.onMessage) h.onMessage(ev); }
        });
      }
      RELAY_EVENTS.forEach(forward);
      src.onopen = function () { attempt = 0; settled = true; status('open'); };
      src.onerror = function () {
        status('reconnecting');
        if (!settled && !stopped) {
          var refused = src.readyState === ES_CLOSED;
          src.close();
          address = address === alias ? url : alias;
          if (address === url) reopenIn(ALIAS_FALLBACK_MS);
          else if (refused) retry();
          else reopenIn(RELAY_WAIT_MS);
          return;
        }
        if (src.readyState === ES_CLOSED && !stopped) {
          src.close();
          retry();
        }
      };
    }
    function reopenIn(ms) {
      if (timer === null) timer = setTimeout(function () { timer = null; reopen(); }, ms);
    }
    function retry() {
      if (timer !== null) return;
      var delay = Math.min(30000, 1000 * Math.pow(2, attempt)) * (1 + (Math.random() * 2 - 1) * 0.2);
      attempt += 1;
      reopenIn(Math.min(30000, Math.round(delay)));
    }
    function reopen() {
      if (stopped) return;
      try { es = new global.EventSource(relayUrl(address)); } catch (e) { retry(); return; }
      attach(es);
    }
    if (relayBlocked()) {
      status('blocked');
      return function stop() {};
    }
    status('connecting');
    es = new global.EventSource(relayUrl(address));
    attach(es);
    return function stop() {
      stopped = true;
      if (timer !== null) { clearTimeout(timer); timer = null; }
      if (es) es.close();
    };
  }

