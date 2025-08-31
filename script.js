// Interactive enhancements
let AUDIO_CTX;
function popSound(freq = 440, duration = 0.08) {
  try {
    AUDIO_CTX = AUDIO_CTX || new (window.AudioContext || window.webkitAudioContext)();
    const o = AUDIO_CTX.createOscillator();
    const g = AUDIO_CTX.createGain();
    o.type = 'square';
    o.frequency.value = freq;
    g.gain.value = 0.0001;
    o.connect(g);
    g.connect(AUDIO_CTX.destination);
    const now = AUDIO_CTX.currentTime;
    g.gain.exponentialRampToValueAtTime(0.15, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    o.start(now);
    o.stop(now + duration);
  } catch (_) {}
}
function vibe(ms = 30) { if (navigator.vibrate) try { navigator.vibrate(ms); } catch(_){} }

const ACH_KEY = 'fun_achievements_v1';
function getAch() { try { return JSON.parse(localStorage.getItem(ACH_KEY) || '{}'); } catch { return {}; } }
function setAch(v) { localStorage.setItem(ACH_KEY, JSON.stringify(v)); }
function earn(id, label) {
  const a = getAch();
  if (!a[id]) {
    a[id] = Date.now();
    setAch(a);
    showToast(`Achievement unlocked: ${label}`);
    popSound(520);
    vibe(40);
  }
}

let toastWrap;
function showToast(msg) {
  if (!toastWrap) {
    toastWrap = document.createElement('div');
    toastWrap.className = 'toast-wrap';
    document.body.appendChild(toastWrap);
  }
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  toastWrap.appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2600);
}

function startCountdownThenNavigate(href, seconds = 2) {
  const overlay = document.createElement('div');
  overlay.className = 'countdown-overlay';
  const num = document.createElement('div');
  num.className = 'count-number';
  overlay.appendChild(num);
  document.body.appendChild(overlay);
  vibe(10); popSound(600, 0.06);
  let s = Math.max(1, Math.floor(seconds));
  function tick() {
    num.textContent = s;
    if (s <= 0) {
      overlay.remove();
      document.body.classList.add('fade-out');
      setTimeout(() => { window.location.href = href; }, 180);
      return;
    }
    s -= 1; vibe(8); popSound(360 + s * 60, 0.05);
    setTimeout(tick, 500);
  }
  tick();
}

function setupHoldToConfirm(btn, href, holdMs = 900) {
  const progress = document.createElement('div');
  progress.className = 'hold-progress';
  const fill = document.createElement('div');
  fill.className = 'hold-progress-fill';
  progress.appendChild(fill);
  btn.appendChild(progress);

  let timer = null, start = 0, raf;
  const clear = () => { if (timer) clearTimeout(timer); timer = null; cancelAnimationFrame(raf); fill.style.width = '0%'; };

  const begin = () => {
    start = performance.now();
    const update = () => {
      const pct = Math.min(1, (performance.now() - start) / holdMs);
      fill.style.width = (pct * 100) + '%';
      raf = requestAnimationFrame(update);
    };
    update();
    timer = setTimeout(() => {
      clear();
      earn('hold_master', 'Hold to Confirm');
      startCountdownThenNavigate(href, 1);
    }, holdMs);
  };

  btn.addEventListener('mousedown', begin);
  btn.addEventListener('touchstart', begin, { passive: true });
  ['mouseup','mouseleave','touchend','touchcancel','blur'].forEach(ev => btn.addEventListener(ev, clear));

  // Fallback normal click still works
  btn.addEventListener('click', (e) => {
    const hrefAttr = btn.getAttribute('data-href');
    if (!hrefAttr) return;
    e.preventDefault();
    startCountdownThenNavigate(hrefAttr, 2);
  });
}

