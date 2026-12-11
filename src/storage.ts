import { createEmptyList } from './logic';
import { createSeedCategories } from './seed';
import {
  MAX_MENU_LENGTH,
  TAB_COLOR_COUNT,
  type AppState,
  type Category,
  type CurrentList,
  type ExtraItem,
  type FixedItem,
  type HistoryEntry,
  type ListGroup,
} from './types';

export const STORAGE_KEY = 'shopping-list:state';
/** כשהנתונים השמורים פגומים, הטקסט המקורי נשמר כאן כדי שלא ילך לאיבוד. */
export const CORRUPT_BACKUP_KEY = 'shopping-list:corrupt-backup';
const SCHEMA_VERSION = 1;

/** החלק מ-localStorage שאנחנו צריכים (מאפשר להחליף אותו בבדיקות). */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface LoadResult {
  state: AppState;
  /** הודעה למשתמשת, אם משהו לא תקין. */
  notice?: string;
}

// ---------- בדיקות תקינות ----------

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

function parseItem(value: unknown): FixedItem | null {
  if (!isRecord(value) || !isNonEmptyString(value.id) || !isNonEmptyString(value.name)) return null;
  return { id: value.id, name: value.name };
}

function parseCategory(value: unknown): Category | null {
  if (!isRecord(value) || !isNonEmptyString(value.id) || !isNonEmptyString(value.name)) return null;
  if (!Array.isArray(value.items)) return null;

  const items: FixedItem[] = [];
  for (const rawItem of value.items) {
    const item = parseItem(rawItem);
    if (!item) return null;
    items.push(item);
  }

  const colorIndex =
    typeof value.colorIndex === 'number' && Number.isInteger(value.colorIndex) && value.colorIndex >= 0
      ? value.colorIndex % TAB_COLOR_COUNT
      : 0;

  return {
    id: value.id,
    name: value.name,
    colorIndex,
    collapsed: value.collapsed === true,
    items,
  };
}

function parseExtraItem(value: unknown, knownCategoryIds: ReadonlySet<string>): ExtraItem | null {
  if (!isRecord(value) || !isNonEmptyString(value.id) || !isNonEmptyString(value.name)) return null;
  if (!isNonEmptyString(value.categoryId) || !knownCategoryIds.has(value.categoryId)) return null;
  return { id: value.id, categoryId: value.categoryId, name: value.name, checked: value.checked !== false };
}

function parseCurrentList(
  value: unknown,
  knownItemIds: ReadonlySet<string>,
  knownCategoryIds: ReadonlySet<string>,
): CurrentList | null {
  if (!isRecord(value) || !isNonEmptyString(value.createdAt)) return null;
  if (Number.isNaN(Date.parse(value.createdAt))) return null;
  if (!Array.isArray(value.checkedItemIds)) return null;

  // מזהים של פריטים שכבר לא קיימים, או כפולים — פשוט מסוננים.
  const checkedItemIds = [
    ...new Set(value.checkedItemIds.filter((id): id is string => typeof id === 'string' && knownItemIds.has(id))),
  ];

  // שדה שנוסף בשלב 3: אם חסר — אין פריטים לפעם הזאת. פריט פגום או של קטגוריה שנמחקה — מסונן.
  const rawExtras: unknown[] = Array.isArray(value.extraItems) ? value.extraItems : [];
  const extraItems = rawExtras
    .map((raw) => parseExtraItem(raw, knownCategoryIds))
    .filter((item): item is ExtraItem => item !== null);

  return { createdAt: value.createdAt, checkedItemIds, extraItems, menu: parseMenu(value.menu) };
}

/** שדה שנוסף בשלב 7: אם חסר או לא טקסט — תפריט ריק. */
function parseMenu(value: unknown): string {
  return typeof value === 'string' ? value.slice(0, MAX_MENU_LENGTH) : '';
}

function isIsoDate(value: unknown): value is string {
  return isNonEmptyString(value) && !Number.isNaN(Date.parse(value));
}

function parseListGroup(value: unknown): ListGroup | null {
  if (!isRecord(value) || !isNonEmptyString(value.categoryName) || !Array.isArray(value.items)) return null;
  const items = value.items.filter(isNonEmptyString);
  return items.length > 0 ? { categoryName: value.categoryName, items } : null;
}

function parseHistoryEntry(value: unknown): HistoryEntry | null {
  if (!isRecord(value) || !isNonEmptyString(value.id)) return null;
  if (!isIsoDate(value.createdAt) || !isIsoDate(value.closedAt) || !Array.isArray(value.groups)) return null;
  const groups = value.groups.map(parseListGroup).filter((group): group is ListGroup => group !== null);
  const menu = parseMenu(value.menu);
  // רשומה בלי פריטים ובלי תפריט אין בה כלום — מסוננת.
  if (groups.length === 0 && menu.trim() === '') return null;
  return { id: value.id, createdAt: value.createdAt, closedAt: value.closedAt, groups, menu };
}

/** שדה שנוסף בשלב 6: אם חסר — היסטוריה ריקה. רשומה פגומה מסוננת (לא מפילה את כל הטעינה). */
function parseHistory(value: unknown): HistoryEntry[] {
  if (!Array.isArray(value)) return [];
  return value.map(parseHistoryEntry).filter((entry): entry is HistoryEntry => entry !== null);
}

/** ממיר טקסט שמור למצב תקין, או null אם הוא פגום. */
export function parseState(raw: string): AppState | null {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(data) || data.version !== SCHEMA_VERSION || !Array.isArray(data.categories)) return null;

  const categories: Category[] = [];
  for (const rawCategory of data.categories) {
    const category = parseCategory(rawCategory);
    if (!category) return null;
    categories.push(category);
  }

  const knownItemIds = new Set(categories.flatMap((category) => category.items.map((item) => item.id)));
  const knownCategoryIds = new Set(categories.map((category) => category.id));
  const currentList = parseCurrentList(data.currentList, knownItemIds, knownCategoryIds);
  if (!currentList) return null;

  return { categories, currentList, history: parseHistory(data.history) };
}

export function serializeState(state: AppState): string {
  return JSON.stringify({ version: SCHEMA_VERSION, ...state });
}

// ---------- טעינה ושמירה ----------

function createInitialState(): AppState {
  return { categories: createSeedCategories(), currentList: createEmptyList(), history: [] };
}

/** טוען את המצב השמור. בפעם הראשונה, או אם הנתונים פגומים, מתחיל מהרשימה ההתחלתית. */
export function loadState(storage: StorageLike): LoadResult {
  let raw: string | null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return {
      state: createInitialState(),
      notice: 'השמירה בטלפון לא זמינה כרגע — השינויים לא יישמרו.',
    };
  }

  if (raw === null) return { state: createInitialState() };

  const state = parseState(raw);
  if (state) return { state };

  try {
    storage.setItem(CORRUPT_BACKUP_KEY, raw);
  } catch {
    // אין מה לעשות יותר — ממשיכים עם רשימה התחלתית.
  }
  return {
    state: createInitialState(),
    notice: 'הנתונים השמורים היו פגומים, ולכן הרשימה התחילה מחדש. עותק של הנתונים הישנים נשמר.',
  };
}

/** שומר את המצב. מחזיר false אם השמירה נכשלה (למשל אחסון מלא או חסום). */
export function saveState(storage: StorageLike, state: AppState): boolean {
  try {
    storage.setItem(STORAGE_KEY, serializeState(state));
    return true;
  } catch {
    return false;
  }
}
