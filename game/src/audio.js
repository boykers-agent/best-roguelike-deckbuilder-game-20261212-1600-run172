// audio.js — tiny WebAudio synth: card snaps, hits, coins, sea shanty arpeggio.
let ctx = null, muted = false;
function ac(){
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slide = 0){
  if (muted) return;
  try {
    const a = ac(), o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), a.currentTime + dur);
    g.gain.setValueAtTime(gain, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
    o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur);
  } catch (e) { /* audio is decoration only */ }
}
export const sfx = {
  play(){ tone(520, .09, 'triangle', .10, 260); },
  hit(){ tone(160, .16, 'sawtooth', .14, -90); },
  block(){ tone(300, .12, 'square', .07, 120); },
  hurt(){ tone(110, .22, 'sawtooth', .16, -50); },
  coin(){ tone(988, .09, 'square', .06); setTimeout(() => tone(1319, .14, 'square', .06), 70); },
  draw(){ tone(700, .06, 'triangle', .05, 200); },
  win(){ [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, .22, 'triangle', .11), i * 110)); },
  lose(){ [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, .3, 'triangle', .11), i * 150)); },
  toggle(){ muted = !muted; return muted; },
  get muted(){ return muted; },
};