function setupDodgeNo(btn) {
  let attempts = 0;
  const maxAttempts = 3;
  function moveAway() {
    if (attempts >= maxAttempts) return;
    attempts++;
    earn('no_escape', 'You cannot say No');
    vibe(20); popSound(300, 0.05);
    const dx = (Math.random() * 240) - 120;
    const dy = (Math.random() * 160) - 80;
    btn.style.transform = `translate(${dx}px, ${dy}px)`;
    btn.style.transition = 'transform 180ms ease';
    setTimeout(() => { btn.style.transform = 'translate(0,0)'; }, 1200);
  }
  btn.addEventListener('mouseenter', moveAway);
  btn.addEventListener('pointerdown', () => attempts = maxAttempts); // allow click after a few dodges
}

function playCatchTheBone(href) {
  const wrap = document.createElement('div');
  wrap.className = 'game-overlay';
  wrap.innerHTML = `
    <div class="game-card">
      <h2>Catch the bone to proceed!</h2>
      <div class="game-area"><div class="bone" role="button" aria-label="Bone">🦴</div></div>
      <div class="game-actions">
        <button class="game-skip nav-button">Skip</button>
      </div>
    </div>`;
  document.body.appendChild(wrap);
  const area = wrap.querySelector('.game-area');
  const bone = wrap.querySelector('.bone');
  const skip = wrap.querySelector('.game-skip');

  let x = 40, y = 40, vx = 2.2, vy = 1.8, anim;
  function frame() {
    const r = area.getBoundingClientRect();
    const bw = 36, bh = 36;
    x += vx; y += vy;
    if (x < 0 || x + bw > r.width) vx *= -1;
    if (y < 0 || y + bh > r.height) vy *= -1;
    bone.style.transform = `translate(${x}px, ${y}px)`;
    anim = requestAnimationFrame(frame);
  }
  frame();

  function success() {
    cancelAnimationFrame(anim);
    earn('bone_catcher', 'Bone Catcher');
    runConfetti(1500); popSound(700, 0.09); vibe(50);
    setTimeout(() => { wrap.remove(); startCountdownThenNavigate(href, 1); }, 600);
  }

  bone.addEventListener('click', success);
  skip.addEventListener('click', () => { wrap.remove(); startCountdownThenNavigate(href, 1); });
}

function initVideoPage() {
  const video = document.querySelector('video');
  if (!video) return;

  const controls = document.createElement('div');
  controls.className = 'video-controls';
  controls.innerHTML = `
    <div class="controls-row">
      <button class="nav-button pip-btn">Picture-in-Picture</button>
      <label class="speed-control">Speed <input type="range" min="0.5" max="2" step="0.1" value="1"> <span class="speed-val">1.0×</span></label>
      <button class="nav-button snapshot-btn">Snapshot</button>
    </div>
    <div class="reactions-row">
      <button class="reaction">🐶</button>
      <button class="reaction">😂</button>
      <button class="reaction">🔥</button>
      <button class="reaction">👏</button>
      <button class="reaction">😍</button>
    </div>`;
  video.insertAdjacentElement('afterend', controls);

  const pipBtn = controls.querySelector('.pip-btn');
  const range = controls.querySelector('input[type="range"]');
  const speedVal = controls.querySelector('.speed-val');
  const snapshotBtn = controls.querySelector('.snapshot-btn');

  pipBtn.addEventListener('click', async () => {
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        if (video.requestPictureInPicture) {
          await video.requestPictureInPicture();
          earn('pip_master', 'PiP Master');
        }
      }
    } catch(_) {}
  });

  range.addEventListener('input', () => {
    video.playbackRate = parseFloat(range.value);
    speedVal.textContent = video.playbackRate.toFixed(1) + '×';
  });

  controls.querySelectorAll('.reaction').forEach(btn => {
    btn.addEventListener('click', () => {
      makeReaction(btn.textContent, video);
      earn('reactor', 'Big Reactions');
    });
  });

  snapshotBtn.addEventListener('click', () => openSnapshotStudio(video));
}

