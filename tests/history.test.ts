import { describe, expect, it } from 'vitest';
import { pruneHistory, startNewList } from '../src/logic';
import { parseState, serializeState } from '../src/storage';
import type { HistoryEntry } from '../src/types';
import { makeExtra, makeState } from './fixtures';

const NOW = new Date('2026-12-12T12:00:00.000Z');

function entry(id: string, closedAt: string): HistoryEntry {
  return { id, createdAt: closedAt, closedAt, groups: [{ categoryName: 'פירות', items: ['תפוחים'] }], menu: '' };
}

describe('startNewList', () => {
  it('שומר בהיסטוריה את הפריטים המסומנים ומאפס את הרשימה', () => {
    const state = makeState(['milk'], [makeExtra('e1', 'יוגורט'), makeExtra('e2', 'שמנת', false)]);
    const next = startNewList(state, NOW);

    expect(next.history).toHaveLength(1);
    expect(next.history[0]).toMatchObject({
      createdAt: state.currentList.createdAt,
      closedAt: NOW.toISOString(),
      groups: [{ categoryName: 'מוצרי חלב', items: ['חלב', 'יוגורט'] }],
    });
    expect(next.currentList).toEqual({ createdAt: NOW.toISOString(), checkedItemIds: [], extraItems: [], menu: '' });
  });

  it('הפריטים הקבועים והקטגוריות נשארים', () => {
    const state = makeState(['milk']);
    expect(startNewList(state, NOW).categories).toEqual(state.categories);
  });

  it('רשימה בלי סימונים לא נשמרת בהיסטוריה', () => {
    expect(startNewList(makeState(), NOW).history).toEqual([]);
  });

  it('הרשימה החדשה ביותר ראשונה בהיסטוריה', () => {
    const state = { ...makeState(['milk']), history: [entry('old', '2026-12-01T10:00:00.000Z')] };
    expect(startNewList(state, NOW).history.map((e) => e.id).at(-1)).toBe('old');
    expect(startNewList(state, NOW).history).toHaveLength(2);
  });
});

describe('pruneHistory', () => {
  it('מוחק רשימות ישנות מ-60 יום ומשאיר את השאר', () => {
    const state = {
      ...makeState(),
      history: [
        entry('recent', '2026-12-01T10:00:00.000Z'),
        entry('edge', '2026-10-13T12:00:00.000Z'), // בדיוק 60 יום
        entry('old', '2026-10-12T11:59:00.000Z'),
      ],
    };
    expect(pruneHistory(state, NOW).history.map((e) => e.id)).toEqual(['recent', 'edge']);
  });

  it('בלי שינוי — מחזיר את אותו מצב', () => {
    const state = { ...makeState(), history: [entry('recent', '2026-12-01T10:00:00.000Z')] };
    expect(pruneHistory(state, NOW)).toBe(state);
  });
});

describe('שמירה של היסטוריה', () => {
  it('נקראת חזרה', () => {
    const state = { ...makeState(), history: [entry('h1', '2026-12-01T10:00:00.000Z')] };
    expect(parseState(serializeState(state))).toEqual(state);
  });

  it('נתונים בלי history (משלבים קודמים) נטענים עם היסטוריה ריקה', () => {
    const data = JSON.parse(serializeState(makeState()));
    delete data.history;
    expect(parseState(JSON.stringify(data))?.history).toEqual([]);
  });

  it('רשומה פגומה מסוננת בלי להפיל את הטעינה', () => {
    const data = JSON.parse(serializeState({ ...makeState(), history: [entry('h1', '2026-12-01T10:00:00.000Z')] }));
    data.history.push({ id: 'bad', createdAt: 'not a date', closedAt: 'x', groups: [] });
    expect(parseState(JSON.stringify(data))?.history.map((e: HistoryEntry) => e.id)).toEqual(['h1']);
  });
});
