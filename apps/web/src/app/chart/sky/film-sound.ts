/**
 * The film's score, played live in the browser from the chart itself: no audio
 * files, and no two charts quite alike.
 *
 * Original music in a late-Romantic, game-prelude spirit: a harp running broken
 * chords up and down four octaves, a piano bass rolling wide tenths underneath,
 * strings holding the harmony, all in a small concert hall. The twelve signs sit
 * on the twelve keys round the circle of fifths, so the Sun sign sets the key;
 * fire and air signs play in the major, earth and water in the minor with its
 * raised dominant. At the name reveal the strings swell and a solo line plays
 * the three notes that belong to this chart's Sun, Moon and rising degrees.
 */
type Chord = { bass: number; third: number };

const SIXTEENTH = 0.2;
const STEPS_PER_CHORD = 32;

export class FilmSound {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private hall: GainNode | null = null;
  private strings: GainNode | null = null;
  private timer = 0;
  private step = 0;
  private nextTime = 0;
  private root = 110;
  private major = true;
  private chords: Chord[] = [];

  private tap: MediaStreamAudioDestinationNode | null = null;

  get on() {
    return this.ctx != null;
  }

  /** The score as a stream, for recording alongside the picture. Only when started with `record`. */
  get stream(): MediaStream | null {
    return this.tap?.stream ?? null;
  }

  private hz(semis: number) {
    return this.root * Math.pow(2, semis / 12);
  }

  start(sunSign: number, options: { record?: boolean } = {}) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    this.ctx = ctx;
    this.major = sunSign % 2 === 0;
    this.root = 110 * Math.pow(2, ((sunSign * 7) % 12) / 12);
    if (this.root > 175) this.root /= 2;
    // I vi IV V in the major; i VI iv V (the major dominant of the minor key) in the minor.
    this.chords = this.major
      ? [{ bass: 0, third: 4 }, { bass: -3, third: 3 }, { bass: 5, third: 4 }, { bass: 7, third: 4 }]
      : [{ bass: 0, third: 3 }, { bass: -4, third: 4 }, { bass: 5, third: 3 }, { bass: 7, third: 4 }];

    const out = ctx.createGain();
    out.gain.value = 0;
    out.gain.linearRampToValueAtTime(0.85, ctx.currentTime + (options.record ? 1.2 : 2.5));
    const squeeze = ctx.createDynamicsCompressor();
    squeeze.threshold.value = -16;
    squeeze.ratio.value = 3;
    out.connect(squeeze).connect(ctx.destination);
    if (options.record) {
      this.tap = ctx.createMediaStreamDestination();
      squeeze.connect(this.tap);
    }
    this.out = out;

