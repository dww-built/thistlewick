// Things in different files that have to agree with each other.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { GADGETS, BUILDS } from '../docs/gadgets.js';
import { LESSONS } from '../docs/lessons.js';
import { QUESTS, state, earned, total } from '../docs/state.js';
import { pictures } from '../docs/art.js';

const file = path => readFileSync(new URL(`../${path}`, import.meta.url));

test('every gadget has a picture, and a program that calls itself by the same name', () => {
  for (const { id, title } of GADGETS) {
    assert.ok(pictures[id], `picture of ${id}`);
    const program = file(`docs/firmware/${id}.bin`);
    assert.equal(program[0], 0xe9, `${id}.bin starts like an ESP32 program`);
    assert.ok(program.includes(title), `${id}.bin says "${title}"`);
    assert.doesNotMatch(program.toString('latin1'), /\/(Users|home)\//, `${id}.bin has no folder names from the computer that built it`);
  }
});

test('the points add up', () => {
  assert.equal(QUESTS.reduce((sum, [, points]) => sum + points, 0), 10000);
  assert.equal(total(), 0);
  const all = things => Object.fromEntries(things.map(t => [t.id, true]));
  Object.assign(state, { plug: true, gadgets: all(GADGETS), builds: all(BUILDS), done: all(LESSONS) });
  assert.equal(earned(0), QUESTS[0][1]);
  assert.equal(earned(1), QUESTS[1][1]);
  assert.equal(earned(2), 300);
  assert.equal(LESSONS.reduce((sum, l) => sum + l.points, 0), 300);
});

test('each page has every element its code asks for', () => {
  for (const [page, code] of [['index', 'home'], ['practice', 'practice']]) {
    const html = file(`docs/${page}.html`).toString();
    const asked = [...file(`docs/${code}.js`).toString().matchAll(/(?:\$|say|complain)\('([\w-]+)'/g)].map(m => m[1]);
    assert.ok(asked.length > 10);
    for (const id of new Set(asked)) assert.equal(html.split(`id="${id}"`).length, 2, `${page}.html has one #${id}`);
  }
});

test('the programs in docs/firmware/ were built from the code in firmware/', () => {
  const now = execFileSync('sh', ['firmware/source-hash.sh'], { cwd: new URL('..', import.meta.url) }).toString();
  assert.equal(now, file('firmware/built-from.txt').toString(), 'run firmware/build.sh, then commit docs/firmware/');
});
