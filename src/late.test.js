import test from 'node:test';
import assert from 'node:assert/strict';
import { drawRing } from './draw.js';
import { buildLink } from './link.js';
import { addLateParticipant } from './late.js';
import { verifyLinks } from './verify.js';

const BASE = 'https://x.github.io/intercambio-navidad/';
const NAMES = ['Ana', 'Beto', 'Carla', 'Diego', 'Elena', 'Fer'];
const EXCLUSIONS = [['Ana', 'Beto'], ['Carla', 'Diego']];

function initial() {
  const pairs = drawRing(NAMES, EXCLUSIONS);
  const to = new Map(pairs.map((p) => [p.giver, p.receiver]));
  return NAMES.map((name) => ({
    name,
    url: buildLink(BASE, { n: name, r: to.get(name), e: 'Navidad', b: '$300', d: '2026-12-24' }),
  }));
}

test('sumar a alguien deja un sorteo válido y cambia solo dos enlaces', () => {
  for (let i = 0; i < 300; i++) {
    const links = initial();
    const res = addLateParticipant({
      links,
      names: NAMES,
      exclusions: EXCLUSIONS,
      newName: 'Gus',
      avoid: i % 2 ? 'Ana' : '',
      baseUrl: BASE,
    });
    assert.ok(!res.error, res.error);
    assert.equal(res.names.length, 7);

    const check = verifyLinks(res.links, res.names, res.exclusions);
    assert.ok(check.ok, JSON.stringify(check.checks.filter((c) => !c.ok)));

    const changed = res.links.filter((l, idx) => links[idx] && links[idx].url !== l.url);
    assert.equal(changed.length, 1, 'solo cambia el enlace de quien ahora le regala a la persona nueva');
    assert.equal(changed[0].name, res.notify);
    assert.equal(res.links.length, 7);
    assert.equal(res.links[6].name, 'Gus');
  }
});

test('respeta la separación de la persona nueva', () => {
  for (let i = 0; i < 200; i++) {
    const res = addLateParticipant({
      links: initial(),
      names: NAMES,
      exclusions: EXCLUSIONS,
      newName: 'Gus',
      avoid: 'Elena',
      baseUrl: BASE,
    });
    assert.ok(!res.error);
    assert.ok(verifyLinks(res.links, res.names, res.exclusions).ok);
  }
});

test('rechaza enlaces que no coinciden con la lista', () => {
  const links = initial().slice(1);
  const res = addLateParticipant({ links, names: NAMES, newName: 'Gus', baseUrl: BASE });
  assert.match(res.error, /no coinciden/);
});

test('se puede sumar a varias personas seguidas', () => {
  let state = { links: initial(), names: NAMES, exclusions: EXCLUSIONS };
  for (const newName of ['Gus', 'Hugo', 'Iris']) {
    const res = addLateParticipant({ ...state, newName, baseUrl: BASE });
    assert.ok(!res.error);
    state = { links: res.links, names: res.names, exclusions: res.exclusions };
    assert.ok(verifyLinks(state.links, state.names, state.exclusions).ok);
  }
  assert.equal(state.names.length, 9);
});
