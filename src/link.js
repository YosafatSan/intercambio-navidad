// El resultado de cada persona viaja dentro de su enlace, en la parte después
// del # (que el navegador nunca envía a ningún servidor).
// Campos: n = quien abre, r = a quién regala, e = evento, b = presupuesto, d = fecha.

export function encodePayload(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = '';
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodePayload(str) {
  try {
    const b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const obj = JSON.parse(new TextDecoder().decode(bytes));
    if (!obj || typeof obj.n !== 'string' || typeof obj.r !== 'string') return null;
    return obj;
  } catch {
    return null;
  }
}

export function buildLink(base, data) {
  return `${base}#/r/${encodePayload(data)}`;
}

export function parseHash(hash) {
  const m = hash.match(/^#\/r\/(.+)$/);
  return m ? decodePayload(m[1]) : null;
}
