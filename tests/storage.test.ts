import { describe, expect, it } from 'vitest';
import {
  CORRUPT_BACKUP_KEY,
  STORAGE_KEY,
  loadState,
  parseState,
  saveState,
  serializeState,
  type StorageLike,
} from '../src/storage';
import { makeExtra, makeState } from './fixtures';

function memoryStorage(initial: Record<string, string> = {}): StorageLike & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => {
      data[key] = value;
    },
  };
}

const throwingStorage: StorageLike = {
  getItem: () => {
    throw new Error('blocked');
  },
  setItem: () => {
    throw new Error('blocked');
  },
};

describe('parseState', () => {
  it('קורא חזרה מצב ששמרנו', () => {
    const state = makeState(['milk']);
    expect(parseState(serializeState(state))).toEqual(state);
  });

  it('מחזיר null לטקסט שאינו JSON', () => {
    expect(parseState('not json')).toBeNull();
  });

  it('מחזיר null לגרסה לא מוכרת', () => {
    const raw = JSON.stringify({ ...JSON.parse(serializeState(makeState())), version: 99 });
    expect(parseState(raw)).toBeNull();
  });

  it('מחזיר null כשלפריט חסר שם', () => {
    const data = JSON.parse(serializeState(makeState()));
    data.categories[0].items[0].name = '';
    expect(parseState(JSON.stringify(data))).toBeNull();
  });

  it('מסנן סימונים של פריטים שלא קיימים ומסיר כפילויות', () => {
    const raw = serializeState(makeState(['milk', 'ghost', 'milk', 'butter']));
    expect(parseState(raw)?.currentList.checkedItemIds).toEqual(['milk', 'butter']);
  });

  it('משלים ערכי ברירת מחדל לצבע ולקיפול', () => {
    const data = JSON.parse(serializeState(makeState()));
    delete data.categories[0].colorIndex;
    delete data.categories[0].collapsed;
    const category = parseState(JSON.stringify(data))?.categories[0];
    expect(category?.colorIndex).toBe(0);
    expect(category?.collapsed).toBe(false);
  });
});

describe('loadState', () => {
  it('בפעם הראשונה מתחיל מהרשימה ההתחלתית בלי הודעה', () => {
    const result = loadState(memoryStorage());
    expect(result.notice).toBeUndefined();
    expect(result.state.categories.length).toBeGreaterThan(0);
    expect(result.state.currentList.checkedItemIds).toEqual([]);
  });

  it('טוען מצב שמור', () => {
    const state = makeState(['butter']);
    const result = loadState(memoryStorage({ [STORAGE_KEY]: serializeState(state) }));
    expect(result.state).toEqual(state);
  });

  it('כשהנתונים פגומים: שומר עותק, מתחיל מחדש ומציג הודעה', () => {
    const storage = memoryStorage({ [STORAGE_KEY]: '{broken' });
    const result = loadState(storage);
    expect(storage.data[CORRUPT_BACKUP_KEY]).toBe('{broken');
    expect(result.notice).toBeDefined();
    expect(result.state.categories.length).toBeGreaterThan(0);
  });

  it('כשהאחסון חסום: עובד בלי שמירה ומציג הודעה', () => {
    const result = loadState(throwingStorage);
    expect(result.notice).toBeDefined();
    expect(result.state.categories.length).toBeGreaterThan(0);
  });
});

describe('saveState', () => {
  it('שומר ומחזיר true', () => {
    const storage = memoryStorage();
    expect(saveState(storage, makeState(['milk']))).toBe(true);
    expect(parseState(storage.data[STORAGE_KEY] ?? '')).toEqual(makeState(['milk']));
  });

  it('מחזיר false כשהשמירה נכשלת', () => {
    expect(saveState(throwingStorage, makeState())).toBe(false);
  });
});

describe('parseState — פריטים לפעם הזאת', () => {
  it('קורא חזרה פריטים לפעם הזאת', () => {
    const state = makeState([], [makeExtra('e1', 'יוגורט', false)]);
    expect(parseState(serializeState(state))).toEqual(state);
  });

  it('נתונים משלב 2 בלי extraItems — נטענים עם רשימה ריקה', () => {
    const data = JSON.parse(serializeState(makeState(['milk'])));
    delete data.currentList.extraItems;
    expect(parseState(JSON.stringify(data))?.currentList.extraItems).toEqual([]);
  });

  it('מסנן פריט לפעם הזאת של קטגוריה שלא קיימת או בלי שם', () => {
    const data = JSON.parse(serializeState(makeState([], [makeExtra('e1', 'יוגורט')])));
    data.currentList.extraItems.push({ id: 'e2', categoryId: 'ghost', name: 'x', checked: true });
    data.currentList.extraItems.push({ id: 'e3', categoryId: 'cat-dairy', name: '', checked: true });
    expect(parseState(JSON.stringify(data))?.currentList.extraItems.map((item: { id: string }) => item.id)).toEqual(['e1']);
  });
});
