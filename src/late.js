import { randomInt } from './draw.js';
import { buildLink, parseHash } from './link.js';

const pairKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);

/**
 * Suma a alguien a un sorteo ya hecho sin repetirlo: la persona nueva se mete en el
 * círculo entre quien regalaba a Y y Y. Solo cambian dos enlaces: el de X (ahora le
 * regala a la persona nueva) y el de la persona nueva (le regala a Y). El resto queda igual.
 *
 * Límite: los enlaces viejos no se pueden invalidar (no hay servidor), así que X tiene
 * que usar su enlace nuevo, y quien organiza se entera de que X le regala a la persona nueva.
 *
 * @returns {{links, names, exclusions, notify: string} | {error: string}}
 */
export function addLateParticipant({ links, names, exclusions = [], newName, avoid = '', baseUrl }) {
  if (names.length < 3) return { error: 'Primero haz el sorteo con al menos 3 personas.' };

  const data = new Map();
  for (const l of links) {
    const d = parseHash(l.url.includes('#') ? `#${l.url.split('#')[1]}` : '');
    if (!d || d.n !== l.name) return { error: 'Los enlaces no coinciden con la lista. Vuelve a sortear.' };
    data.set(l.name, d);
  }
  if (names.some((n) => !data.has(n))) {
    return { error: 'Los enlaces no coinciden con la lista. Vuelve a sortear.' };
  }

  const nextExclusions = avoid ? [...exclusions, [newName, avoid]] : [...exclusions];
  const blocked = new Set(nextExclusions.map(([a, b]) => pairKey(a, b)));

  // X puede regalarle a la persona nueva, y la persona nueva puede regalarle al Y de X.
  const candidates = names.filter((x) => {
    const y = data.get(x).r;
    return !blocked.has(pairKey(x, newName)) && !blocked.has(pairKey(newName, y));
  });
  if (candidates.length === 0) {
    return { error: 'Con esa separación no hay lugar para esa persona. Vuelve a sortear.' };
  }

  const x = candidates[randomInt(candidates.length)];
  const { r: y, e, b, d } = data.get(x);

  const nextLinks = links.map((l) =>
    l.name === x ? { name: x, url: buildLink(baseUrl, { ...data.get(x), r: newName }) } : l,
  );
  nextLinks.push({ name: newName, url: buildLink(baseUrl, { n: newName, r: y, e, b, d }) });

  return {
    links: nextLinks,
    names: [...names, newName],
    exclusions: nextExclusions,
    notify: x,
  };
}
