import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, areaOf, same, span, type Prop } from './grid.ts';

test('span suit les règles de placement CSS Grid', () => {
  assert.deepEqual(span('3', 3), [3, 4]);
  assert.deepEqual(span('1 / 3', 3), [1, 3]);
  assert.deepEqual(span('1 / -1', 3), [1, 4]);
  assert.deepEqual(span('-1', 4), [5, 6]);
  assert.deepEqual(span('-2', 4), [4, 5]);
  assert.deepEqual(span('2 / span 2', 3), [2, 4]);
  assert.deepEqual(span('span 4', 4), [1, 5]);
});

test('chaque niveau de Grid Hook a au moins une solution parmi ses choix', () => {
  LEVELS.forEach((level, i) => {
    const props = Object.keys(level.props) as Prop[];
    const combos = props.reduce<Partial<Record<Prop, string>>[]>((acc, p) => acc.flatMap((c) => level.props[p]!.map((v) => ({ ...c, [p]: v }))), [{}]);
    assert.ok(
      combos.some((c) => same(areaOf(level, c), level.target)),
      `niveau ${i + 1} insoluble`,
    );
  });
});
