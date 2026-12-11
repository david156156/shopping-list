import { describe, expect, it } from 'vitest';
import {
  addCategory,
  addFixedItem,
  addFixedItems,
  moveFixedItem,
  deleteCategory,
  deleteExtraItem,
  deleteFixedItem,
  moveCategory,
  renameCategory,
  renameExtraItem,
  renameFixedItem,
  toggleCollapsed,
} from '../src/logic';
import { makeExtra, makeState } from './fixtures';

const ids = (items: ReadonlyArray<{ id: string }>): string[] => items.map((item) => item.id);

describe('פריטים קבועים', () => {
  it('addFixedItem מנקה את השם', () => {
    const next = addFixedItem(makeState(), 'cat-dairy', '  יוגורט ');
    const items = next.categories[0]?.items ?? [];
    expect(items).toHaveLength(3);
    expect(items[0]?.name).toBe('יוגורט');
  });

  it('addFixedItem מתעלם משם ריק', () => {
    const state = makeState();
    expect(addFixedItem(state, 'cat-dairy', '  ')).toBe(state);
  });

  it('renameFixedItem משנה שם, ומתעלם משם ריק', () => {
    const renamed = renameFixedItem(makeState(), 'milk', 'חלב 3%');
    expect(renamed.categories[0]?.items[0]?.name).toBe('חלב 3%');
    expect(renameFixedItem(renamed, 'milk', ' ').categories[0]?.items[0]?.name).toBe('חלב 3%');
  });

  it('deleteFixedItem מוחק את הפריט ואת הסימון שלו', () => {
    const next = deleteFixedItem(makeState(['milk', 'butter']), 'milk');
    expect(ids(next.categories[0]?.items ?? [])).toEqual(['butter']);
    expect(next.currentList.checkedItemIds).toEqual(['butter']);
  });
});

describe('פריטים לפעם הזאת', () => {
  it('renameExtraItem משנה שם, ומתעלם משם ריק', () => {
    const state = makeState([], [makeExtra('e1', 'יוגורט')]);
    expect(renameExtraItem(state, 'e1', 'שמנת').currentList.extraItems[0]?.name).toBe('שמנת');
    expect(renameExtraItem(state, 'e1', '').currentList.extraItems[0]?.name).toBe('יוגורט');
  });

  it('deleteExtraItem מוחק', () => {
    const state = makeState([], [makeExtra('e1', 'יוגורט'), makeExtra('e2', 'שמנת')]);
    expect(ids(deleteExtraItem(state, 'e1').currentList.extraItems)).toEqual(['e2']);
  });
});

describe('קטגוריות', () => {
  it('addCategory מוסיף בסוף עם הצבע הבא (וחוזר להתחלה אחרי האחרון)', () => {
    const next = addCategory(makeState(), 'ניקיון');
    const added = next.categories.at(-1);
    expect(added?.name).toBe('ניקיון');
    expect(added?.items).toEqual([]);
    expect(added?.colorIndex).toBe(0); // אחרי צבע 5 חוזרים ל-0
  });

  it('addCategory מתעלם משם ריק', () => {
    const state = makeState();
    expect(addCategory(state, '   ')).toBe(state);
  });

  it('renameCategory משנה שם, ומתעלם משם ריק', () => {
    const renamed = renameCategory(makeState(), 'cat-fruit', 'פירות העונה');
    expect(renamed.categories[1]?.name).toBe('פירות העונה');
    expect(renameCategory(renamed, 'cat-fruit', '').categories[1]?.name).toBe('פירות העונה');
  });

  it('deleteCategory מוחק את הקטגוריה, את הסימונים שלה ואת הפריטים לפעם הזאת שלה', () => {
    const state = makeState(
      ['milk', 'apple'],
      [makeExtra('e1', 'יוגורט'), makeExtra('e2', 'בננות', true, 'cat-fruit')],
    );
    const next = deleteCategory(state, 'cat-dairy');
    expect(ids(next.categories)).toEqual(['cat-fruit']);
    expect(next.currentList.checkedItemIds).toEqual(['apple']);
    expect(ids(next.currentList.extraItems)).toEqual(['e2']);
  });

  it('moveCategory מזיז קדימה ואחורה', () => {
    const state = makeState();
    expect(ids(moveCategory(state, 'cat-fruit', -1).categories)).toEqual(['cat-fruit', 'cat-dairy']);
    expect(ids(moveCategory(state, 'cat-dairy', 1).categories)).toEqual(['cat-fruit', 'cat-dairy']);
  });

  it('moveCategory בקצוות לא משנה כלום', () => {
    const state = makeState();
    expect(moveCategory(state, 'cat-dairy', -1)).toBe(state);
    expect(moveCategory(state, 'cat-fruit', 1)).toBe(state);
    expect(moveCategory(state, 'ghost', 1)).toBe(state);
  });

  it('toggleCollapsed מקפל ופותח', () => {
    const collapsed = toggleCollapsed(makeState(), 'cat-dairy');
    expect(collapsed.categories[0]?.collapsed).toBe(true);
    expect(toggleCollapsed(collapsed, 'cat-dairy').categories[0]?.collapsed).toBe(false);
  });
});

describe('הוספה וגרירה של פריטים קבועים', () => {
  it('addFixedItem מוסיף בראש הקטגוריה', () => {
    const items = addFixedItem(makeState(), 'cat-dairy', 'יוגורט').categories[0]?.items ?? [];
    expect(items.map((item) => item.name)).toEqual(['יוגורט', 'חלב', 'חמאה']);
  });

  it('addFixedItems מוסיף כמה פריטים בראש, בסדר שבו נכתבו', () => {
    const items = addFixedItems(makeState(), 'cat-dairy', ['יוגורט', 'שמנת']).categories[0]?.items ?? [];
    expect(items.map((item) => item.name)).toEqual(['יוגורט', 'שמנת', 'חלב', 'חמאה']);
  });

  it('moveFixedItem מזיז למטה ולמעלה', () => {
    const state = addFixedItem(makeState(), 'cat-dairy', 'יוגורט'); // יוגורט, חלב, חמאה
    const yogurtId = state.categories[0]?.items[0]?.id ?? '';
    expect(ids(moveFixedItem(state, 'cat-dairy', yogurtId, 2).categories[0]?.items ?? []).at(-1)).toBe(yogurtId);
    expect(ids(moveFixedItem(state, 'cat-dairy', 'butter', 0).categories[0]?.items ?? [])[0]).toBe('butter');
  });

  it('moveFixedItem: מקום מחוץ לטווח נצמד לקצה, ופריט/קטגוריה לא קיימים לא משנים כלום', () => {
    const state = makeState();
    expect(ids(moveFixedItem(state, 'cat-dairy', 'milk', 99).categories[0]?.items ?? [])).toEqual(['butter', 'milk']);
    expect(moveFixedItem(state, 'cat-dairy', 'milk', 0)).toBe(state);
    expect(moveFixedItem(state, 'cat-dairy', 'ghost', 1)).toBe(state);
    expect(moveFixedItem(state, 'ghost', 'milk', 1)).toBe(state);
  });
});
