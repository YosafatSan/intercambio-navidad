// Sorteo en círculo: cada persona le regala a la siguiente de una lista mezclada
// y la última a la primera. Con 3 o más personas nadie se saca a sí mismo y no
// hay pares recíprocos (A→B y B→A).

const pairKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);

export const normalizeName = (name) => name.trim().replace(/\s+/g, ' ');

export function isDuplicate(names, name) {
  const target = normalizeName(name).toLowerCase();
  return names.some((n) => n.toLowerCase() === target);
}

// Entero aleatorio uniforme en [0, max) con generador criptográfico.
export function randomInt(max) {
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  do {
    crypto.getRandomValues(buf);
  } while (buf[0] >= limit);
  return buf[0] % max;
}

// Fisher-Yates
export function shuffle(items) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * @param {string[]} names nombres únicos (mínimo 3)
 * @param {[string, string][]} exclusions pares que no pueden tocarse en ningún sentido
 * @param {number} maxTries intentos antes de rendirse
 * @returns {{giver: string, receiver: string}[] | null} null si no hay sorteo posible
 */
export function drawRing(names, exclusions = [], maxTries = 500) {
  if (names.length < 3) return null;
  const blocked = new Set(exclusions.map(([a, b]) => pairKey(a, b)));
  for (let t = 0; t < maxTries; t++) {
    const order = shuffle(names);
    const pairs = order.map((giver, i) => ({
      giver,
      receiver: order[(i + 1) % order.length],
    }));
    if (pairs.every((p) => !blocked.has(pairKey(p.giver, p.receiver)))) {
      return pairs;
    }
  }
  return null;
}
