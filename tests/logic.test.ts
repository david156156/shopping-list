import { describe, expect, it } from 'vitest';
import {
  addExtraItem,
  createEmptyList,
  createExtraItem,
  isExtraChecked,
  isItemChecked,
  normalizeName,
  splitToNames,
  toggleExtraItem,
  toggleItem,
} from '../src/logic';
import { MAX_NAME_LENGTH } from '../src/types';
import { makeExtra, makeState } from './fixtures';

describe('toggleItem', () => {
  it('מסמן פריט שלא היה מסומן', () => {
    const next = toggleItem(makeState(), 'milk');
    expect(next.currentList.checkedItemIds).toEqual(['milk']);
    expect(isItemChecked(next, 'milk')).toBe(true);
  });

  it('מבטל סימון של פריט מסומן', () => {
    const next = toggleItem(makeState(['milk', 'butter']), 'milk');
    expect(next.currentList.checkedItemIds).toEqual(['butter']);
  });

  it('לא משנה את המצב המקורי', () => {
    const state = makeState();
    toggleItem(state, 'milk');
    expect(state.currentList.checkedItemIds).toEqual([]);
  });
});

describe('createEmptyList', () => {
  it('יוצר רשימה בלי סימונים ובלי פריטים לפעם הזאת, עם התאריך שניתן', () => {
    const list = createEmptyList(new Date('2026-12-11T08:00:00.000Z'));
    expect(list).toEqual({ createdAt: '2026-12-11T08:00:00.000Z', checkedItemIds: [], extraItems: [], menu: '' });
  });
});

describe('normalizeName', () => {
  it('מסיר רווחים מיותרים וירידות שורה', () => {
    expect(normalizeName('  גבינה \n  צהובה  ')).toBe('גבינה צהובה');
  });

  it('מגביל את האורך', () => {
    expect(normalizeName('א'.repeat(MAX_NAME_LENGTH + 50))).toHaveLength(MAX_NAME_LENGTH);
  });
});

describe('splitToNames', () => {
  it('מפרק שורות לפריטים ומדלג על שורות ריקות', () => {
    expect(splitToNames('חלב\r\n\n  ביצים \nלחם')).toEqual(['חלב', 'ביצים', 'לחם']);
  });

  it('מחזיר רשימה ריקה לטקסט ריק', () => {
    expect(splitToNames('   \n ')).toEqual([]);
  });
});

describe('createExtraItem', () => {
  it('יוצר פריט מסומן עם שם נקי', () => {
    const item = createExtraItem('cat-dairy', '  יוגורט  ');
    expect(item).toMatchObject({ categoryId: 'cat-dairy', name: 'יוגורט', checked: true });
    expect(item?.id).toBeTruthy();
  });

  it('מחזיר null לשם ריק', () => {
    expect(createExtraItem('cat-dairy', '   ')).toBeNull();
  });
});

describe('addExtraItem', () => {
  it('מוסיף בסוף הרשימה', () => {
    const state = makeState([], [makeExtra('e1', 'יוגורט')]);
    const next = addExtraItem(state, makeExtra('e2', 'שמנת'));
    expect(next.currentList.extraItems.map((item) => item.id)).toEqual(['e1', 'e2']);
  });

  it('מתעלם מפריט של קטגוריה שלא קיימת', () => {
    const state = makeState();
    const next = addExtraItem(state, { ...makeExtra('e1', 'יוגורט'), categoryId: 'ghost' });
    expect(next).toBe(state);
  });
});

describe('toggleExtraItem', () => {
  it('מבטל ומחזיר סימון של פריט לפעם הזאת', () => {
    const state = makeState([], [makeExtra('e1', 'יוגורט')]);
    const unchecked = toggleExtraItem(state, 'e1');
    expect(isExtraChecked(unchecked, 'e1')).toBe(false);
    expect(isExtraChecked(toggleExtraItem(unchecked, 'e1'), 'e1')).toBe(true);
    expect(isExtraChecked(state, 'e1')).toBe(true);
  });
});
