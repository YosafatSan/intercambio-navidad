import { parseHash } from './link.js';

const pairKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);

/**
 * Revisa los enlaces generados sin mostrar los pares: los decodifica en memoria
 * y solo devuelve una lista de comprobaciones con aprobado o fallo.
 *
 * @param {{name: string, url: string}[]} links enlaces del sorteo
 * @param {string[]} names participantes actuales
 * @param {[string, string][]} exclusions personas que no deben tocarse
 * @returns {{ok: boolean, checks: {ok: boolean, label: string}[]}}
 */
export function verifyLinks(links, names, exclusions = []) {
  const n = names.length;
  const decoded = new Map(); // quien abre -> a quién regala
  const badLinks = [];
  for (const l of links) {
    const hash = l.url.includes('#') ? `#${l.url.split('#')[1]}` : '';
    const data = parseHash(hash);
    if (!data || data.n !== l.name) badLinks.push(l.name);
    else decoded.set(data.n, data.r);
  }

  const missing = names.filter((name) => !decoded.has(name));
  const extra = [...decoded.keys()].filter((name) => !names.includes(name));
  const receivers = [...decoded.values()];
  const unknownReceivers = receivers.filter((r) => !names.includes(r));
  const received = new Set(receivers.filter((r) => names.includes(r)));
  const withoutGift = names.filter((name) => !received.has(name));
  const repeated = receivers.length - new Set(receivers).size;
  const selfGift = [...decoded].filter(([giver, receiver]) => giver === receiver);
  const blocked = new Set(exclusions.map(([a, b]) => pairKey(a, b)));
  const brokenRules = [...decoded].filter(([g, r]) => blocked.has(pairKey(g, r)));
  const mutual = [...decoded].filter(([g, r]) => decoded.get(r) === g && g < r);

  const checks = [
    {
      ok: n >= 3 && missing.length === 0 && extra.length === 0 && badLinks.length === 0,
      label:
        missing.length || extra.length || badLinks.length
          ? 'Los enlaces no coinciden con la lista de personas. Vuelve a sortear.'
          : `Las ${n} personas tienen su enlace.`,
    },
    {
      ok: decoded.size === n && unknownReceivers.length === 0,
      label:
        decoded.size === n && unknownReceivers.length === 0
          ? 'Todas regalan a alguien de la lista.'
          : 'Hay personas que no regalan a nadie.',
    },
    {
      ok: withoutGift.length === 0 && repeated === 0,
      label:
        withoutGift.length === 0 && repeated === 0
          ? 'Todas reciben un regalo, una sola vez. Nadie se queda sin regalo.'
          : 'Alguien se queda sin regalo o recibe más de uno.',
    },
    {
      ok: selfGift.length === 0,
      label: selfGift.length === 0 ? 'Nadie se regala a sí mismo.' : 'Alguien se regala a sí mismo.',
    },
    {
      ok: brokenRules.length === 0,
      label:
        brokenRules.length === 0
          ? exclusions.length
            ? 'Se respetaron las personas separadas.'
            : 'No hay personas separadas por revisar.'
          : 'Se rompió una separación entre personas.',
    },
    {
      ok: mutual.length === 0,
      label:
        mutual.length === 0
          ? 'Nadie se regala en pareja con quien le regala.'
          : 'Dos personas se regalan entre sí.',
    },
  ];

  return { ok: checks.every((c) => c.ok), checks };
}
