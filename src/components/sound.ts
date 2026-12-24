/** Small synthesised sounds, so there are no audio files to load. */
let ctx: AudioContext | undefined;

function tone(freq: number, delay: number, length: number, volume: number, type: OscillatorType = 'sine') {
  const c = ctx!, t = c.currentTime + delay, osc = c.createOscillator(), gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(c.destination);
  osc.start(t);
  osc.stop(t + length);
}

/** A short rustle of filtered noise. */
function page() {
  const c = ctx!, length = 0.16;
  const buffer = c.createBuffer(1, Math.floor(c.sampleRate * length), c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / data.length);
  const source = c.createBufferSource(), filter = c.createBiquadFilter(), gain = c.createGain();
  source.buffer = buffer;
  filter.type = 'bandpass';
  filter.frequency.value = 2200;
  gain.gain.value = 0.09;
  source.connect(filter).connect(gain).connect(c.destination);
  source.start();
}

export function play(kind: 'tap' | 'page' | 'chime') {
  try {
    ctx ??= new AudioContext();
    void ctx.resume();
    if (kind === 'page') page();
    else if (kind === 'chime') [660, 880, 1320].forEach((f, i) => tone(f, i * 0.09, 0.5, 0.07));
    else tone(420, 0, 0.09, 0.06, 'triangle');
  } catch { /* no audio on this device: stay quiet */ }
}
