// Every sound the game makes, synthesised live with WebAudio: no audio files, no network.
// A gobble, a pickup chirp that climbs with the combo, a spotted alarm, a hurt thud, a
// caught sting, a dash whoosh and a little win fanfare. Audio starts only after the
// player's first gesture, as browsers require.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let musicTimer = null;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = 0) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, when = 0, lowpass = 1200) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + when;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start(t0);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    click() {
      tone(660, 0.07, 'triangle', 0.12);
    },
    /** The turkey's gobble: three quick low clucks. */
    gobble() {
      tone(180, 0.09, 'square', 0.1, 0, 120);
      tone(160, 0.09, 'square', 0.1, 0.1, 110);
      tone(200, 0.12, 'square', 0.12, 0.2, 130);
    },
    /** Corn pickup: a chirp that climbs a semitone per combo step. */
    pickup(combo) {
      const base = 520 * Math.pow(1.059, Math.min(combo, 5));
      tone(base, 0.1, 'sine', 0.16);
      tone(base * 1.5, 0.14, 'sine', 0.14, 0.07);
    },
    feather() {
      tone(880, 0.12, 'sine', 0.14);
      tone(1174, 0.16, 'sine', 0.12, 0.09);
      tone(1568, 0.2, 'sine', 0.1, 0.18);
    },
    /** The farmer spots the turkey: two sharp alarm notes. */
    spotted() {
      tone(392, 0.16, 'sawtooth', 0.14);
      tone(523, 0.2, 'sawtooth', 0.14, 0.14);
    },
    hit() {
      noise(0.18, 0.22, 0, 900);
      tone(140, 0.22, 'sawtooth', 0.16, 0, 60);
    },
    dash() {
      noise(0.14, 0.12, 0, 2400);
    },
    stageClear() {
      [523, 659, 784].forEach((f, i) => tone(f, 0.16, 'triangle', 0.14, i * 0.09));
    },
    caught() {
      [330, 262, 196, 131].forEach((f, i) => tone(f, 0.28, 'sawtooth', 0.14, i * 0.16));
      noise(0.4, 0.1, 0.1, 600);
    },
    win() {
      [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.2, 'triangle', 0.15, i * 0.12));
    },
    /** A soft banjo-ish pluck loop under the title screen only. */
    startMusic() {
      if (musicTimer || muted) return;
      const notes = [262, 330, 392, 330, 294, 330, 392, 494];
      let i = 0;
      musicTimer = window.setInterval(() => {
        if (muted) return;
        tone(notes[i % notes.length], 0.22, 'triangle', 0.05);
        i += 1;
      }, 260);
    },
    stopMusic() {
      if (musicTimer) {
        window.clearInterval(musicTimer);
        musicTimer = null;
      }
    },
  };
}
