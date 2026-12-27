/* Rescue Command Dashboard: receives SOS alerts from the mesh channel, local queue and relay server. */
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ESC[c]);
  const CAT = {
    medical: { emoji: '⛑️', name: 'Medical' },
    disaster: { emoji: '🌊', name: 'Landslide / Flood' },
    fire: { emoji: '🔥', name: 'Security / Fire' },
    trapped: { emoji: '🧱', name: 'Trapped' },
  };

  const alerts = new Map();
  const acked = new Set();
  let bc = null;
  try { bc = ('BroadcastChannel' in window) ? new BroadcastChannel('bb-mesh') : null; } catch (e) { bc = null; }
  let sseOk = false;
  let pollOk = false;

  function fmtTime(ts) {
    try { return new Date(ts).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }); }
    catch (e) { return ''; }
  }
  function fmtShort(ts) {
    try { return new Date(ts).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }); }
    catch (e) { return ''; }
  }

  function updateLocalQueue(a) {
    try {
      const q = JSON.parse(localStorage.getItem('bb_sos_queue') || '[]');
      if (!Array.isArray(q)) return;
      let changed = false;
      q.forEach((x) => {
        if (x && x.id === a.id && x.status !== 'delivered') {
          x.status = 'delivered';
          x.ackTs = a.ackTs;
          x.hops = x.hops || a.hops || 0;
          changed = true;
        }
      });
      if (changed) localStorage.setItem('bb_sos_queue', JSON.stringify(q));
    } catch (e) {}
  }

  function ackAlert(a) {
    a.status = 'delivered';
    a.ackTs = a.ackTs || Date.now();
    if (!acked.has(a.id)) {
      acked.add(a.id);
      try { if (bc) bc.postMessage({ type: 'ack', id: a.id }); } catch (e) {}
      fetch('./api/ack', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: a.id }),
      }).catch(() => {});
      updateLocalQueue(a);
    }
    render();
  }

  function ingest(raw) {
    if (!raw || !raw.id) return;
    const existing = alerts.get(raw.id);
    if (existing && existing.status === 'delivered' && raw.status !== 'delivered') {
      if (raw.voice && !existing.voice) existing.voice = raw.voice;
      return;
    }
    const rec = Object.assign({}, existing || {}, raw);
    alerts.set(raw.id, rec);
    if (rec.status !== 'delivered') {
      ackAlert(rec);
    } else {
      acked.add(rec.id);
      render();
    }
  }

  function loadLocal() {
    try {
      const q = JSON.parse(localStorage.getItem('bb_sos_queue') || '[]');
      if (Array.isArray(q)) q.forEach((a) => ingest(a));
    } catch (e) {}
  }

  function setLive() {
    const pill = $('#livePill');
    const offline = !navigator.onLine;
    if (offline) {
      pill.textContent = '● OFFLINE · LOCAL ONLY';
      pill.className = 'pill local';
    } else if (sseOk || pollOk) {
      pill.textContent = '● LIVE · RELAY SERVER';
      pill.className = 'pill on';
    } else {
      pill.textContent = '● LIVE · THIS DEVICE';
      pill.className = 'pill on';
    }
  }

  function render() {
    const list = Array.from(alerts.values()).sort((a, b) => (b.ts || 0) - (a.ts || 0));
    const total = list.length;
    const mesh = list.filter((a) => (a.hops || 0) > 0).length;
    const voice = list.filter((a) => a.voice && a.voice.data).length;
    const last = list.length ? list[0].ts : null;
    $('#statTotal').textContent = String(total);
    $('#statMesh').textContent = String(mesh);
    $('#statVoice').textContent = String(voice);
    $('#statLast').textContent = last ? fmtShort(last) : '--:--';
    document.title = (total ? '(' + total + ') ' : '') + 'Rescue Command Dashboard';

    const box = $('#dList');
    if (!list.length) {
      box.innerHTML = '<div class="d-empty"><div class="radar-mini" aria-hidden="true"></div>' +
        '<div class="big" aria-hidden="true">📡</div><br>Waiting for SOS alerts...<br>' +
        'Open the SOS app in another tab, turn on <strong>Demo</strong>, and press the red SOS button.</div>';
      return;
    }
    const now = Date.now();
    box.innerHTML = list.map((a) => {
      const c = CAT[a.cat] || CAT.medical;
      const hasLoc = a.lat != null && a.lng != null;
      const locTxt = hasLoc ? a.lat.toFixed(5) + ', ' + a.lng.toFixed(5) : 'GPS not available (Poonch - Rajouri belt)';
      const mapBtn = hasLoc
        ? '<a class="d-map" target="_blank" rel="noopener" href="https://www.openstreetmap.org/?mlat=' + encodeURIComponent(a.lat) + '&amp;mlon=' + encodeURIComponent(a.lng) + '#map=15/' + encodeURIComponent(a.lat) + '/' + encodeURIComponent(a.lng) + '">🗺️ Open location map</a>'
        : '';
      const voice = (a.voice && a.voice.data)
        ? '<audio controls preload="metadata" src="' + esc(a.voice.data) + '"></audio>'
        : '';
      const text = a.text ? '<p class="d-text">🎤 Voice-to-text: “' + esc(a.text) + '”</p>' : '';
      const fresh = (a.ackTs && now - a.ackTs < 3000) ? ' fresh' : '';
      return '<article class="d-card' + fresh + '">' +
        '<div class="d-head">' +
          '<span class="d-ico" aria-hidden="true">' + c.emoji + '</span>' +
          '<div class="d-title"><strong>' + esc(c.name) + '</strong><small>' + esc(a.id) + ' · ' + esc(fmtTime(a.ts)) + '</small></div>' +
          '<span class="tag ' + ((a.hops || 0) > 0 ? 'tag-mesh' : 'tag-net') + '">' + ((a.hops || 0) > 0 ? '🔁 VIA MESH RELAY' : '🌐 VIA INTERNET') + '</span>' +
          '<span class="tag tag-ok">✅ DELIVERED</span>' +
        '</div>' +
        '<div class="d-grid">' +
          '<div class="d-cell"><label>GPS Location</label><span>' + esc(locTxt) + '</span></div>' +
          '<div class="d-cell"><label>Accuracy</label><span>' + (a.acc != null ? '±' + esc(String(a.acc)) + ' m' : 'n/a') + '</span></div>' +
          '<div class="d-cell"><label>Mesh Hops</label><span>' + esc(String(a.hops || 0)) + '</span></div>' +
          '<div class="d-cell"><label>Delivered To Desk</label><span>' + esc(fmtTime(a.ackTs || a.ts)) + '</span></div>' +
        '</div>' +
        voice + text + mapBtn +
        '<div class="d-ack">Ack sent back to sender' + (a.voice && a.voice.dur ? ' · Voice note ' + esc(String(a.voice.dur)) + ' s' : '') + '</div>' +
      '</article>';
    }).join('');
  }

  function connectSSE() {
    if (!('EventSource' in window) || location.protocol === 'file:') return;
    let es;
    try { es = new EventSource('./api/events'); } catch (e) { return; }
    es.onopen = () => { sseOk = true; setLive(); };
    es.onmessage = (ev) => {
      let m;
      try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (m.type === 'hello' && Array.isArray(m.alerts)) m.alerts.forEach((a) => ingest(a));
      else if (m.type === 'sos' && m.alert) ingest(m.alert);
    };
    es.onerror = () => {
      sseOk = false;
      setLive();
      try { es.close(); } catch (e) {}
      setTimeout(connectSSE, 15000);
    };
  }

  async function poll() {
    if (!navigator.onLine) { pollOk = false; setLive(); return; }
    try {
      const r = await fetch('./api/alerts', { cache: 'no-store' });
      if (r.ok) {
        const d = await r.json();
        (d.alerts || []).forEach((a) => ingest(a));
        pollOk = true;
      } else {
        pollOk = false;
      }
    } catch (e) {
      pollOk = false;
    }
    setLive();
  }

  if (bc) {
    bc.onmessage = (ev) => {
      const m = ev.data || {};
      if (m.type === 'sos' && m.alert) ingest(m.alert);
    };
  }
  window.addEventListener('online', () => { setLive(); poll(); });
  window.addEventListener('offline', setLive);
  window.addEventListener('storage', (ev) => {
    if (ev.key === 'bb_sos_queue') loadLocal();
  });

  function tickClock() {
    const el = $('#clock');
    if (el) el.textContent = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }
  function boot() {
    tickClock();
    setInterval(tickClock, 1000);
    loadLocal();
    render();
    setLive();
    connectSSE();
    poll();
    setInterval(poll, 4000);
    // Re-render once so freshly acked cards animate.
    setTimeout(render, 3200);
  }
  boot();
})();
