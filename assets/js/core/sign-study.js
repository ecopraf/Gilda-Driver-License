function signTokens(value) {
  return new Set(String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 3));
}

function shuffle(items, random = Math.random) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function similarSigns(signs, sign, limit = 4) {
  const base = signTokens(sign.name);
  return signs
    .filter((item) => item.id !== sign.id && item.name)
    .map((item) => {
      let score = item.category === sign.category ? 3 : 0;
      if (item.shape && sign.shape && item.shape === sign.shape) score += 1;
      if (item.lesson && item.lesson === sign.lesson) score += 1;
      for (const token of signTokens(item.name)) if (base.has(token)) score += 2;
      return { sign: item, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.sign.name.localeCompare(b.sign.name, 'it'))
    .slice(0, limit)
    .map((item) => item.sign);
}

export function buildVisualQuiz(signs, { count = 10, random = Math.random } = {}) {
  const byName = new Map();
  for (const sign of signs) {
    if (sign.name && sign.meaning && !byName.has(sign.name)) byName.set(sign.name, sign);
  }
  const pool = [...byName.values()];
  if (pool.length < 4) return [];
  const picked = shuffle(pool, random).slice(0, Math.min(count, pool.length));
  return picked.map((sign) => {
    const sameCategory = shuffle(pool.filter((item) => item.id !== sign.id && item.category === sign.category), random);
    const fallback = shuffle(pool.filter((item) => item.id !== sign.id && item.name !== sign.name), random);
    const options = [sign, ...sameCategory.slice(0, 3)];
    for (const item of fallback) {
      if (options.length >= 4) break;
      if (!options.some((option) => option.name === item.name)) options.push(item);
    }
    return { sign, options: shuffle(options.slice(0, 4), random) };
  });
}

export { signTokens };
