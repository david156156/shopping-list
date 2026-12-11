import { describe, expect, it } from 'vitest';
import { setMenu, startNewList } from '../src/logic';
import { parseState, serializeState } from '../src/storage';
import { MAX_MENU_LENGTH } from '../src/types';
import { makeState } from './fixtures';

const NOW = new Date('2026-12-12T12:00:00.000Z');

describe('setMenu', () => {
  it('שומר את הטקסט כמו שהוא (כולל ירידות שורה)', () => {
    const text = 'ראשון: שקשוקה\nשני: פסטה';
    expect(setMenu(makeState(), text).currentList.menu).toBe(text);
  });

  it('מגביל את האורך', () => {
    expect(setMenu(makeState(), 'א'.repeat(MAX_MENU_LENGTH + 10)).currentList.menu).toHaveLength(MAX_MENU_LENGTH);
  });

  it('בלי שינוי — מחזיר את אותו מצב', () => {
    const state = makeState();
    expect(setMenu(state, '')).toBe(state);
  });
});

describe('startNewList עם תפריט', () => {
  it('התפריט נשמר בהיסטוריה ומתאפס ברשימה החדשה', () => {
    const state = setMenu(makeState(['milk']), 'ראשון: שקשוקה');
    const next = startNewList(state, NOW);
    expect(next.history[0]?.menu).toBe('ראשון: שקשוקה');
    expect(next.currentList.menu).toBe('');
  });

  it('רשימה עם תפריט בלבד (בלי סימונים) נשמרת בהיסטוריה', () => {
    const next = startNewList(setMenu(makeState(), 'שני: פסטה'), NOW);
    expect(next.history).toHaveLength(1);
    expect(next.history[0]?.groups).toEqual([]);
  });

  it('תפריט של רווחים בלבד לא נחשב', () => {
    expect(startNewList(setMenu(makeState(), '   \n '), NOW).history).toEqual([]);
  });
});

describe('שמירה של התפריט', () => {
  it('נקרא חזרה', () => {
    const state = setMenu(makeState(), 'ראשון: שקשוקה');
    expect(parseState(serializeState(state))?.currentList.menu).toBe('ראשון: שקשוקה');
  });

  it('נתונים בלי menu (משלבים קודמים) נטענים עם תפריט ריק', () => {
    const data = JSON.parse(serializeState(makeState()));
    delete data.currentList.menu;
    expect(parseState(JSON.stringify(data))?.currentList.menu).toBe('');
  });

  it('רשומת היסטוריה עם תפריט בלבד נטענת; רשומה ריקה לגמרי מסוננת', () => {
    const data = JSON.parse(serializeState(makeState()));
    data.history = [
      { id: 'menu-only', createdAt: NOW.toISOString(), closedAt: NOW.toISOString(), groups: [], menu: 'שני: פסטה' },
      { id: 'empty', createdAt: NOW.toISOString(), closedAt: NOW.toISOString(), groups: [], menu: '' },
    ];
    expect(parseState(JSON.stringify(data))?.history.map((e: { id: string }) => e.id)).toEqual(['menu-only']);
  });
});
