import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as loop from './loop.ts';
import * as chef from './chef.ts';
import * as deps from './deps.ts';
import * as radar from './radar.ts';
import * as selectors from './selectors.ts';

test('Event Loop : chaque réponse est l’ordre réel des logs', async () => {
  for (const [n, level] of loop.LEVELS.entries()) {
    const logs: string[] = [];
    const run = new Function('console', 'setTimeout', 'queueMicrotask', level.code);
    run({ log: (x: string) => logs.push(String(x)) }, setTimeout, queueMicrotask);
    await new Promise((r) => setTimeout(r, 60));
    assert.deepEqual(logs, level.answer, `niveau ${n + 1}`);
    assert.notDeepEqual(loop.shuffled(level), level.answer, `niveau ${n + 1} : mélange`);
    assert.equal(loop.verdict(level, level.answer), true);
  }
});

test('Array Chef : la solution donne le plat, l’entrée seule non', () => {
  chef.LEVELS.forEach((level, n) => {
    assert.equal(chef.verdict(level, level.solution), true, `niveau ${n + 1}`);
    assert.notEqual(chef.verdict(level, []), true, `niveau ${n + 1} : sans rien`);
  });
  // Piège du tri texte (niveau 5) : sort() sans comparateur échoue.
  assert.notEqual(chef.verdict(chef.LEVELS[4], [2, 3, 0]), true);
});

test('Deps Detective : seule la bonne liste passe', () => {
  deps.LEVELS.forEach((level, n) => {
    const good = new Set(level.candidates.filter((c) => c.need).map((c) => c.name));
    assert.equal(deps.verdict(level, good), true, `niveau ${n + 1}`);
    const all = new Set(level.candidates.map((c) => c.name));
    if (all.size !== good.size) assert.notEqual(deps.verdict(level, all), true, `niveau ${n + 1} : tout coché`);
  });
});

test('Render Radar : règles de rendu', () => {
  const ids = (n: number) => [...radar.rerendered(radar.LEVELS[n])].sort();
  assert.deepEqual(ids(0), ['Ligne', 'Panier', 'Total']);
  assert.deepEqual(ids(2), ['App', 'Article', 'Page']);
  assert.deepEqual(ids(4), ['Bouton', 'Theme']);
  assert.deepEqual(ids(5), ['Champ', 'Filtres']);
  assert.deepEqual(ids(7), ['Badge', 'Profil', 'Session', 'Stats']);
  radar.LEVELS.forEach((level, n) => {
    assert.equal(radar.verdict(level, radar.rerendered(level)), true, `niveau ${n + 1}`);
    assert.ok(level.nodes.some((x) => x.id === level.source), `niveau ${n + 1} : source`);
  });
});

test('Sélecteur : des solutions toutes différentes', () => {
  const s = selectors.LEVELS.map((l) => l.solution);
  assert.equal(new Set(s).size, s.length);
});

test('Le serveur annonce autant de niveaux que le jeu en a', async () => {
  const { GAMES } = await import('../../server/game.ts');
  const count: Record<string, number> = { 'selector-hunt': selectors.LEVELS.length, 'event-loop': loop.LEVELS.length, 'array-chef': chef.LEVELS.length, 'render-radar': radar.LEVELS.length, 'deps-detective': deps.LEVELS.length };
  for (const [id, n] of Object.entries(count)) assert.equal(GAMES[id as keyof typeof GAMES].levels, n, id);
});

test('Jeu du jour : couleurs, lettres doublées, mots valides', async () => {
  const p = await import('../../server/puzzle.ts');
  assert.deepEqual(p.marks('useState', 'useState'), Array(8).fill('ok'));
  // « e » deux fois dans l'essai, une seule fois à placer : une seule jaune.
  assert.deepEqual(p.marks('eeffect', 'reducer'), ['near', 'ok', 'no', 'no', 'no', 'near', 'no']);
  assert.deepEqual(p.marks('abcd', 'dcba'), ['near', 'near', 'near', 'near']);
  assert.equal(p.cleanGuess(' UseRef ', 6), 'useref');
  assert.equal(p.cleanGuess('use-ref', 6), null);
  for (const w of p.PUZZLE_WORDS) assert.match(w.word, /^[a-zA-Z]{3,14}$/, w.word);
  assert.equal(new Set(p.PUZZLE_WORDS.map((w) => w.word.toLowerCase())).size, p.PUZZLE_WORDS.length);
  const v = p.puzzleView('2026-12-19', [], false);
  assert.equal(v.word, null);
  assert.equal(v.family, null);
  const lost = p.puzzleView('2026-12-19', Array(6).fill('x'.repeat(v.length)), false);
  assert.ok(lost.over && lost.word);
  assert.equal(p.puzzleXp(1), 40);
  assert.equal(p.puzzleXp(6), 15);
});
