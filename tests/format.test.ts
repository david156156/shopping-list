import { describe, expect, it } from 'vitest';
import { collectCheckedGroups, countItems, formatDate, formatGroups, formatListText, itemsLabel } from '../src/format';
import { makeExtra, makeState } from './fixtures';

describe('collectCheckedGroups', () => {
  it('רק פריטים מסומנים, לפי סדר הקטגוריות והפריטים, קבועים לפני פריטים לפעם הזאת', () => {
    const state = makeState(
      ['apple', 'butter', 'milk'],
      [makeExtra('e1', 'יוגורט'), makeExtra('e2', 'שמנת', false), makeExtra('e3', 'בננות', true, 'cat-fruit')],
    );
    expect(collectCheckedGroups(state)).toEqual([
      { categoryName: 'מוצרי חלב', items: ['חלב', 'חמאה', 'יוגורט'] },
      { categoryName: 'פירות', items: ['תפוחים', 'בננות'] },
    ]);
  });

  it('קטגוריה בלי פריטים מסומנים לא נכללת', () => {
    expect(collectCheckedGroups(makeState(['apple']))).toEqual([{ categoryName: 'פירות', items: ['תפוחים'] }]);
  });

  it('בלי סימונים — רשימה ריקה', () => {
    expect(collectCheckedGroups(makeState())).toEqual([]);
  });
});

describe('formatGroups', () => {
  it('מעצב לוואטסאפ: כותרת מודגשת, מקפים ושורה ריקה בין קטגוריות', () => {
    const text = formatGroups([
      { categoryName: 'מוצרי חלב', items: ['חלב', 'חמאה'] },
      { categoryName: 'פירות', items: ['תפוחים'] },
    ]);
    expect(text).toBe('── מוצרי חלב ──\nחלב\nחמאה\n\n── פירות ──\nתפוחים');
  });

  it('בלי קבוצות — מחרוזת ריקה', () => {
    expect(formatGroups([])).toBe('');
  });
});

describe('countItems', () => {
  it('סופר את כל הפריטים', () => {
    expect(countItems([{ categoryName: 'א', items: ['1', '2'] }, { categoryName: 'ב', items: ['3'] }])).toBe(3);
  });
});

describe('formatDate', () => {
  it('מוסיף אפסים מובילים', () => {
    expect(formatDate(new Date(2026, 0, 5))).toBe('05.01.2026');
  });
});

describe('formatListText', () => {
  it('מוסיף כותרת עם תאריך ושורה ריקה לפני הקטגוריות', () => {
    const text = formatListText([{ categoryName: 'פירות', items: ['תפוחים'] }], new Date(2026, 11, 12));
    expect(text).toBe('🛒 רשימת קניות 12.12.2026\n\n── פירות ──\nתפוחים');
  });
});

describe('itemsLabel', () => {
  it('יחיד ורבים', () => {
    expect(itemsLabel(1)).toBe('פריט אחד');
    expect(itemsLabel(4)).toBe('4 פריטים');
  });
});
