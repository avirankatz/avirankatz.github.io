const hebrew = document.documentElement.lang === 'he';
const controls = document.querySelector('.controls');
const theme = controls.querySelector('.theme');
const sky = document.querySelector('meta[name="theme-color"]');
const cat = document.querySelector('.cat');
const motion = matchMedia('(prefers-reduced-motion: no-preference)');

controls.hidden = cat.hidden = false;

function setTheme(night) {
  document.documentElement.classList.toggle('night', night);
  requestAnimationFrame(() => {
    sky.content = getComputedStyle(document.documentElement).getPropertyValue('--sky').trim();
  });
  theme.title = night ? (hebrew ? 'מעבר למצב יום' : 'Switch to day') : (hebrew ? 'מעבר למצב לילה' : 'Switch to night');
  theme.setAttribute('aria-label', theme.title);
}

function followSystemTheme() {
  setTheme(systemTheme.matches);
}

followSystemTheme();
systemTheme.addEventListener('change', followSystemTheme);
theme.addEventListener('click', () => {
  systemTheme.removeEventListener('change', followSystemTheme);
  setTheme(!document.documentElement.classList.contains('night'));
});

cat.addEventListener('click', () => {
  const heart = cat.querySelector('svg');
  const frames = motion.matches
    ? [{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 -140%' }]
    : [{ opacity: 1 }, { opacity: 0 }];
  heart.animate(frames, { duration: 1000, easing: 'ease-in' });
});

const slot = controls.querySelector('.music');
const player = slot.querySelector('button');
const status = slot.querySelector('[role="status"]');
const bars = slot.querySelectorAll('i');
const audio = new Audio();
audio.preload = 'none';
audio.src = '/morning-brew.mp3';
let context, analyser, frequencies, frame;

function visualize() {
  cancelAnimationFrame(frame);
  if (!analyser || audio.paused || document.hidden || !motion.matches) {
    bars.forEach(bar => bar.style.removeProperty('scale'));
    return;
  }
  analyser.getByteFrequencyData(frequencies);
  const bands = [60, 150, 300, 600, 1000, 1800];
  const binWidth = context.sampleRate / analyser.fftSize;
  bars.forEach((bar, index) => {
    const start = Math.floor(bands[index] / binWidth);
    const end = Math.ceil(bands[index + 1] / binWidth);
    let energy = 0;
    for (let bin = start; bin < end; bin++) energy += frequencies[bin];
    bar.style.scale = `1 ${0.15 + 0.85 * energy / (end - start) / 255}`;
  });
  frame = requestAnimationFrame(visualize);
}

function syncPlayer() {
  const playing = !audio.paused && !audio.ended;
  if (playing) slot.classList.add('active');
  slot.classList.toggle('playing', playing);
  player.title = playing ? (hebrew ? 'השהיית Morning Brew' : 'Pause Morning Brew') : (hebrew ? 'נגינת Morning Brew' : 'Play Morning Brew');
  player.setAttribute('aria-label', player.title);
  visualize();
}

player.addEventListener('click', async () => {
  if (!audio.paused) {
    audio.pause();
    return;
  }
  status.textContent = '';
  if (audio.error) audio.load();
  try {
    // Local file previews can play audio but can't route it through Web Audio.
    if (!context && window.AudioContext && location.protocol !== 'file:') {
      context = new AudioContext();
      analyser = context.createAnalyser();
      analyser.smoothingTimeConstant = 0.65;
      frequencies = new Uint8Array(analyser.frequencyBinCount);
      context.createMediaElementSource(audio).connect(analyser).connect(context.destination);
    }
    if (context?.state === 'suspended') await context.resume();
    await audio.play();
  } catch (error) {
    if (error.name !== 'AbortError') status.textContent = (hebrew ? 'הנגינה נכשלה. נסו שוב.' : 'Audio couldn’t play. Try again.');
  }
});

for (const event of ['playing', 'pause', 'ended']) audio.addEventListener(event, syncPlayer);
audio.addEventListener('error', () => {
  status.textContent = (hebrew ? 'טעינת המוזיקה נכשלה. נסו שוב מאוחר יותר.' : 'Audio couldn’t load. Try again later.');
  audio.pause();
});
document.addEventListener('visibilitychange', visualize);
motion.addEventListener('change', visualize);
new IntersectionObserver(([entry]) => {
  slot.classList.toggle('away', !entry.isIntersecting);
}).observe(slot);
