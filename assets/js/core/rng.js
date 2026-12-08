export function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededRng(seed) {
  const value = typeof seed === 'number' ? seed : hashString(String(seed));
  return mulberry32(value);
}

export function shuffle(list, rng = Math.random) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function sample(list, count, rng = Math.random) {
  return shuffle(list, rng).slice(0, Math.max(0, Math.min(count, list.length)));
}

export function weightedSample(list, count, weightOf, rng = Math.random) {
  const pool = list.slice();
  const out = [];
  const target = Math.min(count, pool.length);
  while (out.length < target) {
    let total = 0;
    const weights = pool.map((item) => {
      const w = Math.max(0.0001, Number(weightOf(item)) || 0);
      total += w;
      return w;
    });
    let ticket = rng() * total;
    let index = 0;
    for (; index < pool.length; index++) {
      ticket -= weights[index];
      if (ticket <= 0) break;
    }
    if (index >= pool.length) index = pool.length - 1;
    out.push(pool.splice(index, 1)[0]);
  }
  return out;
}
