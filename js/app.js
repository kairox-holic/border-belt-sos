/* Border-Belt SOS: main app logic (SOS, countdown, voice note, offline queue, mesh radar). */
(() => {
  'use strict';

  const I18N = window.I18N || { en: {} };
  const DATA = window.DATA || {};
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  };

  const LS = { queue: 'bb_sos_queue', lang: 'bb_lang', theme: 'bb_theme', demo: 'bb_demo', loc: 'bb_last_loc' };
  const CD_MS = 3000;
  const CIRC = 2 * Math.PI * 88;
  const SK = { queued: 'skSaved', sending: 'skSending', sent: 'skSent', mesh: 'skMesh', delivered: 'skDelivered' };
  const STATUS_ICON = { queued: '⏳', sending: '⏳', sent: '📤', mesh: '🔁', delivered: '✅' };
  const CAT_KEY = { medical: 'catMedical', disaster: 'catDisaster', fire: 'catFire', trapped: 'catTrapped' };
  const CAT_SVG = {
    medical: '<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/></svg>',
    disaster: '<svg viewBox="0 0 24 24"><path d="M2.5 14.5l5.5-7 3.5 4.5 3-3.5 7 6"/><path d="M2.5 19c2 0 2 1.4 4 1.4s2-1.4 4-1.4 2 1.4 4 1.4 2-1.4 4-1.4 2 1.4 3.5 1.4"/></svg>',
    fire: '<svg viewBox="0 0 24 24"><path d="M12 2.5c1 3.2 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3.2 2.2-4.2 0 1.2.8 2.2 1.8 2.2 0-3 .2-5.2 1-8z"/></svg>',
    trapped: '<svg viewBox="0 0 24 24"><path d="M2.5 7.5L21.5 4.5v3.8L2.5 11.5z"/><circle cx="12" cy="15" r="2"/><path d="M7.5 21.5c0-2.8 2-4.6 4.5-4.6s4.5 1.8 4.5 4.6"/></svg>',
  };

  function loadQueue() {
    try { const a = JSON.parse(store.get(LS.queue) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function loadLoc() {
    try { return JSON.parse(store.get(LS.loc) || 'null'); } catch (e) { return null; }
  }

  const state = {
    lang: store.get(LS.lang) || 'en',
    theme: store.get(LS.theme) || ((window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light'),
    demo: store.get(LS.demo) === '1',
    category: 'medical',
    pendingVoice: null,
    pendingText: '',
    alerts: loadQueue(),
    activeId: null,
    gps: loadLoc(),
  };
  if (!I18N[state.lang]) state.lang = 'en';
  if (state.theme !== 'dark' && state.theme !== 'light') state.theme = 'light';
  state.alerts = state.alerts
    .filter((a) => a && a.id)
    .map((a) => { if (a.status === 'sending') a.status = 'queued'; return a; })
    .sort((a, b) => (b.ts || 0) - (a.ts || 0));
  state.activeId = state.alerts[0] ? state.alerts[0].id : null;

  function t(key) {
    const d = I18N[state.lang] || I18N.en;
    return (d && d[key]) || I18N.en[key] || key;
  }
  function catName(cat) { return t(CAT_KEY[cat] || 'catMedical'); }
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ESC[c]); }

  /* ---------- small helpers ---------- */
  function haptic(pattern) { try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (e) {} }

  let actx = null;
  function beep(freq, dur = 0.09, vol = 0.18) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      actx = actx || new AC();
      if (actx.state === 'suspended') actx.resume();
      const o = actx.createOscillator();
      const g = actx.createGain();
      o.type = 'sine';
      o.frequency.value = freq;
      g.gain.setValueAtTime(vol, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur);
      o.connect(g); g.connect(actx.destination);
      o.start(); o.stop(actx.currentTime + dur + 0.02);
    } catch (e) {}
  }

  let toastTimer = 0;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 3200);
  }
  function timeoutSignal(ms) {
    try { if (AbortSignal && typeof AbortSignal.timeout === 'function') return AbortSignal.timeout(ms); } catch (e) {}
    const c = new AbortController();
    setTimeout(() => c.abort(), ms);
    return c.signal;
  }

  /* ---------- queue storage ---------- */
  function getAlert(id) { return state.alerts.find((a) => a.id === id) || null; }
  function persist() {
    let list = state.alerts.slice(0, 40);
    try { store.set(LS.queue, JSON.stringify(list)); }
    catch (e) {
      list = list.map((a) => (a.status === 'delivered' ? Object.assign({}, a, { voice: null }) : a));
      state.alerts = list;
      try { store.set(LS.queue, JSON.stringify(list)); } catch (e2) {}
    }
  }
  function patchAlert(id, patch) {
    const a = getAlert(id);
    if (!a) return null;
    const p = Object.assign({}, patch);
    if (a.status === 'delivered' && p.status && p.status !== 'delivered') delete p.status;
    Object.assign(a, p);
    return a;
  }

  /* ---------- mesh channel (nearby relay / dashboard on same device) ---------- */
  let bc = null;
  try { bc = ('BroadcastChannel' in window) ? new BroadcastChannel('bb-mesh') : null; } catch (e) { bc = null; }
  if (bc) bc.onmessage = (ev) => { const m = ev.data || {}; if (m.type === 'ack' && m.id) markDelivered(m.id); };
  function bcPost(msg) { try { if (bc) bc.postMessage(msg); } catch (e) {} }

  /* ---------- radar ---------- */
  let radar = { state: 'idle', key: 'radarIdle' };
  function setRadar(s, key) { radar = { state: s, key }; renderRadar(); }
  function renderRadar() {
    const card = $('#radarCard');
    if (!card) return;
    card.dataset.state = radar.state;
    $('#radarText').textContent = t(radar.key);
  }

  /* ---------- banner / theme / language ---------- */
  function renderBanner() {
    const offline = state.demo || !navigator.onLine;
    const banner = $('#netBanner');
    banner.classList.toggle('banner-offline', offline);
    banner.classList.toggle('banner-online', !offline);
    $('.banner-ico', banner).textContent = offline ? '📴' : '✅';
    let key = 'onlineBanner';
    if (offline) key = (state.demo && navigator.onLine) ? 'demoBanner' : 'offlineBanner';
    $('#bannerText').textContent = t(key);
  }
  function applyTheme() {
    document.documentElement.dataset.theme = state.theme;
    $('#themeBtn').setAttribute('aria-pressed', state.theme === 'dark' ? 'true' : 'false');
  }
  function applyLang() {
    document.documentElement.lang = state.lang;
    $$('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    $$('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
    $$('.lang-switch button').forEach((b) => {
      const on = b.dataset.lang === state.lang;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    document.title = t('appName') + ' - SOS';
    renderBanner();
    renderRadar();
    if (rec) { setMicRecordingUI(true, rec.latched); } else { $('#micLabel').textContent = t('voiceHold'); renderVoice(); }
    renderGuides();
    refresh();
  }

  /* ---------- categories & tabs ---------- */
  function renderCats() {
    $$('.cat').forEach((b) => b.setAttribute('aria-pressed', b.dataset.cat === state.category ? 'true' : 'false'));
  }
  function selectCategory(cat) {
    if (!CAT_KEY[cat]) return;
    state.category = cat;
    renderCats();
    haptic(25);
  }
  function switchTab(name) {
    if (['sos', 'guides', 'alerts'].indexOf(name) < 0) return;
    $$('.tab').forEach((b) => {
      const on = b.dataset.tab === name;
      b.classList.toggle('active', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    $$('.view').forEach((v) => v.classList.toggle('active', v.id === 'view-' + name));
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  /* ---------- voice note ---------- */
  let rec = null;        // active recording
  let micHeld = false;   // finger or key is still down on the mic button
  let micBusy = false;   // waiting for the microphone permission
  let sr = null;
  let srText = '';

  function pickMime() {
    if (!window.MediaRecorder || typeof MediaRecorder.isTypeSupported !== 'function') return '';
    const list = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'];
    for (const m of list) { try { if (MediaRecorder.isTypeSupported(m)) return m; } catch (e) {} }
    return '';
  }
  function micSupported() {
    return !!(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function' && window.MediaRecorder);
  }
  function micBlockedKey() {
    const h = location.hostname;
    const secure = window.isSecureContext || location.protocol === 'https:' || location.protocol === 'file:' || h === 'localhost' || h === '127.0.0.1' || h === '[::1]';
    return secure ? 'voiceUnsupported' : 'voiceInsecure';
  }
  function renderVoice() {
    const chip = $('#voiceChip');
    const hint = $('#micHint');
    if (!chip) return;
    if (state.pendingVoice) {
      chip.hidden = false;
      $('#voiceChipText').textContent = t('voiceReady') + ' (' + Number(state.pendingVoice.dur || 0).toFixed(1) + ' s)';
      hint.textContent = micBusy ? t('voiceWait') : t('voiceAttached');
    } else {
      chip.hidden = true;
      hint.textContent = micBusy ? t('voiceWait') : t('voiceHint');
    }
  }
  function setMicRecordingUI(on, latched) {
    $('#micBtn').classList.toggle('recording', on);
    $('#micLabel').textContent = t(on ? (latched ? 'voiceTapStop' : 'voiceRecording') : 'voiceHold');
    const hint = $('#micHint');
    if (on && hint) hint.textContent = t('voiceHint');
    const timer = $('#micTimer');
    timer.hidden = !on;
    if (on) timer.textContent = '0.0s';
    else renderVoice();
  }
  function startSpeech() {
    srText = '';
    state.pendingText = '';
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR || state.demo || !navigator.onLine) return;
    try {
      sr = new SR();
      sr.lang = (state.lang === 'hi' || state.lang === 'doi') ? 'hi-IN' : 'en-IN';
      sr.interimResults = true;
      sr.continuous = true;
      sr.onresult = (ev) => {
        let txt = '';
        for (let i = 0; i < ev.results.length; i++) txt += ev.results[i][0].transcript + ' ';
        srText = txt.trim();
      };
      sr.onerror = () => {};
      sr.start();
    } catch (e) { sr = null; }
  }
  function stopSpeech() {
    if (sr) { try { sr.stop(); } catch (e) {} sr = null; }
    if (srText) state.pendingText = srText.slice(0, 300);
    srText = '';
  }
  async function startRecording() {
    if (rec || micBusy) return;
    if (!micSupported()) {
      micHeld = false;
      toast(t(micBlockedKey()));
      renderVoice();
      return;
    }
    micBusy = true;
    renderVoice();
    let stream = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    } catch (err) {
      micBusy = false;
      micHeld = false;
      const name = (err && err.name) || '';
      let key = 'voiceFailed';
      if (name === 'NotAllowedError' || name === 'SecurityError' || name === 'PermissionDeniedError') key = 'voiceDenied';
      else if (name === 'NotFoundError' || name === 'DevicesNotFoundError' || name === 'OverconstrainedError') key = 'voiceNoMic';
      toast(t(key));
      renderVoice();
      return;
    }
    micBusy = false;
    let mr = null;
    try {
      const mime = pickMime();
      mr = mime ? new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 24000 }) : new MediaRecorder(stream);
    } catch (err) { mr = null; }
    if (!mr) {
      try { stream.getTracks().forEach((tr) => tr.stop()); } catch (e) {}
      micHeld = false;
      toast(t('voiceUnsupported'));
      renderVoice();
      return;
    }
    // If the finger left the button while the browser asked for permission,
    // keep recording in tap-to-stop mode so the first use is not lost.
    const latched = !micHeld;
    const chunks = [];
    const mimeType = mr.mimeType || 'audio/webm';
    mr.ondataavailable = (ev) => { if (ev.data && ev.data.size) chunks.push(ev.data); };
    mr.onerror = () => {
      if (!rec || rec.mr !== mr) return;
      rec.failed = true;
      try { if (mr.state !== 'inactive') mr.stop(); else finishRecording([], mimeType); } catch (e) { finishRecording([], mimeType); }
    };
    mr.onstop = () => finishRecording(chunks, mimeType);
    rec = { mr, stream, mime: mimeType, start: Date.now(), timer: 0, autoTimer: 0, stopRequested: false, latched, failed: false };
    try { mr.start(); }
    catch (err) {
      rec = null;
      try { stream.getTracks().forEach((tr) => tr.stop()); } catch (e) {}
      micHeld = false;
      toast(t('voiceUnsupported'));
      renderVoice();
      return;
    }
    setMicRecordingUI(true, latched);
    rec.timer = setInterval(() => {
      if (!rec) return;
      const el = $('#micTimer');
      if (el) el.textContent = (Math.min(5000, Date.now() - rec.start) / 1000).toFixed(1) + 's';
    }, 100);
    rec.autoTimer = setTimeout(() => { if (rec && !rec.stopRequested) stopRecording(); }, 5000);
    startSpeech();
  }
  function stopRecording() {
    if (!rec || rec.stopRequested) return;
    rec.stopRequested = true;
    clearTimeout(rec.autoTimer);
    clearInterval(rec.timer);
    try { if (rec.mr.state !== 'inactive') rec.mr.stop(); else finishRecording([], rec.mime || 'audio/webm'); }
    catch (err) { finishRecording([], rec.mime || 'audio/webm'); }
  }
  function finishRecording(chunks, mime) {
    if (!rec) return;
    const dur = Math.min(5, (Date.now() - rec.start) / 1000);
    const stream = rec.stream;
    const failed = rec.failed;
    clearInterval(rec.timer);
    clearTimeout(rec.autoTimer);
    rec = null;
    micHeld = false;
    try { stream.getTracks().forEach((tr) => tr.stop()); } catch (e) {}
    setMicRecordingUI(false);
    stopSpeech();
    if (failed) { toast(t('voiceFailed')); return; }
    if (chunks.length === 0 || dur < 0.25) { toast(t('voiceTooShort')); return; }
    const blob = new Blob(chunks, { type: mime || 'audio/webm' });
    if (!blob.size) { toast(t('voiceTooShort')); return; }
    const fr = new FileReader();
    fr.onload = () => {
      state.pendingVoice = { data: String(fr.result), mime: blob.type, dur: Math.round(dur * 10) / 10, size: blob.size };
      renderVoice();
      toast(t('voiceReady'));
      haptic(40);
    };
    fr.onerror = () => { toast(t('voiceFailed')); };
    fr.readAsDataURL(blob);
  }
  function endHold() {
    micHeld = false;
    // In tap-to-stop mode (latched), the release does not stop the recording.
    if (rec && !rec.stopRequested && !rec.latched) stopRecording();
  }
  function setupMic() {
    const btn = $('#micBtn');
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try { btn.setPointerCapture(e.pointerId); } catch (err) {}
      micHeld = true;
      if (rec) { stopRecording(); return; }
      startRecording();
    });
    btn.addEventListener('pointerup', endHold);
    btn.addEventListener('pointercancel', endHold);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
    btn.addEventListener('keydown', (e) => {
      if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
        e.preventDefault();
        micHeld = true;
        if (rec) { stopRecording(); return; }
        startRecording();
      }
    });
    btn.addEventListener('keyup', (e) => {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); endHold(); }
    });
  }

  /* ---------- countdown ---------- */
  const cd = { active: false, start: 0, tickTimer: 0, finishTimer: 0, lastNum: 0, slide: { dragging: false, startX: 0, max: 0 } };

  function resetKnob() {
    const knob = $('#slideKnob');
    knob.classList.remove('drag');
    knob.style.transform = 'translateX(0px)';
    cd.slide.dragging = false;
  }
  function setupSlide() {
    const knob = $('#slideKnob');
    const track = $('#slideTrack');
    knob.addEventListener('pointerdown', (e) => {
      if (!cd.active) return;
      e.preventDefault();
      cd.slide.dragging = true;
      cd.slide.startX = e.clientX;
      cd.slide.max = Math.max(40, track.clientWidth - knob.offsetWidth - 8);
      knob.classList.add('drag');
      try { knob.setPointerCapture(e.pointerId); } catch (err) {}
    });
    knob.addEventListener('pointermove', (e) => {
      if (!cd.slide.dragging) return;
      const dx = Math.max(0, Math.min(cd.slide.max, e.clientX - cd.slide.startX));
      knob.style.transform = 'translateX(' + dx + 'px)';
      if (dx >= cd.slide.max * 0.82) { cd.slide.dragging = false; cancelCountdown(); }
    });
    const up = () => { if (cd.slide.dragging) resetKnob(); };
    knob.addEventListener('pointerup', up);
    knob.addEventListener('pointercancel', up);
  }
  function captureLocation() {
    if (!navigator.geolocation) return;
    try {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          state.gps = { lat: pos.coords.latitude, lng: pos.coords.longitude, acc: Math.round(pos.coords.accuracy || 0), ts: Date.now() };
          store.set(LS.loc, JSON.stringify(state.gps));
          refresh();
        },
        () => {},
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
      );
    } catch (e) {}
  }
  function startCountdown() {
    if (cd.active) return;
    cd.active = true;
    cd.start = performance.now();
    cd.lastNum = 4;
    const bar = $('#cdBar');
    bar.style.strokeDasharray = String(CIRC);
    bar.style.strokeDashoffset = '0';
    $('#cdCat').textContent = catName(state.category);
    $('#cdNum').textContent = '3';
    resetKnob();
    $('#countdown').hidden = false;
    try { $('#cdTap').focus({ preventScroll: true }); } catch (e) {}
    haptic([220, 80, 220]);
    beep(880, 0.1);
    captureLocation();
    cd.tickTimer = setInterval(tickCountdown, 50);
    cd.finishTimer = setTimeout(() => { if (cd.active) { closeCountdown(); fireSOS(); } }, CD_MS + 40);
    tickCountdown();
  }
  function tickCountdown() {
    if (!cd.active) return;
    const el = performance.now() - cd.start;
    const rem = Math.max(0, CD_MS - el);
    const frac = 1 - rem / CD_MS;
    $('#cdBar').style.strokeDashoffset = String(CIRC * frac);
    const num = Math.max(1, Math.ceil(rem / 1000));
    if (num !== cd.lastNum) {
      cd.lastNum = num;
      $('#cdNum').textContent = String(num);
      beep(880, 0.08);
      haptic(70);
    }
    if (rem <= 0) { closeCountdown(); fireSOS(); }
  }
  function closeCountdown() {
    if (!cd.active && $('#countdown').hidden) return;
    cd.active = false;
    clearInterval(cd.tickTimer);
    clearTimeout(cd.finishTimer);
    $('#countdown').hidden = true;
    resetKnob();
  }
  function cancelCountdown() {
    if (!cd.active) return;
    closeCountdown();
    beep(200, 0.16);
    haptic([40, 40, 40]);
    toast(t('countdownCancelled'));
  }

  /* ---------- SOS alert lifecycle ---------- */
  function fireSOS() {
    haptic([280, 110, 280]);
    const loc = state.gps;
    const offline = state.demo || !navigator.onLine;
    const alert = {
      id: 'SOS-' + Date.now().toString(36).toUpperCase(),
      cat: state.category,
      ts: Date.now(),
      lat: (loc && typeof loc.lat === 'number') ? loc.lat : null,
      lng: (loc && typeof loc.lng === 'number') ? loc.lng : null,
      acc: (loc && typeof loc.acc === 'number') ? loc.acc : null,
      locTs: (loc && loc.ts) ? loc.ts : null,
      voice: state.pendingVoice || null,
      text: state.pendingText || '',
      status: 'queued',
      hops: 0,
      via: offline ? 'mesh' : 'internet',
      lang: state.lang,
    };
    state.pendingVoice = null;
    state.pendingText = '';
    renderVoice();
    state.alerts.unshift(alert);
    if (state.alerts.length > 40) state.alerts.length = 40;
    state.activeId = alert.id;
    persist();
    refresh();
    sendNow(alert.id);
    try {
      if (window.innerWidth < 1000) $('#radarCard').scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (e) {}
  }

  async function sendOnline(id) {
    const a = getAlert(id);
    if (!a || a.status === 'delivered') return true;
    if (state.demo || !navigator.onLine) return false;
    patchAlert(id, { status: 'sending' });
    persist();
    refresh();
    try {
      const res = await fetch('./api/sos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(getAlert(id)),
        signal: timeoutSignal(6000),
      });
      if (!res.ok) throw new Error('status ' + res.status);
      patchAlert(id, { status: 'sent', via: 'internet', sentAt: Date.now(), hops: 0 });
      persist();
      refresh();
      bcPost({ type: 'sos', alert: Object.assign({}, getAlert(id)) });
      return true;
    } catch (err) {
      patchAlert(id, { status: 'queued', via: 'internet' });
      persist();
      refresh();
      return false;
    }
  }

  let meshTimers = [];
  function clearMeshTimers() { meshTimers.forEach((tm) => clearTimeout(tm)); meshTimers = []; }

  function runMeshRelay(id) {
    const a = getAlert(id);
    if (!a || a.status === 'delivered') return;
    clearMeshTimers();
    patchAlert(id, { status: 'queued', via: 'mesh' });
    persist();
    refresh();
    setRadar('scanning', 'radarScanning');
    meshTimers.push(setTimeout(() => {
      const b = getAlert(id);
      if (!b || b.status === 'delivered') return;
      setRadar('found', 'radarFoundOne');
    }, 800));
    meshTimers.push(setTimeout(() => {
      const b = getAlert(id);
      if (!b || b.status === 'delivered') return;
      setRadar('found', 'radarFoundTwo');
    }, 1800));
    meshTimers.push(setTimeout(() => {
      const b = getAlert(id);
      if (!b || b.status === 'delivered') return;
      patchAlert(id, { status: 'mesh', hops: 1, via: 'mesh', meshAt: Date.now() });
      persist();
      refresh();
      bcPost({ type: 'sos', alert: Object.assign({}, getAlert(id)) });
      const c = getAlert(id);
      if (c && c.status !== 'delivered') setRadar('relay', 'radarRelaying');
    }, 2800));
    meshTimers.push(setTimeout(() => {
      const c = getAlert(id);
      if (c && c.status === 'mesh') setRadar('found', 'radarFoundTwo');
    }, 4400));
  }

  function markDelivered(id) {
    const a = getAlert(id);
    if (!a || a.status === 'delivered') return;
    patchAlert(id, { status: 'delivered', ackTs: Date.now(), hops: a.hops || (a.via === 'mesh' ? 1 : 0) });
    persist();
    setRadar('done', 'radarDelivered');
    beep(1320, 0.12);
    setTimeout(() => beep(1760, 0.16), 140);
    haptic([80, 60, 160]);
    refresh();
  }

  async function sendNow(id) {
    const a = getAlert(id);
    if (!a || a.status === 'delivered') return;
    if (state.demo || !navigator.onLine) { runMeshRelay(id); return; }
    setRadar('scanning', 'radarOnline');
    const ok = await sendOnline(id);
    if (!ok) { runMeshRelay(id); return; }
    const cur = getAlert(id);
    if (cur && cur.status === 'sent') setRadar('idle', 'radarIdle');
  }

  async function retryAll() {
    const pending = state.alerts.filter((a) => a.status !== 'delivered' && a.status !== 'sending');
    if (!pending.length) { toast(t('noAlerts')); return; }
    if (state.demo || !navigator.onLine) { runMeshRelay(pending[0].id); return; }
    setRadar('scanning', 'radarOnline');
    let any = false;
    for (const a of pending) { if (await sendOnline(a.id)) any = true; }
    if (!any) runMeshRelay(pending[0].id);
    else setRadar('idle', 'radarIdle');
  }

  let syncBusy = false;
  async function syncLoop() {
    if (syncBusy || state.demo || !navigator.onLine || typeof fetch !== 'function') return;
    syncBusy = true;
    try {
      let health = false;
      try {
        const h = await fetch('./api/health', { cache: 'no-store', signal: timeoutSignal(3500) });
        health = h.ok;
      } catch (e) { health = false; }
      if (!health) return;
      const pending = state.alerts.filter((a) => a.status === 'queued' || a.status === 'mesh');
      for (const a of pending) { await sendOnline(a.id); }
      try {
        const r = await fetch('./api/alerts', { cache: 'no-store', signal: timeoutSignal(4000) });
        if (r.ok) {
          const d = await r.json();
          (d.alerts || []).forEach((sa) => { if (sa && sa.id && sa.status === 'delivered') markDelivered(sa.id); });
        }
      } catch (e) {}
    } finally {
      syncBusy = false;
    }
  }

  function deleteAlert(id) {
    state.alerts = state.alerts.filter((a) => a.id !== id);
    if (state.activeId === id) state.activeId = state.alerts[0] ? state.alerts[0].id : null;
    persist();
    refresh();
  }
  function clearDelivered() {
    const before = state.alerts.length;
    state.alerts = state.alerts.filter((a) => a.status !== 'delivered');
    if (state.activeId && !getAlert(state.activeId)) state.activeId = state.alerts[0] ? state.alerts[0].id : null;
    persist();
    refresh();
    if (before !== state.alerts.length) toast(t('clearDone'));
  }

  /* ---------- rendering: alerts ---------- */
  function locale() { return state.lang === 'en' ? 'en-IN' : 'hi-IN'; }
  function fmtTime(ts) {
    try { return new Date(ts).toLocaleString(locale(), { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); }
    catch (e) { return new Date(ts).toLocaleString(); }
  }
  function locText(a) {
    if (a.lat != null && a.lng != null) return a.lat.toFixed(5) + ', ' + a.lng.toFixed(5) + ' (±' + (a.acc || 0) + ' m)';
    return t('locUnknown') + ' · ' + t('areaFallback');
  }
  function badgeHTML(a) {
    const st = SK[a.status] ? a.status : 'queued';
    return '<span class="badge badge-' + st + '">' + STATUS_ICON[st] + ' ' + esc(t(SK[st])) + '</span>';
  }
  function metaHTML(a) {
    return '<dl class="meta">' +
      '<div><dt>' + esc(t('location')) + '</dt><dd>' + esc(locText(a)) + '</dd></div>' +
      '<div><dt>' + esc(t('time')) + '</dt><dd>' + esc(fmtTime(a.ts)) + '</dd></div>' +
      '<div><dt>' + esc(t('meshHops')) + '</dt><dd>' + esc(String(a.hops || 0)) + '</dd></div>' +
      '</dl>';
  }
  function voiceHTML(a) {
    let html = '';
    if (a.voice && a.voice.data) {
      html += '<div class="voice-row"><div class="voice-cap">🎤 ' + esc(t('voiceNote')) + ' (' + esc(String(a.voice.dur || '?')) + ' s)</div>' +
        '<audio controls preload="metadata" src="' + esc(a.voice.data) + '"></audio></div>';
    }
    if (a.text) html += '<p class="voice-text">“' + esc(a.text) + '”</p>';
    return html;
  }
  function renderActive() {
    const card = $('#activeCard');
    if (!card) return;
    let a = state.activeId ? getAlert(state.activeId) : null;
    if (!a) a = state.alerts[0] || null;
    const title = '<h2 class="card-title">' + esc(t('activeTitle')) + '</h2>';
    if (!a) {
      card.innerHTML = title + '<div class="empty"><div class="big" aria-hidden="true">🛟</div>' + esc(t('noAlerts')) + '</div>';
      return;
    }
    let hint = '';
    if (a.status === 'queued' || a.status === 'sent' || a.status === 'mesh') {
      hint = '<p class="active-hint">💻 ' + esc(t('activeHint')) + '</p>';
    }
    card.innerHTML = title +
      '<div class="alert-head"><span class="cat-round" data-cat="' + esc(a.cat) + '" aria-hidden="true">' + (CAT_SVG[a.cat] || '') + '</span>' +
      '<span class="alert-cat">' + esc(catName(a.cat)) + '</span>' + badgeHTML(a) + '</div>' +
      metaHTML(a) + voiceHTML(a) + hint;
  }
  function renderAlerts() {
    const list = $('#alertList');
    if (!list) return;
    if (!state.alerts.length) {
      list.innerHTML = '<div class="card empty"><div class="big" aria-hidden="true">📭</div>' + esc(t('noAlerts')) + '</div>';
      return;
    }
    list.innerHTML = state.alerts.map((a) => {
      const done = a.status === 'delivered';
      const btn = done
        ? '<button type="button" class="btn btn-sm" data-action="delete" data-id="' + esc(a.id) + '">🗑️ ' + esc(t('voiceDelete')) + '</button>'
        : '<button type="button" class="btn btn-sm" data-action="retry" data-id="' + esc(a.id) + '">📤 ' + esc(t('retryNow')) + '</button>';
      return '<article class="alert-card">' +
        '<div class="alert-head"><span class="cat-round" data-cat="' + esc(a.cat) + '" aria-hidden="true">' + (CAT_SVG[a.cat] || '') + '</span>' +
        '<span class="alert-cat">' + esc(catName(a.cat)) + '</span>' + badgeHTML(a) + '</div>' +
        '<p class="alert-id">' + esc(a.id) + '</p>' + metaHTML(a) + voiceHTML(a) +
        '<div class="alert-actions-row">' + btn + '</div></article>';
    }).join('');
  }
  function updateBadge() {
    const n = state.alerts.filter((a) => a.status !== 'delivered').length;
    const b = $('#alertBadge');
    if (!b) return;
    b.hidden = n === 0;
    b.textContent = String(n);
  }
  function refresh() { renderActive(); renderAlerts(); updateBadge(); }

  /* ---------- rendering: guides ---------- */
  function renderGuides() {
    const lang = state.lang;
    const aidGrid = $('#aidGrid');
    if (!aidGrid) return;
    aidGrid.innerHTML = (DATA.firstAid || []).map((c, i) => {
      const steps = (c.steps && (c.steps[lang] || c.steps.en)) || [];
      return '<details class="aid-card"' + (i === 0 ? ' open' : '') + '>' +
        '<summary><span class="aid-ico" aria-hidden="true">' + c.icon + '</span>' +
        '<span class="aid-name">' + esc((c.title[lang] || c.title.en)) + '</span>' +
        '<span class="chev" aria-hidden="true">▾</span></summary>' +
        '<ol class="steps">' + steps.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ol></details>';
    }).join('');
    $('#helplineList').innerHTML = (DATA.helplines || []).map((h) =>
      '<a class="row" href="tel:' + esc(h.num) + '">' +
      '<span class="row-ico" aria-hidden="true">' + h.icon + '</span>' +
      '<span class="row-main"><strong>' + esc(h.name[lang] || h.name.en) + '</strong><small>' + esc(h.note[lang] || h.note.en) + '</small></span>' +
      '<span class="call-pill"><span class="call-num">' + esc(h.num) + '</span><span class="call-word">' + esc(t('callNow')) + '</span></span></a>'
    ).join('');
    $('#districtList').innerHTML = (DATA.districts || []).map((d) =>
      '<section class="card district"><h2 class="card-title">📍 ' + esc(d.name[lang] || d.name.en) + '</h2>' +
      d.places.map((p) =>
        '<a class="row" href="tel:' + esc(p.phone) + '">' +
        '<span class="row-ico" aria-hidden="true">' + p.icon + '</span>' +
        '<span class="row-main"><strong>' + esc(p.name) + '</strong><small>' + esc(t('kind' + p.kind)) + '</small></span>' +
        '<span class="call-pill"><span class="call-num">' + esc(p.phone) + '</span><span class="call-word">' + esc(t('callNow')) + '</span></span></a>'
      ).join('') + '</section>'
    ).join('');
    const tips = DATA.shelterTips ? (DATA.shelterTips[lang] || DATA.shelterTips.en) : [];
    $('#shelterSteps').innerHTML = tips.map((s) => '<li>' + esc(s) + '</li>').join('');
  }

  /* ---------- setup ---------- */
  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    const local = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (location.protocol !== 'https:' && !local) return;
    window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
  }

  function setupEvents() {
    $('#sosBtn').addEventListener('click', startCountdown);
    $$('.cat').forEach((b) => b.addEventListener('click', () => selectCategory(b.dataset.cat)));
    $('#themeBtn').addEventListener('click', () => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      store.set(LS.theme, state.theme);
      applyTheme();
    });
    $('#demoToggle').addEventListener('change', (e) => {
      state.demo = !!e.target.checked;
      store.set(LS.demo, state.demo ? '1' : '0');
      renderBanner();
      if (!state.alerts.some((a) => a.status !== 'delivered')) setRadar('idle', 'radarIdle');
      toast(t(state.demo ? 'demoOn' : 'demoOff'));
    });
    $$('.lang-switch button').forEach((b) => b.addEventListener('click', () => {
      if (!I18N[b.dataset.lang] || state.lang === b.dataset.lang) return;
      state.lang = b.dataset.lang;
      store.set(LS.lang, state.lang);
      applyLang();
    }));
    $$('.tab').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));
    $('#cdTap').addEventListener('click', cancelCountdown);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && cd.active) cancelCountdown(); });
    setupSlide();
    setupMic();
    $('#voiceRemove').addEventListener('click', () => { state.pendingVoice = null; state.pendingText = ''; renderVoice(); });
    $('#retryBtn').addEventListener('click', retryAll);
    $('#clearBtn').addEventListener('click', clearDelivered);
    $('#alertList').addEventListener('click', (e) => {
      const btn = e.target.closest ? e.target.closest('button[data-action]') : null;
      if (!btn) return;
      const id = btn.dataset.id;
      if (btn.dataset.action === 'retry') sendNow(id);
      if (btn.dataset.action === 'delete') deleteAlert(id);
    });
    window.addEventListener('online', () => { renderBanner(); syncLoop(); });
    window.addEventListener('offline', renderBanner);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { renderBanner(); syncLoop(); } });
  }

  function init() {
    $('#demoToggle').checked = state.demo;
    applyTheme();
    applyLang();
    renderCats();
    setupEvents();
    registerSW();
    syncLoop();
    window.setInterval(syncLoop, 7000);
  }

  init();
})();
