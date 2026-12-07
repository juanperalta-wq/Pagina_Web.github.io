(() => {
  const reel = document.querySelector('.featured-reel');
  const cover = reel.querySelector('.disc-art');
  const surface = reel.querySelector('.reel-swipe');
  const demos = [['lumen', 'Lumen'], ['eco', 'Eco Prisma', 'eco-prisma'], ['mosaico', 'Mosaico Solar', 'mosaico-solar']];
  const slides = [
    {id:'demo-neon-drift', title:'Neon Drift', tech:'Unity / Gameplay', page:'./juegos/neon-drift.html', key:'neon', art:'assets/neon-drift/poster.webp'},
    ...demos.map(([key,title,slug = key]) => ({
      id:'arcade-' + key, title, tech:'Web / Puzzle',
      page:'./juegos/' + slug + '.html', key, art:'assets/arcade/' + key + '.png'
    }))
  ];
  let index = 0;
  let drag = null;
  const disc = reel.querySelector('.game-disc');
  const stage = reel.querySelector('.reel-screen');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let busy = false;
  let offset = 0;

  const music = reel.querySelector('audio');
  const volume = reel.querySelector('.reel-volume');
  function updateVolume() {
    music.volume = volume.valueAsNumber / 100;
  }
  updateVolume();
  volume.addEventListener('input', updateVolume);

  function playMusic() {
    if (music.paused) music.play().catch(() => {});
  }
  // Retry on a user gesture if the browser blocks audible autoplay.
  playMusic();
  document.addEventListener('pointerup', playMusic);
  document.addEventListener('keydown', playMusic);
  document.addEventListener('click', playMusic);

  function position(x) {
    const angle = reduced.matches ? 0 : x / stage.clientWidth * 16;
    return 'translateX(' + x + 'px) rotate(' + angle + 'deg)';
  }

  function move(x) {
    offset = x;
    disc.style.transform = position(x);
  }

  async function glide(from, to, duration, easing) {
    move(to);
    if (reduced.matches || from === to) return;
    const animation = disc.animate([{transform:position(from)}, {transform:position(to)}], {duration, easing});
    await animation.finished;
  }

  async function step(direction) {
    if (busy || drag) return;
    busy = true;
    const edge = stage.clientWidth * direction;
    await glide(offset, -edge, 200, 'ease-in');
    index = (index + direction + slides.length) % slides.length;
    const slide = slides[index];
    disc.dataset.cover = slide.key;
    cover.src = slide.art;
    reel.querySelector('.reel-sheet').href = slide.page;
    reel.querySelector('.disc-name').textContent = slide.title;
    reel.querySelector('small').textContent = slide.tech;
    reel.querySelector('.reel-title').textContent = slide.title;
    music.src = 'assets/music/' + slide.id + '.mp3';
    playMusic();
    await glide(edge, 0, 340, 'cubic-bezier(.16,.76,.24,1)');
    busy = false;
  }

  for (const button of reel.querySelectorAll('[data-step]')) {
    button.onclick = () => step(Number(button.dataset.step));
  }

  surface.onpointerdown = event => {
    if (busy || !event.isPrimary || event.button !== 0) return;
    drag = {id:event.pointerId, x:event.clientX, y:event.clientY};
    surface.setPointerCapture(event.pointerId);
  };
  surface.onpointermove = event => {
    if (drag?.id !== event.pointerId) return;
    const limit = stage.clientWidth * .75;
    move(Math.max(-limit, Math.min(limit, event.clientX - drag.x)));
  };

  async function settle() {
    busy = true;
    await glide(offset, 0, 190, 'ease-out');
    busy = false;
  }
  surface.onpointerup = event => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    drag = null;
    if (Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy)) {
      step(dx < 0 ? 1 : -1);
    } else {
      settle();
    }
  };
  surface.onlostpointercapture = surface.onpointercancel = () => {
    if (!drag) return;
    drag = null;
    settle();
  };
})();
