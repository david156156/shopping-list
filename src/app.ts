import {
  addCategory,
  addExtraItem,
  addFixedItems,
  createExtraItem,
  deleteCategory,
  deleteExtraItem,
  deleteFixedItem,
  isExtraChecked,
  isItemChecked,
  moveCategory,
  moveFixedItem,
  renameCategory,
  renameExtraItem,
  renameFixedItem,
  splitToNames,
  toggleCollapsed,
  toggleExtraItem,
  toggleItem,
  pruneHistory,
  setMenu,
  startNewList,
} from './logic';
import { saveState, type StorageLike } from './storage';
import type { AppState } from './types';
import { renderBoard, renderCardFor } from './ui/board';
import { renderExtraItem, renderFixedItem, renderNewCategoryCard, setItemChecked } from './ui/categoryCard';
import { enableDragSort } from './ui/dragSort';
import { autoResize, isAdderKind, isEditorKind, type Editing, type EditorKind } from './ui/editing';
import { showNotice } from './ui/notice';

const SAVE_FAILED_NOTICE = 'השמירה בטלפון נכשלה — השינויים האחרונים עלולים לא להישמר.';

/** מה שהאפליקציה חושפת לחלקים שמחוץ ללוח (למשל הסרגל התחתון). */
export interface AppHandle {
  getState(): AppState;
  /** סוגר את הרשימה הנוכחית (שומר בהיסטוריה) ופותח רשימה חדשה. */
  newList(): void;
  /** שומר את התפריט השבועי (לא משנה את הלוח, אין צורך לצייר). */
  setMenu(text: string): void;
  /** מחליף את כל הנתונים (שחזור מגיבוי) ומצייר מחדש. */
  replaceState(next: AppState): void;
}

