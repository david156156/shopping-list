import { collectCheckedGroups } from './format';
import { createId } from './id';
import {
  HISTORY_DAYS,
  MAX_MENU_LENGTH,
  MAX_NAME_LENGTH,
  TAB_COLOR_COUNT,
  type AppState,
  type Category,
  type CurrentList,
  type ExtraItem,
} from './types';

/** רשימה ריקה חדשה (בלי סימונים, בלי פריטים לפעם הזאת ובלי תפריט). */
export function createEmptyList(now: Date = new Date()): CurrentList {
  return { createdAt: now.toISOString(), checkedItemIds: [], extraItems: [], menu: '' };
}

/** שומר את התפריט השבועי (טקסט חופשי, מוגבל באורך). */
export function setMenu(state: AppState, text: string): AppState {
  const menu = text.slice(0, MAX_MENU_LENGTH);
  if (menu === state.currentList.menu) return state;
  return { ...state, currentList: { ...state.currentList, menu } };
}

// ---------- שמות ----------

/** מנקה שם פריט: רווחים כפולים וירידות שורה הופכים לרווח אחד, ואורך מוגבל. */
export function normalizeName(text: string): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME_LENGTH).trim();
}

/** מפרק טקסט עם ירידות שורה (למשל מהדבקה) לשמות פריטים נפרדים, בלי שורות ריקות. */
export function splitToNames(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map(normalizeName)
    .filter((name) => name !== '');
}

// ---------- פריטים קבועים ----------

export function isItemChecked(state: AppState, itemId: string): boolean {
  return state.currentList.checkedItemIds.includes(itemId);
}

/** מסמן פריט קבוע או מבטל את הסימון שלו. מחזיר מצב חדש (לא משנה את הקיים). */
export function toggleItem(state: AppState, itemId: string): AppState {
  const checked = state.currentList.checkedItemIds;
  const checkedItemIds = checked.includes(itemId)
    ? checked.filter((id) => id !== itemId)
    : [...checked, itemId];
  return { ...state, currentList: { ...state.currentList, checkedItemIds } };
}

// ---------- פריטים לפעם הזאת ----------

/** יוצר פריט לפעם הזאת (מסומן). מחזיר null לשם ריק. */
export function createExtraItem(categoryId: string, text: string): ExtraItem | null {
  const name = normalizeName(text);
  if (name === '') return null;
  return { id: createId(), categoryId, name, checked: true };
}

/** מוסיף פריט לפעם הזאת. קטגוריה שלא קיימת — המצב לא משתנה. */
export function addExtraItem(state: AppState, item: ExtraItem): AppState {
  if (!state.categories.some((category) => category.id === item.categoryId)) return state;
  return {
    ...state,
    currentList: { ...state.currentList, extraItems: [...state.currentList.extraItems, item] },
  };
}

export function isExtraChecked(state: AppState, extraId: string): boolean {
  return state.currentList.extraItems.some((item) => item.id === extraId && item.checked);
}

/** מסמן פריט לפעם הזאת או מבטל את הסימון שלו. */
export function toggleExtraItem(state: AppState, extraId: string): AppState {
  const extraItems = state.currentList.extraItems.map((item) =>
    item.id === extraId ? { ...item, checked: !item.checked } : item,
  );
  return { ...state, currentList: { ...state.currentList, extraItems } };
}

export function renameExtraItem(state: AppState, extraId: string, text: string): AppState {
  const name = normalizeName(text);
  if (name === '') return state;
  const extraItems = state.currentList.extraItems.map((item) => (item.id === extraId ? { ...item, name } : item));
  return { ...state, currentList: { ...state.currentList, extraItems } };
}

export function deleteExtraItem(state: AppState, extraId: string): AppState {
  const extraItems = state.currentList.extraItems.filter((item) => item.id !== extraId);
  return { ...state, currentList: { ...state.currentList, extraItems } };
}

// ---------- עריכת פריטים קבועים ----------

function mapCategory(state: AppState, categoryId: string, update: (category: Category) => Category): AppState {
  return {
    ...state,
    categories: state.categories.map((category) => (category.id === categoryId ? update(category) : category)),
  };
}

/** מוסיף פריט קבוע בראש הקטגוריה. שם ריק או קטגוריה שלא קיימת — המצב לא משתנה. */
export function addFixedItem(state: AppState, categoryId: string, text: string): AppState {
  const name = normalizeName(text);
  if (name === '') return state;
  return mapCategory(state, categoryId, (category) => ({
    ...category,
    items: [{ id: createId(), name }, ...category.items],
  }));
}

/** מוסיף כמה פריטים קבועים בראש הקטגוריה, בסדר שבו נכתבו (למשל בהדבקה של כמה שורות). */
export function addFixedItems(state: AppState, categoryId: string, names: readonly string[]): AppState {
  return [...names].reverse().reduce((next, name) => addFixedItem(next, categoryId, name), state);
}