function makeReaction(emoji, anchorEl) {
  const burst = document.createElement('div');
  burst.className = 'floating-emoji';
  burst.textContent = emoji;
  const rect = anchorEl.getBoundingClientRect();
  const x = rect.left + rect.width * (0.2 + Math.random() * 0.6);
  const y = rect.top + rect.height * (0.5 + Math.random() * 0.3);
  burst.style.left = x + 'px';
  burst.style.top = y + 'px';
  document.body.appendChild(burst);
  requestAnimationFrame(() => burst.classList.add('rise'));
  setTimeout(() => burst.remove(), 1500);
  popSound(500, 0.05); vibe(8);
}

function openSnapshotStudio(video) {
  const w = video.videoWidth || 800;
  const h = video.videoHeight || 450;
  const scale = Math.min(1, 900 / Math.max(w, h));
  const cw = Math.round(w * scale), ch = Math.round(h * scale);

  const wrap = document.createElement('div');
  wrap.className = 'snapshot-overlay';
  wrap.innerHTML = `
    <div class="studio">
      <div class="studio-bar">
        <div class="palette">
          <button class="sticker">🐶</button>
          <button class="sticker">✨</button>
          <button class="sticker">😎</button>
          <button class="sticker">❤️</button>
          <button class="sticker">🍖</button>
        </div>
        <div class="studio-actions">
          <button class="nav-button studio-download">Download</button>
          <button class="nav-button studio-close">Close</button>
        </div>
      </div>
      <canvas class="studio-canvas" width="${cw}" height="${ch}"></canvas>
    </div>`;
  document.body.appendChild(wrap);

  const canvas = wrap.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  drawFrame();
  function drawFrame() {
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    stickers.forEach(s => drawSticker(ctx, s));
  }

  const stickers = [];
  let currentEmoji = '🐶';
  wrap.querySelectorAll('.sticker').forEach(b => b.addEventListener('click', () => { currentEmoji = b.textContent; popSound(520, 0.04); }));

  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const s = { emoji: currentEmoji, x, y, size: 48 + Math.random()*16, rot: (Math.random()*0.5)-0.25 };
    stickers.push(s); drawFrame();
  });

  function drawSticker(ctx, s) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.rot);
    ctx.font = `${s.size}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s.emoji, 0, 0);
    ctx.restore();
  }

  wrap.querySelector('.studio-download').addEventListener('click', () => {
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url; a.download = 'doggo-snapshot.png'; a.click();
    earn('shutterbug', 'Snapshot Pro'); popSound(640, 0.06); vibe(20);
  });
  wrap.querySelector('.studio-close').addEventListener('click', () => wrap.remove());
}

// Simple swipe navigation for touch devices
function setupSwipeNavigation(yesHref, noHref) {
  const el = document.querySelector('.container') || document.body;
  let sx = 0, sy = 0, moved = false;
  function onStart(e) {
    const t = e.touches ? e.touches[0] : e;
    sx = t.clientX; sy = t.clientY; moved = false;
  }
  function onMove() { moved = true; }
  function onEnd(e) {
    const t = e.changedTouches ? e.changedTouches[0] : e;
    const dx = t.clientX - sx; const dy = t.clientY - sy;
    if (Math.abs(dx) > 60 && Math.abs(dy) < 50) {
      if (dx > 0 && yesHref) { earn('swiper','Swipe Right'); startCountdownThenNavigate(yesHref, 1); }
      if (dx < 0 && noHref) { startCountdownThenNavigate(noHref, 1); }
    }
  }
  el.addEventListener('touchstart', onStart, { passive: true });
  el.addEventListener('touchmove', onMove, { passive: true });
  el.addEventListener('touchend', onEnd);
}

// Confetti from earlier implementation
function runConfetti(duration = 2000) {
  const canvas = document.createElement('canvas');
  canvas.className = 'confetti-overlay';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  function resize() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
  resize(); window.addEventListener('resize', resize);
  const colors = ['#ff4d4d', '#ffd166', '#06d6a0', '#4cc9f0', '#f72585', '#f0f0f0'];
  const pieces = new Array(180).fill(0).map(() => ({ x: Math.random()*canvas.width, y: -20 - Math.random()*canvas.height, w: 6 + Math.random()*6, h: 8 + Math.random()*10, color: colors[Math.floor(Math.random()*colors.length)], tilt: Math.random()*Math.PI, speed: 1 + Math.random()*3, spin: (Math.random()*0.1) - 0.05 }));
  let start = null;
  function frame(ts) {
    if (!start) start = ts; const elapsed = ts - start; ctx.clearRect(0,0,canvas.width,canvas.height);
    pieces.forEach(p => { p.y += p.speed; p.tilt += p.spin; const x = p.x + Math.sin(p.tilt)*10; ctx.save(); ctx.translate(x,p.y); ctx.rotate(p.tilt); ctx.fillStyle = p.color; ctx.fillRect(-p.w/2,-p.h/2,p.w,p.h); ctx.restore(); if (p.y - p.h > canvas.height) { p.y = -20; p.x = Math.random()*canvas.width; } });
    if (elapsed < duration) requestAnimationFrame(frame); else { canvas.remove(); window.removeEventListener('resize', resize); }
  }
  requestAnimationFrame(frame);
}

// Boot
document.addEventListener('DOMContentLoaded', () => {
  const body = document.body; const page = body.dataset.page || '';
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

  // Navigation enhancements: use countdown
  const navButtons = Array.from(document.querySelectorAll('.nav-button'));
  navButtons.forEach(btn => {
    const href = btn.getAttribute('data-href');
    if (!href) return;
    if (btn.classList.contains('action-yes')) {
      setupHoldToConfirm(btn, href);
    } else {
      btn.addEventListener('click', (e) => { e.preventDefault(); startCountdownThenNavigate(href, 2); });
    }
  });

  // Keyboard shortcuts (desktop only hint)
  document.addEventListener('keydown', (e) => {
    const yes = document.querySelector('.action-yes');
    const no = document.querySelector('.action-no');
    if (e.key === 'y' || e.key === 'Y' || e.key === 'Enter') {
      if (yes) startCountdownThenNavigate(yes.getAttribute('data-href'), 2);
    }
    if (e.key === 'n' || e.key === 'N' || e.key === 'Escape') {
      if (no) startCountdownThenNavigate(no.getAttribute('data-href'), 2);
    }
  });

  // Hints and swipe on choice pages
  if (page === 'index' || page === 'step1' || page === 'step2') {
    const hint = document.createElement('div');
    hint.className = 'hint';
    hint.textContent = isTouch ? 'Tip: swipe right for Yes, left for No — or long‑press Yes' : 'Tip: press Y or N';
    const container = document.querySelector('.container') || document.body;
    container.appendChild(hint);

    if (isTouch) {
      const yesBtn = document.querySelector('.action-yes');
      const noBtn = document.querySelector('.action-no');
      const yesHref = yesBtn ? yesBtn.getAttribute('data-href') : null;
      const noHref = noBtn ? noBtn.getAttribute('data-href') : null;
      setupSwipeNavigation(yesHref, noHref);
      showToast('Swipe → Yes, ← No');
    }
  }

  // Dodge the No button
  const noBtn = document.querySelector('.action-no');
  if (noBtn) setupDodgeNo(noBtn);

  // Mini-game gate on step2 (before video)
  if (page === 'step2') {
    const yesBtn = document.querySelector('.action-yes');
    if (yesBtn) {
      const target = yesBtn.getAttribute('data-href') || 'video.html';
      yesBtn.addEventListener('click', (e) => { e.preventDefault(); playCatchTheBone(target); }, { capture: true });
      yesBtn.addEventListener('mousedown', (e) => e.preventDefault());
      yesBtn.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
    }
  }

  // Video page goodies
  if (page === 'video') {
    setTimeout(() => runConfetti(1200), 300);
    initVideoPage();
  }
});
