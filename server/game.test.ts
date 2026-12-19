import { test } from 'node:test';
import assert from 'node:assert/strict';
import { streakFrom, addDays, pickDailyQuestions, pendingBonuses, getStats, today, rankTitle, type UserData } from './game.ts';
import { mergeAdapted } from './adapt.ts';
import { CHAPTERS, QUIZ_POOL } from './content.ts';

const empty = (id: string, profile: UserData['user']['profile'] = null): UserData => ({
  user: { id, name: id, profile, chatCount: 0 },
  xp: [], lessons: [], games: [], quizzes: [], mistakes: [], badgeDates: [], claims: [], puzzles: [],
});
/** Applique les bonus comme le fait la mutation Convex, et renvoie les libellés versés. */
const applyBonuses = (d: UserData) => {
  const p = pendingBonuses(d);
  d.xp.push(...p.xp);
  d.claims.push(...p.claims);
  return p.bonuses;
};
const addXp = (d: UserData, amount: number, source: string) => d.xp.push({ day: today(), amount, source });

test('addDays traverse les mois', () => {
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
});

test('streak: aujourd’hui, hier, trou', () => {
  assert.equal(streakFrom([], '2026-12-18'), 0);
  assert.equal(streakFrom(['2026-12-18', '2026-12-17', '2026-12-15'], '2026-12-18'), 2);
  assert.equal(streakFrom(['2026-12-17', '2026-12-16'], '2026-12-18'), 2);
  assert.equal(streakFrom(['2026-12-15'], '2026-12-18'), 0);
});

test('mergeAdapted garde code et réponses, refuse une structure différente', () => {
  const steps = CHAPTERS[2].lessons[1].steps;
  const proposal = { steps: steps.map((s) => ({ body: 'X', caption: 'Y', items: ['Z'], explain: 'E', code: 'pirate', answer: 0 })) };
  const merged = mergeAdapted(steps, proposal);
  merged.forEach((m, i) => {
    const s = steps[i];
    if (s.type === 'compare' && m.type === 'compare') assert.equal(m.after.code, s.after.code);
    if (s.type === 'quiz' && m.type === 'quiz') { assert.equal(m.answer, s.answer); assert.equal(m.explain, 'E'); }
    if (m.type === 'text') assert.equal(m.body, 'X');
  });
  assert.throws(() => mergeAdapted(steps, { steps: [] }));
});

test('chaque quiz a une réponse valide', () => {
  for (const c of CHAPTERS) for (const l of c.lessons) for (const s of l.steps)
    if (s.type === 'quiz') assert.ok(s.answer >= 0 && s.answer < s.choices.length, l.id);
});

test('chaque code à trous a autant de trous que de listes de choix', () => {
  for (const c of CHAPTERS) for (const l of c.lessons) for (const s of l.steps)
    if (s.type === 'fill') {
      assert.equal(s.code.split('___').length - 1, s.blanks.length, l.id);
      assert.equal(s.answers.length, s.blanks.length, l.id);
      s.answers.forEach((a, i) => assert.ok(a >= 0 && a < s.blanks[i].length, l.id));
    }
});

test('le quiz du jour commence par les erreurs à revoir', () => {
  const due = [QUIZ_POOL[5].id, QUIZ_POOL[9].id];
  const qs = pickDailyQuestions('u', '2026-12-18', new Set(), due);
  assert.deepEqual(qs.slice(0, 2).map((q) => q.id), due);
  assert.equal(new Set(qs.map((q) => q.id)).size, 3);
});

test('objectif du jour et quête : versés une seule fois', () => {
  const b = empty('b');
  addXp(b, 30, 'x');
  assert.deepEqual(applyBonuses(b), []);
  addXp(b, 25, 'x');
  assert.deepEqual(applyBonuses(b).map((x) => x.label), ['Objectif du jour']);
  assert.deepEqual(applyBonuses(b), []);
  assert.equal(getStats(b).xp, 75);
  for (const id of ['jsx-1', 'jsx-2', 'jsx-3']) addXp(b, 50, `lesson:${id}`);
  assert.deepEqual(applyBonuses(b).map((x) => x.xp), [60]);
  assert.equal(getStats(b).quests.find((q) => q.id === 'lessons-3')!.claimed, true);
  assert.equal(getStats(b).xp, 285);
});

test('révision : une erreur corrigée sort de la liste', () => {
  const r = empty('r');
  r.mistakes.push({ questionId: 'jsx-1#4', since: today(), due: today(), fixed: false });
  assert.equal(getStats(r).reviewDue, 1);
  r.mistakes[0].fixed = true;
  assert.equal(getStats(r).reviewDue, 0);
  assert.equal(today().length, 10);
});

test('date d’obtention d’un badge : celle déjà enregistrée, sinon aujourd’hui', () => {
  const d = empty('d', { stack: [], levels: {} });
  assert.equal(getStats(d).badges.find((b) => b.id === 'first-step')!.since, today());
  d.badgeDates.push({ badgeId: 'first-step', day: '2026-01-02' });
  const first = getStats(d).badges.find((b) => b.id === 'first-step')!;
  assert.equal(first.earned, true);
  assert.equal(first.since, '2026-01-02');
});

test('rangs : bornés au premier et au dernier', () => {
  assert.equal(rankTitle(1), 'Stagiaire jQuery');
  assert.equal(rankTitle(99), 'Légende React');
});
