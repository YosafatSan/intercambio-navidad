import test from 'node:test';
import assert from 'node:assert/strict';
import { drawRing, isDuplicate, normalizeName } from './draw.js';

const NAMES = ['Ana', 'Beto', 'Carla', 'Diego', 'Elena', 'Fer', 'Gus', 'Hugo', 'Iris', 'Juan', 'Kari', 'Luis', 'Mario', 'Nora', 'Omar'];

function checkRules(names, pairs, exclusions) {
  assert.equal(pairs.length, names.length);
  assert.deepEqual([...pairs.map((p) => p.giver)].sort(), [...names].sort(), 'cada quien regala una vez');
  assert.deepEqual([...pairs.map((p) => p.receiver)].sort(), [...names].sort(), 'cada quien recibe una vez');
  const to = new Map(pairs.map((p) => [p.giver, p.receiver]));
  for (const { giver, receiver } of pairs) {
    assert.notEqual(giver, receiver, 'nadie se saca a sí mismo');
    assert.notEqual(to.get(receiver), giver, 'sin pares recíprocos');
    for (const [a, b] of exclusions) {
      assert.ok(
        !((giver === a && receiver === b) || (giver === b && receiver === a)),
        `exclusión violada: ${a} y ${b}`,
      );
    }
  }
}

test('1,000 sorteos simulados cumplen todas las reglas', () => {
  for (let i = 0; i < 1000; i++) {
    const n = 3 + (i % 13); // de 3 a 15 personas
    const names = NAMES.slice(0, n);
    // parejas excluidas: (0,1), (2,3), ... cuando n es suficiente
    const exclusions = [];
    if (n >= 6) for (let k = 0; k + 1 < n && k < 6; k += 2) exclusions.push([names[k], names[k + 1]]);
    const pairs = drawRing(names, exclusions);
    assert.ok(pairs, `debe existir sorteo para n=${n}`);
    checkRules(names, pairs, exclusions);
  }
});

test('devuelve null con menos de 3 personas', () => {
  assert.equal(drawRing(['Ana', 'Beto']), null);
});

test('devuelve null cuando las exclusiones lo hacen imposible', () => {
  const ex = [['Ana', 'Beto'], ['Beto', 'Carla'], ['Ana', 'Carla']];
  assert.equal(drawRing(['Ana', 'Beto', 'Carla'], ex), null);
});

test('detecta nombres duplicados sin importar mayúsculas ni espacios', () => {
  assert.ok(isDuplicate(['Ana María'], '  ana   maría '));
  assert.ok(!isDuplicate(['Ana'], 'Beto'));
  assert.equal(normalizeName('  Ana   María '), 'Ana María');
});