    // The hall: three seconds of fading noise as an impulse response.
    const length = Math.floor(ctx.sampleRate * 3);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const data = impulse.getChannelData(c);
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2.6);
    }
    const reverb = ctx.createConvolver();
    reverb.buffer = impulse;
    const wet = ctx.createGain();
    wet.gain.value = 0.42;
    reverb.connect(wet).connect(out);
    this.hall = ctx.createGain();
    this.hall.connect(reverb);

    this.strings = ctx.createGain();
    this.strings.gain.value = 0.55;
    const warm = ctx.createBiquadFilter();
    warm.type = "lowpass";
    warm.frequency.value = 1500;
    this.strings.connect(warm);
    warm.connect(out);
    warm.connect(this.hall);

    this.step = 0;
    this.nextTime = ctx.currentTime + 0.25;
    this.timer = window.setInterval(() => this.schedule(), 80);
    this.schedule();
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running") return;
    while (this.nextTime < ctx.currentTime + 0.4) {
      this.playStep(this.step, this.nextTime);
      this.nextTime += SIXTEENTH;
      this.step++;
    }
  }

  private playStep(step: number, t: number) {
    const inChord = step % STEPS_PER_CHORD;
    const chord = this.chords[Math.floor(step / STEPS_PER_CHORD) % this.chords.length];
    if (inChord === 0) {
      this.bass(chord, t);
      this.bow(chord, t, STEPS_PER_CHORD * SIXTEENTH);
    }
    // The harp: root, fifth, ninth, tenth, an octave higher each group, four groups up and four back down.
    const figure = [chord.bass, chord.bass + 7, chord.bass + 14, chord.bass + chord.third + 12];
    const up = inChord < 16;
    const k = up ? inChord : 31 - inChord;
    const semis = figure[k % 4] + 12 * Math.floor(k / 4) + 12;
    const accent = inChord % 4 === 0 ? 1 : 0.72;
    this.pluck(this.hz(semis), t, 0.075 * accent * (0.9 + Math.random() * 0.2), Math.max(-0.7, Math.min(0.7, (semis - 30) / 34)));
  }

  private voice(freq: number, t: number, peak: number, attack: number, decay: number, type: OscillatorType, pan = 0, toHall = 0.6) {
    const { ctx, out, hall } = this;
    if (!ctx || !out || !hall) return;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    const panner = ctx.createStereoPanner();
    panner.pan.value = pan;
    osc.connect(g).connect(panner);
    panner.connect(out);
    const send = ctx.createGain();
    send.gain.value = toHall;
    panner.connect(send).connect(hall);
    osc.start(t);
    osc.stop(t + attack + decay + 0.1);
  }

  private pluck(freq: number, t: number, peak: number, pan: number) {
    this.voice(freq, t, peak, 0.004, 1.7, "triangle", pan, 0.75);
    this.voice(freq * 2, t, peak * 0.28, 0.004, 0.7, "sine", pan, 0.5);
    this.voice(freq * 3, t, peak * 0.1, 0.003, 0.3, "sine", pan, 0.3);
  }

  /** A piano bass: the octave, then a rolled wide chord (fifth and tenth) above it. */
  private bass(chord: Chord, t: number) {
    const roll = [chord.bass - 24, chord.bass - 12, chord.bass - 5, chord.bass + chord.third];
    roll.forEach((semis, i) => {
      const f = this.hz(semis);
      const at = t + i * 0.07;
      const peak = i < 2 ? 0.2 : 0.085;
      this.voice(f, at, peak, 0.012, 5.2, "triangle", -0.15, 0.5);
      this.voice(f * 2, at, peak * 0.35, 0.01, 2.6, "sine", -0.15, 0.4);
      this.voice(f * 3, at, peak * 0.12, 0.008, 1.2, "sine", -0.15, 0.2);
    });
  }

  /** Strings holding the chord: two detuned saws a note, swelling in and out across the bars. */
  private bow(chord: Chord, t: number, length: number) {
    const { ctx, strings } = this;
    if (!ctx || !strings) return;
    for (const semis of [chord.bass, chord.bass + 7, chord.bass + chord.third + 12, chord.bass + 19]) {
      for (const detune of [-7, 6]) {
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.value = this.hz(semis);
        osc.detune.value = detune;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.022, t + length * 0.45);
        g.gain.linearRampToValueAtTime(0.0001, t + length + 1.4);
        osc.connect(g).connect(strings);
        osc.start(t);
        osc.stop(t + length + 1.5);
      }
    }
  }

  private scaleNote(longitude: number): number {
    const scale = this.major ? [0, 2, 4, 7, 9] : [0, 3, 5, 7, 10];
    return scale[Math.floor(((longitude % 30) / 30) * scale.length)] ?? 0;
  }

  /** A celesta note for a point of the chart: its degree within its sign picks the pitch. */
  note(longitude: number, octave = 3, when = 0) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime + when;
    const f = this.hz(this.scaleNote(longitude) + 12 * octave);
    this.voice(f, t, 0.13, 0.006, 3, "sine", 0.2, 1);
    this.voice(f * 2.01, t, 0.045, 0.005, 1.4, "sine", 0.2, 0.8);
    this.voice(f * 4.03, t, 0.014, 0.004, 0.6, "sine", 0.2, 0.6);
  }

  /** The name reveal: the strings swell, a shimmer rises, and a solo line plays this chart's own three notes. */
  reveal(longitudes: number[]) {
    const { ctx, out, hall, strings } = this;
    if (!ctx || !out || !hall || !strings) return;
    const now = ctx.currentTime;
    strings.gain.cancelScheduledValues(now);
    strings.gain.setValueAtTime(strings.gain.value, now);
    strings.gain.linearRampToValueAtTime(1.5, now + 2.2);
    strings.gain.linearRampToValueAtTime(0.55, now + 9);

    const length = Math.floor(ctx.sampleRate * 2);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (i / length);
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.Q.value = 3;
    band.frequency.setValueAtTime(700, now);
    band.frequency.exponentialRampToValueAtTime(9000, now + 1.9);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.06, now + 1.7);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 2);
    noise.connect(band).connect(g);
    g.connect(out);
    g.connect(hall);
    noise.start(now);

    // The solo line: a bowed tone with a slow vibrato, one note each for Sun, Moon and rising.
    longitudes.forEach((lon, i) => {
      const t = now + 1.9 + i * 1.25;
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.value = this.hz(this.scaleNote(lon) + 36 + (i === 2 ? 12 : 0));
      const vibrato = ctx.createOscillator();
      vibrato.frequency.value = 5.4;
      const depth = ctx.createGain();
      depth.gain.value = osc.frequency.value * 0.006;
      vibrato.connect(depth).connect(osc.frequency);
      const soft = ctx.createBiquadFilter();
      soft.type = "lowpass";
      soft.frequency.value = 2400;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.085, t + 0.35);
      env.gain.linearRampToValueAtTime(0.06, t + 1.3);
      env.gain.exponentialRampToValueAtTime(0.0001, t + (i === 2 ? 4.2 : 2.3));
      osc.connect(soft).connect(env);
      env.connect(out);
      env.connect(hall);
      osc.start(t);
      vibrato.start(t);
      osc.stop(t + 4.4);
      vibrato.stop(t + 4.4);
      this.note(lon, 4, 1.9 + i * 1.25);
    });
  }

  setPaused(paused: boolean) {
    const ctx = this.ctx;
    if (!ctx) return;
    if (paused) void ctx.suspend();
    else void ctx.resume().then(() => { this.nextTime = Math.max(this.nextTime, ctx.currentTime + 0.1); });
  }

  /** Lets the music die away without ending it, for the last second of a recording. */
  fade(seconds: number) {
    const { ctx, out } = this;
    if (!ctx || !out) return;
    out.gain.cancelScheduledValues(ctx.currentTime);
    out.gain.setValueAtTime(out.gain.value, ctx.currentTime);
    out.gain.linearRampToValueAtTime(0, ctx.currentTime + seconds);
  }

  stop() {
    const { ctx, out } = this;
    this.tap = null;
    window.clearInterval(this.timer);
    if (!ctx || !out) return;
    this.ctx = null;
    this.out = null;
    if (ctx.state === "running") {
      out.gain.cancelScheduledValues(ctx.currentTime);
      out.gain.setValueAtTime(out.gain.value, ctx.currentTime);
      out.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.8);
      window.setTimeout(() => { void ctx.close().catch(() => {}); }, 1000);
    } else void ctx.close().catch(() => {});
  }
}
