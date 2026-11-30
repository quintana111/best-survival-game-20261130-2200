// Emberwild sound: a tiny WebAudio synth. No audio files, nothing fetched:
// every cue is an oscillator shaped in code, so the game stays self-contained.
let ctx = null;

function audio() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  const ac = audio();
  if (!ac) return;
  if (ac.state === 'suspended') void ac.resume();
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  osc.connect(g).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

/** Play one world event's cue. Called from the live loop only. */
export function playEvent(name) {
  switch (name) {
    case 'chop': tone(180, 0.09, 'triangle', 0.16, 90); break;
    case 'pickup': tone(660, 0.12, 'sine', 0.14, 880); break;
    case 'swing': tone(320, 0.06, 'sine', 0.05, 240); break;
    case 'craft': tone(440, 0.1, 'square', 0.08, 660); tone(660, 0.14, 'square', 0.06, 880); break;
    case 'eat': tone(520, 0.1, 'sine', 0.12, 700); break;
    case 'hurt': tone(140, 0.22, 'sawtooth', 0.16, 70); break;
    case 'wolf': tone(98, 0.5, 'sawtooth', 0.1, 65); break;
    case 'kill': tone(220, 0.12, 'triangle', 0.14, 110); break;
    case 'dawn': tone(523, 0.18, 'sine', 0.1); tone(784, 0.24, 'sine', 0.08); break;
    case 'die': tone(220, 0.7, 'sawtooth', 0.14, 55); break;
    default: break;
  }
}

/** Unlock audio on the first user gesture (browsers demand one). */
export function unlockAudio() {
  audio();
}
