import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLink, decodePayload, encodePayload, parseHash } from './link.js';

test('ida y vuelta con acentos, ñ y emoji', () => {
  const data = { n: 'María José', r: 'Peña 🎅', e: 'Navidad 2026', b: '$300', d: '2026-12-24' };
  assert.deepEqual(decodePayload(encodePayload(data)), data);
});

test('el enlace usa solo caracteres seguros después del #', () => {
  const url = buildLink('https://x.github.io/intercambio-navidad/', { n: 'Ana', r: 'Beto' });
  const frag = url.split('#/r/')[1];
  assert.match(frag, /^[A-Za-z0-9_-]+$/);
  assert.deepEqual(parseHash(`#/r/${frag}`), { n: 'Ana', r: 'Beto' });
});

test('un enlace dañado devuelve null', () => {
  assert.equal(parseHash('#/r/%%%'), null);
  assert.equal(parseHash('#/r/abc'), null);
  assert.equal(parseHash('#/otra'), null);
  assert.equal(decodePayload(encodePayload({ x: 1 })), null);
});
