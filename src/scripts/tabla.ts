import { STROKES, TEENTAAL, type Stroke } from '../lib/tabla';

/** Every sound is synthesised here. No recordings are loaded. */
const root = document.getElementById('tabla')!;
const beats = [...root.querySelectorAll<HTMLElement>('[data-beat]')];
const play = root.querySelector<HTMLButtonElement>('[data-play]')!;
const BEAT = 0.46;
let audio: AudioContext | undefined;
let out: AudioNode;
let noise: AudioBuffer;
let timers: number[] = [];
let bus: GainNode | undefined;

function start() {
  if (!audio) {
    audio = new AudioContext();
    const limit = audio.createDynamicsCompressor();
    limit.connect(audio.destination);
    out = limit;
    noise = audio.createBuffer(1, audio.sampleRate * 0.1, audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (audio.state === 'suspended') void audio.resume();
  return audio;
}

function tone(ctx: AudioContext, to: AudioNode, at: number, hz: number, level: number, decay: number, glide?: [number, number]) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.frequency.setValueAtTime(hz, at);
  if (glide) osc.frequency.exponentialRampToValueAtTime(glide[0], at + glide[1]);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(level, at + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + decay);
  osc.connect(gain).connect(to);
  osc.start(at);
  osc.stop(at + decay + 0.02);
}

function tap(ctx: AudioContext, to: AudioNode, at: number, hz: number, level: number, decay: number) {
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  source.buffer = noise;
  filter.type = 'bandpass';
  filter.frequency.value = hz;
  gain.gain.setValueAtTime(level, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + decay);
  source.connect(filter).connect(gain).connect(to);
  source.start(at);
  source.stop(at + decay);
}

/** The loaded centre of a tabla head gives it near-harmonic overtones, so each stroke is a few whole-number partials. */
const voices: Record<Stroke, (ctx: AudioContext, to: AudioNode, at: number) => void> = {
  na: (c, to, t) => {
    [[2, 0.3, 0.42], [3, 0.24, 0.5], [4, 0.1, 0.3], [5, 0.06, 0.2]].forEach(([n, l, d]) => tone(c, to, t, 293 * n, l, d));
    tap(c, to, t, 2600, 0.5, 0.03);
  },
  tin: (c, to, t) => {
    [[1, 0.36, 0.75], [2, 0.16, 0.6], [3, 0.05, 0.35]].forEach(([n, l, d]) => tone(c, to, t, 293 * n, l, d));
    tap(c, to, t, 1500, 0.25, 0.025);
  },
  ge: (c, to, t) => {
    tone(c, to, t, 92, 0.75, 0.62, [128, 0.22]);
    tone(c, to, t, 184, 0.2, 0.3, [250, 0.22]);
    tap(c, to, t, 320, 0.4, 0.04);
  },
  ke: (c, to, t) => tap(c, to, t, 620, 1.3, 0.07),
};

function flash(stroke: Stroke) {
  const zone = root.querySelector<SVGElement>(`[data-zone="${stroke}"]`)!;
  zone.classList.remove('hit');
  requestAnimationFrame(() => {
    zone.classList.add('hit');
    setTimeout(() => zone.classList.remove('hit'), 160);
  });
}

function hit(stroke: Stroke) {
  const ctx = start();
  voices[stroke](ctx, out, ctx.currentTime + 0.005);
  flash(stroke);
}

root.querySelectorAll<HTMLButtonElement>('[data-drum]').forEach((drum) => {
  const zones = drum.dataset.drum!.split(' ') as [Stroke, Stroke];
  let byPointer = false;
  drum.addEventListener('pointerdown', (e) => {
    byPointer = true;
    const zone = (e.target as Element).closest<SVGElement>('[data-zone]');
    hit((zone?.dataset.zone as Stroke) ?? zones[0]);
  });
  drum.addEventListener('click', () => {
    if (!byPointer) hit(zones[0]);
    byPointer = false;
  });
});

function stop() {
  timers.forEach(clearTimeout);
  timers = [];
  bus?.disconnect();
  bus = undefined;
  beats.forEach((b) => b.classList.remove('on'));
  play.textContent = 'Play teentaal';
}

play.addEventListener('click', () => {
  if (bus) return stop();
  const ctx = start();
  bus = ctx.createGain();
  bus.connect(out);
  play.textContent = 'Stop';
  const from = ctx.currentTime + 0.12;
  const cycle = TEENTAAL.flat();
  /* Two rounds, landing back on the first beat. */
  const hits = [...cycle, ...cycle, cycle[0]];
  hits.forEach((name, i) => {
    STROKES[name].forEach((s) => voices[s](ctx, bus!, from + i * BEAT));
    timers.push(
      window.setTimeout(() => {
        beats.forEach((b, n) => b.classList.toggle('on', n === i % cycle.length));
        STROKES[name].forEach(flash);
      }, 120 + i * BEAT * 1000),
    );
  });
  timers.push(window.setTimeout(stop, 120 + hits.length * BEAT * 1000 + 500));
});
addEventListener('pagehide', stop);
