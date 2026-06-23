/**
 * WebAudio engine, lazily created on the first sound-toggle click (autoplay-safe).
 *
 *   ambient.wav (loop) ─ ambientGain ─ lowpass filter ─ master ─ destination
 *
 * A steady ambient bed only. The scroll/swipe-reactive "warp" layer (and the
 * velocity-driven pitch-bend / filter-open) was removed at user request — the
 * site no longer makes any sound in response to scrolling or swiping.
 */

let ctx: AudioContext | null = null;
let master: GainNode;

async function loadLoop(url: string, dest: AudioNode): Promise<AudioBufferSourceNode> {
  const buf = await fetch(url)
    .then((r) => r.arrayBuffer())
    .then((b) => ctx!.decodeAudioData(b));
  const src = ctx!.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  src.connect(dest);
  src.start();
  return src;
}

async function init() {
  ctx = new AudioContext();
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1400;
  filter.connect(master);

  const ambientGain = ctx.createGain();
  ambientGain.gain.value = 0.85;
  ambientGain.connect(filter);

  await loadLoop('/audio/ambient.wav', ambientGain);
}

export async function setSound(on: boolean): Promise<void> {
  if (on && !ctx) await init();
  if (!ctx) return;
  if (on && ctx.state === 'suspended') await ctx.resume();
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
  master.gain.linearRampToValueAtTime(on ? 0.9 : 0, ctx.currentTime + 0.8);
}

export function disposeAudio() {
  ctx?.close();
  ctx = null;
}
