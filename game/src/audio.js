// Every sound is synthesized with WebAudio — no files, no network. Finds
// climb a pentatonic ladder as the combo grows, a miss buzzes low, a hint
// shimmers, and the scene-clear arpeggio lands like coins on a counter.
// The context is created lazily on the first user gesture, as browsers ask.

const LADDER = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98];

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const Factory = window.AudioContext || window.webkitAudioContext;
    if (!Factory) return false;
    ctx = new Factory();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    return true;
  }

  function tone(freq, start, length, type, volume, glideTo) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, start + length);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + length + 0.05);
  }

  function play(build) {
    if (muted || !ensure()) return;
    build(ctx.currentTime);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted() {
      return muted;
    },
    click() {
      play((now) => tone(660, now, 0.07, 'triangle', 0.12));
    },
    find(combo) {
      play((now) => {
        const step = LADDER[Math.min(combo, LADDER.length - 1)];
        tone(step, now, 0.22, 'sine', 0.22);
        tone(step * 1.5, now + 0.06, 0.26, 'sine', 0.14);
        tone(step * 2, now + 0.12, 0.3, 'triangle', 0.08);
      });
    },
    wrong() {
      play((now) => {
        tone(160, now, 0.22, 'sawtooth', 0.1, 110);
        tone(113, now, 0.22, 'square', 0.05, 82);
      });
    },
    hint() {
      play((now) => {
        tone(1318.51, now, 0.3, 'sine', 0.1);
        tone(1760, now + 0.09, 0.34, 'sine', 0.08);
        tone(2093, now + 0.18, 0.3, 'sine', 0.05);
      });
    },
    sceneClear() {
      play((now) => {
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
          tone(freq, now + i * 0.09, 0.4, 'triangle', 0.16);
        });
        tone(1567.98, now + 0.4, 0.6, 'sine', 0.12);
      });
    },
    victory() {
      play((now) => {
        [392, 523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((freq, i) => {
          tone(freq, now + i * 0.11, 0.5, 'triangle', 0.16);
        });
        tone(2093, now + 0.72, 0.8, 'sine', 0.1);
      });
    },
    timeOut() {
      play((now) => {
        tone(392, now, 0.3, 'triangle', 0.14, 330);
        tone(330, now + 0.22, 0.4, 'triangle', 0.14, 262);
      });
    },
  };
}