/** מפעיל את האפליקציה על הלוח: מחזיק את המצב, מצייר ומטפל בכל הלחיצות וההקלדות. */
export function startApp(board: HTMLElement, storage: StorageLike, initialState: AppState): AppHandle {
  // רשימות ישנות מ-60 יום נמחקות גם בכל פתיחה של האפליקציה.
  let state = pruneHistory(initialState);
  let editing: Editing = null;
  /** בזמן ציור מחדש שדה הכתיבה נמחק — זה לא "יציאה מהשדה" של המשתמשת. */
  let rendering = false;

  function commit(next: AppState): void {
    if (next === state) return;
    state = next;
    if (!saveState(storage, state)) showNotice(SAVE_FAILED_NOTICE);
  }

  /** סגירה ויזואלית של שדה שממתינה לסוף הלחיצה (ראו patchClosedEditor). */
  let pendingClose: (() => void) | null = null;
  let pendingCloseTimer: number | undefined;
  /** אם אחרי היציאה מהשדה לא מגיעה לחיצה (למשל מעבר לאפליקציה אחרת) — סוגרים אחרי זמן קצר. */
  const PENDING_CLOSE_FALLBACK_MS = 400;

  function flushPendingClose(): void {
    const close = pendingClose;
    pendingClose = null;
    window.clearTimeout(pendingCloseTimer);
    close?.();
  }

  function render(): void {
    // ציור מלא מחליף גם את השדה שממתין לסגירה.
    pendingClose = null;
    window.clearTimeout(pendingCloseTimer);
    rendering = true;
    renderBoard(board, state, editing);
    rendering = false;
    focusEditor();
  }

  function focusEditor(): void {
    const input = board.querySelector<HTMLTextAreaElement>('[data-editor]');
    if (!input) return;
    autoResize(input);
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }

  function startEditing(next: Editing): void {
    editing = next;
    render();
  }

  // ---------- שמירת מה שנכתב בשדה ----------

  /** מחיל על המצב את מה שנכתב בשדה (שינוי שם, או הוספת פריטים/קטגוריה). */
  function applyEditor(kind: EditorKind, id: string, value: string): AppState {
    switch (kind) {
      case 'item':
        return renameFixedItem(state, id, value);
      case 'extra':
        return renameExtraItem(state, id, value);
      case 'category':
        return renameCategory(state, id, value);
      case 'add-fixed':
        return addFixedItems(state, id, splitToNames(value));
      case 'add-extra':
        return splitToNames(value).reduce((next, name) => {
          const item = createExtraItem(id, name);
          return item ? addExtraItem(next, item) : next;
        }, state);
      case 'new-category':
        return addCategory(state, value);
    }
  }

  /** Enter: בשדה הוספה — מוסיף ונשאר לפריט הבא (Enter על שדה ריק סוגר); בשדה עריכה — שומר וסוגר. */
  function submitEditor(kind: EditorKind, id: string, value: string): void {
    if (isAdderKind(kind) && value.trim() === '') {
      startEditing(null);
      return;
    }

    const before = state;
    commit(applyEditor(kind, id, value));

    if (isAdderKind(kind)) {
      startEditing(editing); // אותו שדה, ריק, לפריט הבא
    } else if (kind === 'new-category' && state !== before) {
      // קטגוריה חדשה נפתחת ישר להוספת פריטים קבועים.
      const created = state.categories.at(-1);
      startEditing(created ? { kind: 'add-fixed', categoryId: created.id } : null);
    } else {
      startEditing(null);
    }
  }

  /**
   * סגירת שדה במקום, בלי לצייר את כל הלוח. נקראת רק אחרי שהלחיצה שגרמה ליציאה מהשדה טופלה —
   * אחרת השורות זזות בין תחילת הלחיצה לסופה, והלחיצה הולכת לאיבוד או נוחתת על פריט אחר.
   */
  function patchClosedEditor(input: HTMLTextAreaElement, kind: EditorKind, id: string): void {
    const row = input.closest('.item');
    const card = input.closest<HTMLElement>('.card');
    if (kind === 'item' && row) {
      const item = state.categories.flatMap((category) => category.items).find((i) => i.id === id);
      if (item) row.replaceWith(renderFixedItem(item, isItemChecked(state, id)));
    } else if (kind === 'extra' && row) {
      const item = state.currentList.extraItems.find((i) => i.id === id);
      if (item) row.replaceWith(renderExtraItem(item));
    } else if (isAdderKind(kind) && card) {
      // הפריטים שנוספו — מציירים רק את הכרטיס הזה מחדש.
      const fresh = renderCardFor(state, editing, id);
      if (fresh) card.replaceWith(fresh);
    } else if (kind === 'category' && card) {
      // רק הלשונית ושורת הכלים מתחלפות, כדי שלחיצה על פריט באותו כרטיס תעבוד.
      const fresh = renderCardFor(state, editing, id);
      const oldTab = card.querySelector('.card__tab');
      const oldToolbar = card.querySelector('.card__toolbar');
      const newTab = fresh?.querySelector('.card__tab');
      const newToolbar = fresh?.querySelector('.card__toolbar');
      if (oldTab && newTab) oldTab.replaceWith(newTab);
      if (oldToolbar && newToolbar) oldToolbar.replaceWith(newToolbar);
      card.classList.remove('card--editing');
    } else if (kind === 'new-category' && card) {
      const created = state.categories.at(-1);
      const createdCard = created && input.value.trim() !== '' ? renderCardFor(state, editing, created.id) : null;
      card.replaceWith(...(createdCard ? [createdCard] : []), renderNewCategoryCard(false));
    }
  }

  // ---------- לחיצות ----------

  function rowIds(target: Element): { row: HTMLElement | null; itemId?: string; extraId?: string } {
    const row = target.closest<HTMLElement>('.item');
    return { row, itemId: row?.dataset.itemId, extraId: row?.dataset.extraId };
  }

  function cardId(target: Element): string | undefined {
    return target.closest<HTMLElement>('.card')?.dataset.categoryId;
  }

  function handleClick(target: Element): void {
    const check = target.closest('.item__check');
    if (check) {
      const { row, itemId, extraId } = rowIds(check);
      if (row && itemId) {
        commit(toggleItem(state, itemId));
        setItemChecked(row, isItemChecked(state, itemId));
      } else if (row && extraId) {
        commit(toggleExtraItem(state, extraId));
        setItemChecked(row, isExtraChecked(state, extraId));
      }
      return;
    }

    const name = target.closest('.item__name');
    if (name) {
      const { itemId, extraId } = rowIds(name);
      if (itemId) startEditing({ kind: 'item', id: itemId });
      else if (extraId) startEditing({ kind: 'extra', id: extraId });
      return;
    }

    const deleteItem = target.closest('.item__delete');
    if (deleteItem) {
      const { itemId, extraId } = rowIds(deleteItem);
      if (itemId) commit(deleteFixedItem(state, itemId));
      else if (extraId) commit(deleteExtraItem(state, extraId));
      startEditing(null);
      return;
    }

    const categoryId = cardId(target);

    if (target.closest('.card__new-btn')) {
      startEditing({ kind: 'new-category' });
      return;
    }
    if (!categoryId) return;

    if (target.closest('.card__title-btn')) {
      startEditing({ kind: 'category', id: categoryId });
    } else if (target.closest('.card__toggle')) {
      commit(toggleCollapsed(state, categoryId));
      render();
    } else if (target.closest('.card__add-fixed')) {
      startEditing({ kind: 'add-fixed', categoryId });
    } else if (target.closest('.card__add-extra')) {
      startEditing({ kind: 'add-extra', categoryId });
    } else if (target.closest('.card__move')) {
      const direction = target.closest<HTMLElement>('.card__move')?.dataset.direction === '-1' ? -1 : 1;
      commit(moveCategory(state, categoryId, direction));
      render(); // נשארים במצב עריכת הקטגוריה
    } else if (target.closest('.card__delete')) {
      const category = state.categories.find((c) => c.id === categoryId);
      if (category && window.confirm(`למחוק את הקטגוריה "${category.name}" ואת כל הפריטים שבה?`)) {
        commit(deleteCategory(state, categoryId));
        startEditing(null);
      }
    }
  }

  // ---------- חיבור האירועים ----------

  function editorFrom(target: EventTarget | null): { input: HTMLTextAreaElement; kind: EditorKind; id: string } | null {
    if (!(target instanceof HTMLTextAreaElement)) return null;
    const kind = target.dataset.editor;
    if (!isEditorKind(kind)) return null;
    return { input: target, kind, id: target.dataset.id ?? '' };
  }

  board.addEventListener('click', (event) => {
    if (event.target instanceof Element) handleClick(event.target);
  });

  // כפתורים שמסומנים keep-focus לא מוציאים משדה הכתיבה (כדי שהלחיצה עליהם תגיע ליעדה).
  board.addEventListener('mousedown', (event) => {
    if (event.target instanceof Element && event.target.closest('.keep-focus')) event.preventDefault();
  });

  board.addEventListener('keydown', (event) => {
    const editor = editorFrom(event.target);
    if (!editor) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      submitEditor(editor.kind, editor.id, editor.input.value);
    } else if (event.key === 'Escape') {
      startEditing(null);
    }
  });

  board.addEventListener('input', (event) => {
    const editor = editorFrom(event.target);
    if (!editor) return;
    // גיבוי למקלדות שלא שולחות keydown של Enter, ולהדבקה של כמה שורות.
    if (editor.input.value.includes('\n')) submitEditor(editor.kind, editor.id, editor.input.value);
    else autoResize(editor.input);
  });

  // יציאה מהשדה: שומרים מיד, וסוגרים את השדה ויזואלית רק אחרי שהלחיצה הסתיימה.
  board.addEventListener('focusout', (event) => {
    const editor = editorFrom(event.target);
    if (!editor || rendering || editing === null) return;
    commit(applyEditor(editor.kind, editor.id, editor.input.value));
    editing = null;
    flushPendingClose();
    pendingClose = () => patchClosedEditor(editor.input, editor.kind, editor.id);
    pendingCloseTimer = window.setTimeout(flushPendingClose, PENDING_CLOSE_FALLBACK_MS);
  });

  // רץ אחרי הטיפול בלחיצה על הלוח (האזנה על document מגיעה אחרי ה-bubbling).
  document.addEventListener('click', flushPendingClose);

  // גרירת פריט קבוע בידית ⠿: ה-DOM כבר מסודר, שומרים את הסדר ומציירים מהמצב.
  enableDragSort(board, (categoryId, itemId, toIndex) => {
    commit(moveFixedItem(state, categoryId, itemId, toIndex));
    render();
  });

  // שומר מיד, כדי שבפעם הראשונה המזהים של הרשימה ההתחלתית יישארו קבועים.
  if (!saveState(storage, state)) showNotice(SAVE_FAILED_NOTICE);
  render();

  return {
    getState: () => state,
    newList: () => {
      commit(startNewList(state));
      editing = null;
      render();
      window.scrollTo({ top: 0 });
    },
    setMenu: (text) => commit(setMenu(state, text)),
    replaceState: (next) => {
      commit(pruneHistory(next));
      editing = null;
      render();
    },
  };
}
