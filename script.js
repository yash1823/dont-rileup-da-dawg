document.addEventListener('DOMContentLoaded', () => {
  const body = document.body;
  const page = body.dataset.page || '';

  // Enhance navigation: click + keyboard
  const navButtons = Array.from(document.querySelectorAll('.nav-button'));
  navButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      const href = btn.getAttribute('data-href');
      if (!href) return;
      body.classList.add('fade-out');
      setTimeout(() => { window.location.href = href; }, 180);
    });
  });

  // Keyboard shortcuts: Enter = primary (yes), Esc = secondary (no)
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const yes = document.querySelector('.action-yes');
      if (yes) yes.click();
    }
    if (e.key === 'Escape') {
      const no = document.querySelector('.action-no');
      if (no) no.click();
    }
  });

  // Fun: confetti on the video page
  if (page === 'video') {
    setTimeout(() => runConfetti(3000), 300);
  }
});

function runConfetti(duration = 2000) {
  const canvas = document.createElement('canvas');
  canvas.className = 'confetti-overlay';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  const colors = ['#ff4d4d', '#ffd166', '#06d6a0', '#4cc9f0', '#f72585', '#f0f0f0'];
  const pieces = new Array(180).fill(0).map(() => ({
    x: Math.random() * canvas.width,
    y: -20 - Math.random() * canvas.height,
    w: 6 + Math.random() * 6,
    h: 8 + Math.random() * 10,
    color: colors[Math.floor(Math.random() * colors.length)],
    tilt: Math.random() * Math.PI,
    speed: 1 + Math.random() * 3,
    spin: (Math.random() * 0.1) - 0.05
  }));

  let start = null;
  function frame(ts) {
    if (!start) start = ts;
    const elapsed = ts - start;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    pieces.forEach(p => {
      p.y += p.speed;
      p.tilt += p.spin;
      const x = p.x + Math.sin(p.tilt) * 10;
      ctx.save();
      ctx.translate(x, p.y);
      ctx.rotate(p.tilt);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w/2, -p.h/2, p.w, p.h);
      ctx.restore();
      if (p.y - p.h > canvas.height) {
        p.y = -20;
        p.x = Math.random() * canvas.width;
      }
    });

    if (elapsed < duration) {
      requestAnimationFrame(frame);
    } else {
      canvas.remove();
      window.removeEventListener('resize', resize);
    }
  }
  requestAnimationFrame(frame);
}
