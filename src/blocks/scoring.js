// Shared scoring rules for quiz and karte blocks (SM-2 + XP). See docs/lernpfad.md section 3.
import * as store from '../core/store.js';
import { scoreItem, addXp, XP } from '../core/progress.js';
import { GRADE } from '../core/sm2.js';
import { toDay } from '../core/dates.js';

export const isKnown = (id) => (store.get().items[id]?.seen ?? 0) > 0;

/**
 * Extra practice outside the schedule (weak spots, a topic, a chapter) with items seen before: a miss is real evidence
 * and restarts the item, a hit leaves the SM-2 schedule alone, so practising early never inflates the intervals.
 * One XP per hit. Items never seen before count like a first attempt in a lesson.
 */
function scorePractice(id, correct, today, grade = GRADE.again) {
  if (!correct) {
    store.mutate((s) => scoreItem(s, id, Math.min(grade, GRADE.again), today, 0));
    return { xp: 0, counted: true };
  }
  store.mutate((s) => addXp(s, today, XP.practice, 1));
  return { xp: XP.practice, counted: false };
}

/**
 * Score a quiz answer. Lesson mode, new items in a practice round: only the first attempt counts for SM-2;
 * a correct retry after a counted miss gives a small XP bonus once. Review mode: always counts.
 * flags: per-block-instance object { known, firstCounted, retryPaid } (mutated).
 */
export function scoreQuizAnswer(id, correct, ctx, attempt, flags) {
  const today = toDay();
  if (ctx.mode === 'practice' && flags.known) return scorePractice(id, correct, today);
  if (ctx.mode === 'review') {
    const xp = correct ? XP.review : 0;
    store.mutate((s) => scoreItem(s, id, correct ? GRADE.good : GRADE.again, today, xp));
    return { xp, counted: true };
  }
  if (attempt === 1 && !flags.known) {
    const xp = correct ? XP.quizFirst : 0;
    store.mutate((s) => scoreItem(s, id, correct ? GRADE.good : GRADE.again, today, xp));
    flags.firstCounted = true;
    return { xp, counted: true };
  }
  if (attempt > 1 && correct && flags.firstCounted && !flags.retryPaid) {
    store.mutate((s) => addXp(s, today, XP.quizRetry, 0));
    flags.retryPaid = true;
    return { xp: XP.quizRetry, counted: false };
  }
  return { xp: 0, counted: false };
}

/** Score a flashcard grade (SM-2 quality 1/3/4/5). Returns { xp, counted }. */
export function scoreCard(id, grade, ctx, flags) {
  const today = toDay();
  if (ctx.mode === 'practice' && flags.known) return scorePractice(id, grade >= 3, today, grade);
  if (ctx.mode === 'review') {
    const xp = grade >= 3 ? XP.review : 0;
    store.mutate((s) => scoreItem(s, id, grade, today, xp));
    return { xp, counted: true };
  }
  if (!flags.known) {
    store.mutate((s) => scoreItem(s, id, grade, today, XP.card));
    return { xp: XP.card, counted: true };
  }
  return { xp: 0, counted: false };
}

/** Explain cards: suggested grade from the share of key points you had (all: Gut, at least half: Schwer, else Nochmal). */
export function suggestGrade(hit, total) {
  if (!total) return null;
  const f = hit / total;
  return f >= 0.999 ? GRADE.good : f >= 0.5 ? GRADE.hard : GRADE.again;
}
