import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as sprout from './sprout.ts';
import * as cleanup from './cleanup.ts';
import * as relay from './relay.ts';
import * as keys from './keys.ts';

test('State Sprout : une seule façon de faire réussit chaque niveau', () => {
  sprout.LEVELS.forEach((level, n) => {
    const wins = level.options.filter((o) => {
      let s = { ...sprout.BASE, ...level.start };
      let renders = 0;
      for (let taps = 1; taps <= 6; taps++) {
        const r = o.tap(s);
        s = r.s;
        renders += r.renders;
        if (level.goal(s, taps, renders)) return true;
      }
      return false;
    });
    assert.equal(wins.length, 1, `niveau ${n + 1} : ${wins.map((o) => o.code).join(' | ') || 'aucune solution'}`);
  });
});

test('Effect Cleanup : seul le bon nettoyage laisse zéro fantôme', () => {
  cleanup.LEVELS.forEach((level, n) => {
    const wins = level.options.filter((o) => {
      let a = 0;
      for (let c = 0; c < cleanup.CYCLES; c++) {
        a = cleanup.effectRun(o, a);
        if (c === 0) for (let r = 0; r < (level.rerenders ?? 0); r++) if (o.deps === 'none') a = cleanup.effectRun(o, cleanup.effectClean(o, a));
        a = cleanup.effectClean(o, a);
      }
      return o.cleanup !== 'immediate' && a === 0;
    });
    assert.equal(wins.length, 1, `niveau ${n + 1}`);
  });
});

test('Props Relay : les réponses valides arrivent au bout, pas les autres', () => {
  relay.LEVELS.forEach((level, n) => {
    for (const v of level.valid) {
      assert.equal(v.length, level.hops.length, `niveau ${n + 1}`);
      v.forEach((c, i) => assert.ok(c < level.hops[i].choices.length, `niveau ${n + 1}`));
      assert.equal(relay.lostAt(level, v), -1, `niveau ${n + 1}`);
    }
    // Toutes les combinaisons : seules celles de `valid` passent.
    const combos = level.hops.reduce<number[][]>((acc, h) => acc.flatMap((c) => h.choices.map((_, i) => [...c, i])), [[]]);
    assert.equal(combos.filter((c) => relay.lostAt(level, c) === -1).length, level.valid.length, `niveau ${n + 1}`);
  });
});

test('Les clés perdues : seule une key stable garde la coche', () => {
  keys.LEVELS.forEach((level, n) => {
    const ok = level.keys.filter((k) => {
      const after = level.apply(level.todos);
      return keys.verdict(k, keys.rerender(level.todos, after, new Set([level.checked]), k), level.checked) === true;
    });
    // Ajouter à la fin (niveau 4) ne décale aucun index : `i` passe aussi.
    assert.deepEqual(ok.sort(), n === 3 ? ['i', 't.id'] : ['t.id'], `niveau ${n + 1}`);
  });
});
