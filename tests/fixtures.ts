import type { AppState, ExtraItem } from '../src/types';

/** מצב קטן וידוע מראש לבדיקות: שתי קטגוריות. */
export function makeState(checkedItemIds: string[] = [], extraItems: ExtraItem[] = []): AppState {
  return {
    categories: [
      {
        id: 'cat-dairy',
        name: 'מוצרי חלב',
        colorIndex: 0,
        collapsed: false,
        items: [
          { id: 'milk', name: 'חלב' },
          { id: 'butter', name: 'חמאה' },
        ],
      },
      {
        id: 'cat-fruit',
        name: 'פירות',
        colorIndex: 5,
        collapsed: false,
        items: [{ id: 'apple', name: 'תפוחים' }],
      },
    ],
    currentList: { createdAt: '2026-12-11T10:00:00.000Z', checkedItemIds, extraItems, menu: '' },
    history: [],
  };
}

export function makeExtra(id: string, name: string, checked = true, categoryId = 'cat-dairy'): ExtraItem {
  return { id, categoryId, name, checked };
}
