import test from 'node:test';
import assert from 'node:assert/strict';
import { drawRing } from './draw.js';
import { buildLink } from './link.js';
import { verifyLinks } from './verify.js';

const BASE = 'https://x.github.io/intercambio-navidad/';
const NAMES = ['Ana', 'Beto', 'Carla', 'Diego', 'Elena', 'Fer'];
const EXCLUSIONS = [['Ana', 'Beto'], ['Carla', 'Diego']];

function linksFrom(pairs, names = NAMES) {
  const to = new Map(pairs.map((p) => [p.giver, p.receiver]));
  return names.map((name) => ({ name, url: buildLink(BASE, { n: name, r: to.get(name) }) }));
}

test('un sorteo real pasa todas las comprobaciones', () => {
  for (let i = 0; i < 200; i++) {
    const links = linksFrom(drawRing(NAMES, EXCLUSIONS));
    const result = verifyLinks(links, NAMES, EXCLUSIONS);
    assert.ok(result.ok, JSON.stringify(result.checks.filter((c) => !c.ok)));
  }
});

test('detecta a alguien que se queda sin regalo y a otro que recibe dos', () => {
  const links = linksFrom([
    { giver: 'Ana', receiver: 'Beto' },
    { giver: 'Beto', receiver: 'Carla' },
    { giver: 'Carla', receiver: 'Diego' },
    { giver: 'Diego', receiver: 'Elena' },
    { giver: 'Elena', receiver: 'Beto' }, // Beto recibe dos; Fer y Ana sin regalo
    { giver: 'Fer', receiver: 'Ana' },
  ]);
  const result = verifyLinks(links, NAMES);
  assert.equal(result.ok, false);
  assert.match(result.checks[2].label, /sin regalo/);
});

test('detecta que alguien se regala a sí mismo', () => {
  const links = linksFrom([
    { giver: 'Ana', receiver: 'Ana' },
    { giver: 'Beto', receiver: 'Carla' },
    { giver: 'Carla', receiver: 'Beto' },
  ], ['Ana', 'Beto', 'Carla']);
  const result = verifyLinks(links, ['Ana', 'Beto', 'Carla']);
  assert.equal(result.checks[3].ok, false);
});

test('detecta una separación rota y un par recíproco', () => {
  const names = ['Ana', 'Beto', 'Carla'];
  const links = linksFrom([
    { giver: 'Ana', receiver: 'Beto' },
    { giver: 'Beto', receiver: 'Ana' },
    { giver: 'Carla', receiver: 'Ana' },
  ], names);
  const result = verifyLinks(links, names, [['Ana', 'Beto']]);
  assert.equal(result.checks[4].ok, false);
  assert.equal(result.checks[5].ok, false);
});

test('avisa cuando la lista cambió después del sorteo', () => {
  const links = linksFrom(drawRing(NAMES));
  const result = verifyLinks(links, [...NAMES, 'Gus']);
  assert.equal(result.ok, false);
  assert.match(result.checks[0].label, /no coinciden/);
});

test('un enlace dañado falla la revisión', () => {
  const links = linksFrom(drawRing(NAMES));
  links[0] = { name: links[0].name, url: `${BASE}#/r/%%%` };
  assert.equal(verifyLinks(links, NAMES).ok, false);
});
