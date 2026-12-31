// Every sound is synthesised, so there are no audio files.
// Your own collision clip: put it in public/sounds/ and set e.g. '/sounds/bump.mp3'.
const BUMP_SOUND = '';

export function createAudio() {
  let ctx, engineOsc, engineGain, bus, noise, timer, ownSong;
  let step = 0, nextAt = 0, musicOn = true, playing = false;

  // Original 8-bar tune (semitones above D4, one entry per eighth note) with new lyrics.
  const TUNE = [
    0, null, 4, 5, 7, null, 7, 9,     10, 9, 7, 5, 7, null, null, null,
    12, null, 10, 9, 7, 9, 10, 9,     7, 5, 4, 2, 4, null, null, null,
    7, 7, 9, 10, 12, null, 14, 12,    10, null, 9, 7, 9, null, null, null,
    5, 7, 9, 7, 5, 4, 2, 4,           5, 4, 2, null, 0, null, null, null,
  ];
  const LYRICS = ['चल रे टोटो, गंगा किनारे', 'साँझ के बेला, रंग हजार रे', 'लिट्टी के खुशबू, पटना के शान', 'तनी सम्हर के, बाँचल रहे जान'];
  const BEAT = 60 / 112 / 2;

  function voice(freq, at, length, type, volume, to) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, at + length);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(gain).connect(bus);
    osc.start(at);
    osc.stop(at + length);
  }

  function slap(at, volume) {
    const src = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    src.buffer = noise;
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.08);
    src.connect(filter).connect(gain).connect(bus);
    src.start(at);
    src.stop(at + 0.1);
  }

  function schedule() {
    while (nextAt < ctx.currentTime + 0.25) {
      const i = step % TUNE.length;
      const beat = i % 8;
      if ([0, 3, 4].includes(beat)) voice(130, nextAt, 0.22, 'sine', 0.5, 62); // dholak bass
      if ([2, 3, 6, 7].includes(beat)) slap(nextAt, beat === 6 ? 0.5 : 0.28);
      if (TUNE[i] !== null) {
        const f = 293.66 * 2 ** (TUNE[i] / 12);
        voice(f, nextAt, BEAT * 1.6, 'sawtooth', 0.07);     // harmonium reeds
        voice(f * 1.006, nextAt, BEAT * 1.6, 'square', 0.03);
      }
      if (beat === 0) voice(i % 32 < 16 ? 73.42 : 98, nextAt, BEAT * 7, 'triangle', 0.16);
      step++;
      nextAt += BEAT;
    }
  }

  function startMusic() {
    stopMusic();
    if (!ctx || !musicOn || !playing) return;
    if (ownSong) return void ownSong.play().catch(() => {});
    step = 0;
    nextAt = ctx.currentTime + 0.05;
    timer = setInterval(schedule, 60);
  }

  function stopMusic() {
    clearInterval(timer);
    timer = null;
    ownSong?.pause();
  }

  function tone(freq, duration, { type = 'square', volume = 0.12, delay = 0, to } = {}) {
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t + duration);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duration);
  }

  return {
    // Must be called from a user gesture or browsers keep audio muted.
    start() {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!ctx) {
        ctx = new Ctx();
        bus = ctx.createGain();
        bus.gain.value = 0.55;
        const soften = ctx.createBiquadFilter();
        soften.frequency.value = 3200;
        bus.connect(soften).connect(ctx.destination);
        noise = ctx.createBuffer(1, ctx.sampleRate * 0.1, ctx.sampleRate);
        const d = noise.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      ctx.resume();
      this.stopEngine();
      engineOsc = ctx.createOscillator();
      engineGain = ctx.createGain();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 60;
      engineGain.gain.value = 0.025;
      const filter = ctx.createBiquadFilter();
      filter.frequency.value = 400;
      engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
      engineOsc.start();
      playing = true;
      startMusic();
    },
    toggleMusic() { musicOn = !musicOn; musicOn ? startMusic() : stopMusic(); return musicOn; },
    stopMusic() { playing = false; stopMusic(); },
    // A song picked from the player's device. It stays on the device.
    setOwnSong(file) {
      stopMusic();
      if (ownSong) URL.revokeObjectURL(ownSong.src);
      ownSong = new Audio(URL.createObjectURL(file));
      ownSong.loop = true;
      ownSong.volume = 0.6;
      startMusic();
    },
    lyric() {
      if (!timer) return '';
      const played = Math.max(0, step - Math.ceil((nextAt - ctx.currentTime) / BEAT));
      return `♪ ${LYRICS[Math.floor((played % TUNE.length) / 16)]} ♪`;
    },
    // Pause everything while the tab is hidden.
    setHidden(hidden) { if (ctx) hidden ? ctx.suspend() : ctx.resume(); if (ownSong) hidden ? ownSong.pause() : playing && musicOn && ownSong.play().catch(() => {}); },
    engine(ratio) { engineOsc?.frequency.setTargetAtTime(45 + ratio * 90, ctx.currentTime, 0.1); },
    stopEngine() { engineOsc?.stop(); engineOsc = null; },
    horn() { for (const delay of [0, 0.2]) { tone(440, 0.16, { delay }); tone(554, 0.16, { delay }); } },
    coin() { tone(988, 0.1, { type: 'sine', volume: 0.2 }); tone(1319, 0.35, { type: 'sine', volume: 0.2, delay: 0.09 }); },
    pickup() { tone(523, 0.12, { type: 'triangle', volume: 0.2, to: 784 }); },
    boost() { tone(220, 0.6, { type: 'sawtooth', volume: 0.1, to: 880 }); },
    bump() {
      if (BUMP_SOUND) return void new Audio(BUMP_SOUND).play().catch(() => {});
      // Cartoon "boing", then two cross horns.
      tone(420, 0.3, { type: 'triangle', volume: 0.3, to: 90 });
      tone(180, 0.25, { type: 'sine', volume: 0.3, delay: 0.12, to: 520 });
      for (const delay of [0.4, 0.55]) tone(311, 0.1, { volume: 0.14, delay });
    },
    coinTick() { tone(1568, 0.08, { type: 'sine', volume: 0.15 }); },
    firework() { for (let i = 0; i < 3; i++) tone(900 - i * 120, 0.3, { type: 'triangle', volume: 0.08, delay: i * 0.16, to: 120 }); },
    crash() { tone(160, 0.35, { type: 'sawtooth', volume: 0.2, to: 40 }); },
  };
}