/** מזיז פריט קבוע למקום אחר באותה קטגוריה (גרירה). מקום מחוץ לטווח — נצמד לקצה. */
export function moveFixedItem(state: AppState, categoryId: string, itemId: string, toIndex: number): AppState {
  const category = state.categories.find((c) => c.id === categoryId);
  const from = category?.items.findIndex((item) => item.id === itemId) ?? -1;
  if (!category || from === -1) return state;

  const to = Math.max(0, Math.min(toIndex, category.items.length - 1));
  if (to === from) return state;

  const items = [...category.items];
  const [moved] = items.splice(from, 1);
  if (!moved) return state;
  items.splice(to, 0, moved);
  return mapCategory(state, categoryId, (c) => ({ ...c, items }));
}

/** משנה שם של פריט קבוע. שם ריק — המצב לא משתנה. */
export function renameFixedItem(state: AppState, itemId: string, text: string): AppState {
  const name = normalizeName(text);
  if (name === '') return state;
  return {
    ...state,
    categories: state.categories.map((category) => ({
      ...category,
      items: category.items.map((item) => (item.id === itemId ? { ...item, name } : item)),
    })),
  };
}

/** מוחק פריט קבוע, וגם את הסימון שלו ברשימה הנוכחית. */
export function deleteFixedItem(state: AppState, itemId: string): AppState {
  return {
    ...state,
    categories: state.categories.map((category) => ({
      ...category,
      items: category.items.filter((item) => item.id !== itemId),
    })),
    currentList: {
      ...state.currentList,
      checkedItemIds: state.currentList.checkedItemIds.filter((id) => id !== itemId),
    },
  };
}

// ---------- קטגוריות ----------

/** מוסיף קטגוריה ריקה בסוף, עם הצבע הבא אחרי הקטגוריה האחרונה. שם ריק — המצב לא משתנה. */
export function addCategory(state: AppState, text: string): AppState {
  const name = normalizeName(text);
  if (name === '') return state;
  const last = state.categories.at(-1);
  const colorIndex = last ? (last.colorIndex + 1) % TAB_COLOR_COUNT : 0;
  const category: Category = { id: createId(), name, colorIndex, collapsed: false, items: [] };
  return { ...state, categories: [...state.categories, category] };
}

export function renameCategory(state: AppState, categoryId: string, text: string): AppState {
  const name = normalizeName(text);
  if (name === '') return state;
  return mapCategory(state, categoryId, (category) => ({ ...category, name }));
}

/** מוחק קטגוריה עם כל הפריטים שלה — הקבועים, הסימונים והפריטים לפעם הזאת. */
export function deleteCategory(state: AppState, categoryId: string): AppState {
  const category = state.categories.find((c) => c.id === categoryId);
  if (!category) return state;
  const removedItemIds = new Set(category.items.map((item) => item.id));
  return {
    ...state,
    categories: state.categories.filter((c) => c.id !== categoryId),
    currentList: {
      ...state.currentList,
      checkedItemIds: state.currentList.checkedItemIds.filter((id) => !removedItemIds.has(id)),
      extraItems: state.currentList.extraItems.filter((item) => item.categoryId !== categoryId),
    },
  };
}

/** מזיז קטגוריה מקום אחד קדימה (-1) או אחורה (+1). בקצוות — המצב לא משתנה. */
export function moveCategory(state: AppState, categoryId: string, direction: -1 | 1): AppState {
  const from = state.categories.findIndex((category) => category.id === categoryId);
  const to = from + direction;
  if (from === -1 || to < 0 || to >= state.categories.length) return state;
  const categories = [...state.categories];
  const [moved] = categories.splice(from, 1);
  if (!moved) return state;
  categories.splice(to, 0, moved);
  return { ...state, categories };
}

export function toggleCollapsed(state: AppState, categoryId: string): AppState {
  return mapCategory(state, categoryId, (category) => ({ ...category, collapsed: !category.collapsed }));
}

// ---------- רשימה חדשה והיסטוריה ----------

const DAY_MS = 24 * 60 * 60 * 1000;

/** מוחק מההיסטוריה רשימות שנסגרו לפני יותר מ-HISTORY_DAYS ימים. */
export function pruneHistory(state: AppState, now: Date = new Date()): AppState {
  const cutoff = now.getTime() - HISTORY_DAYS * DAY_MS;
  const history = state.history.filter((entry) => Date.parse(entry.closedAt) >= cutoff);
  return history.length === state.history.length ? state : { ...state, history };
}

/**
 * סוגר את הרשימה הנוכחית ופותח רשימה ריקה: הפריטים המסומנים והתפריט נשמרים בהיסטוריה (אם יש בכלל משהו),
 * הסימונים, הפריטים לפעם הזאת והתפריט מתאפסים. הפריטים הקבועים והקטגוריות נשארים.
 */
export function startNewList(state: AppState, now: Date = new Date()): AppState {
  const groups = collectCheckedGroups(state);
  const menu = state.currentList.menu.trim();
  const history =
    groups.length > 0 || menu !== ''
      ? [
          { id: createId(), createdAt: state.currentList.createdAt, closedAt: now.toISOString(), groups, menu },
          ...state.history,
        ]
      : state.history;
  return pruneHistory({ ...state, currentList: createEmptyList(now), history }, now);
}
