// Timing from the voice-over (sentence_times.json). Shot cuts sit in the gaps between sentences.
import ST from '../sentence_times.json';

export const FPS = 30;
export const S = ST.sentences;
export const TOTAL = ST.total;
export const DURATION = Math.ceil(TOTAL * FPS);
// cut = middle of the gap after each sentence
export const CUTS = [0, ...S.slice(0, -1).map((s, i) => (s.end + S[i + 1].start) / 2), TOTAL];

// time a word is spoken, estimated by its character position in the sentence
export function wordTime(i, word, at = 'start') {
  const s = S[i]; const k = s.text.indexOf(word);
  if (k < 0) throw new Error('word not found: ' + word);
  const pos = at === 'end' ? k + word.length : k;
  return s.start + (s.end - s.start) * (pos / s.text.length);
}

// monotone cubic time warp: beat times T per path key -> path position 0..1
export function warpU(T, t) {
  const n = T.length; if (t <= T[0]) return 0; if (t >= T[n - 1]) return 1;
  const sec = []; for (let i = 0; i < n - 1; i++) sec.push((1 / (n - 1)) / (T[i + 1] - T[i]));
  const m = [0]; for (let i = 1; i < n - 1; i++) m.push(2 * sec[i - 1] * sec[i] / (sec[i - 1] + sec[i])); m.push(0);
  let i = 0; while (t > T[i + 1]) i++;
  const h = T[i + 1] - T[i], x = (t - T[i]) / h, x2 = x * x, x3 = x2 * x;
  return (2 * x3 - 3 * x2 + 1) * (i / (n - 1)) + (x3 - 2 * x2 + x) * h * m[i] + (-2 * x3 + 3 * x2) * ((i + 1) / (n - 1)) + (x3 - x2) * h * m[i + 1];
}

export const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
export const ramp = (t, a, b) => ease((t - a) / (b - a));

// Like warpU, but with chosen speeds at the ends (v0/v1 = multiples of the first/last segment speed).
// v=0 means ease to rest; v>0 keeps the camera moving through a seamless zoom transition.
export function warpV(T, t, v0 = 0, v1 = 0) {
  const n = T.length; if (t <= T[0]) return 0; if (t >= T[n - 1]) return 1;
  const sec = []; for (let i = 0; i < n - 1; i++) sec.push((1 / (n - 1)) / (T[i + 1] - T[i]));
  const m = [Math.min(3, v0) * sec[0]];
  for (let i = 1; i < n - 1; i++) m.push(2 * sec[i - 1] * sec[i] / (sec[i - 1] + sec[i]));
  m.push(Math.min(3, v1) * sec[n - 2]);
  let i = 0; while (t > T[i + 1]) i++;
  const h = T[i + 1] - T[i], x = (t - T[i]) / h, x2 = x * x, x3 = x2 * x;
  return (2 * x3 - 3 * x2 + 1) * (i / (n - 1)) + (x3 - 2 * x2 + x) * h * m[i] + (-2 * x3 + 3 * x2) * ((i + 1) / (n - 1)) + (x3 - x2) * h * m[i + 1];
}
