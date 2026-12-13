import type { AppState, ListGroup } from './types';

export type { ListGroup };

/** הפריטים המסומנים (קבועים ואז לפעם הזאת), לפי סדר הקטגוריות. קטגוריה בלי פריטים מסומנים לא נכללת. */
export function collectCheckedGroups(state: AppState): ListGroup[] {
  const checked = new Set(state.currentList.checkedItemIds);
  return state.categories
    .map((category) => ({
      categoryName: category.name,
      items: [
        ...category.items.filter((item) => checked.has(item.id)).map((item) => item.name),
        ...state.currentList.extraItems
          .filter((item) => item.categoryId === category.id && item.checked)
          .map((item) => item.name),
      ],
    }))
    .filter((group) => group.items.length > 0);
}

/** הסמל משני צידי שם הקטגוריה בטקסט המועתק, כדי שהשם יבלוט בין הפריטים. */
export const CATEGORY_MARK = '──';

/**
 * הטקסט לפי בקשת המשתמש: שם הקטגוריה בין שני סמלים (── שם ──), מתחתיו פריט בכל שורה בלי סימן לפניו,
 * ושורה ריקה בין קטגוריות. בלי פריטים מסומנים — מחרוזת ריקה.
 */
export function formatGroups(groups: readonly ListGroup[]): string {
  return groups
    .map((group) => [`${CATEGORY_MARK} ${group.categoryName} ${CATEGORY_MARK}`, ...group.items].join('\n'))
    .join('\n\n');
}

export function countItems(groups: readonly ListGroup[]): number {
  return groups.reduce((sum, group) => sum + group.items.length, 0);
}

/** "פריט אחד" / "5 פריטים". */
export function itemsLabel(count: number): string {
  return count === 1 ? 'פריט אחד' : `${count} פריטים`;
}

/** תאריך בפורמט ישראלי: 12.12.2026 (לפי השעון המקומי). */
export function formatDate(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${day}.${month}.${date.getFullYear()}`;
}

/** הטקסט המלא להעתקה או לשיתוף: כותרת עם תאריך, שורה ריקה, והקטגוריות. */
export function formatListText(groups: readonly ListGroup[], date: Date): string {
  return `🛒 רשימת קניות ${formatDate(date)}\n\n${formatGroups(groups)}`;
}
