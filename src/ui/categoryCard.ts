import type { Category, ExtraItem, FixedItem } from '../types';
import { el } from './dom';
import type { Editing, EditorKind } from './editing';

/** מה שהכרטיס צריך לדעת מעבר לקטגוריה עצמה. */
export interface CardContext {
  checkedItemIds: ReadonlySet<string>;
  extraItems: readonly ExtraItem[];
  editing: Editing;
  isFirst: boolean;
  isLast: boolean;
}

/** מאפשר ירידת שורה אחרי "/" (למשל "שוקו/מוקה/בננה") — רק לתצוגה, לא לשמירה או להעתקה. */
function withSlashBreaks(text: string): string {
  return text.replaceAll('/', '/​');
}

/** כפתור קטן. keepFocus — לחיצה עליו לא מוציאה משדה הכתיבה (למשל ✕ או חיצים בזמן עריכה). */
function button(className: string, text: string, label: string, keepFocus = false): HTMLButtonElement {
  const result = el('button', keepFocus ? `${className} keep-focus` : className, text);
  result.type = 'button';
  result.setAttribute('aria-label', label);
  return result;
}

/** שדה כתיבה (textarea של שורה אחת שגדלה עם הטקסט). */
function editorInput(kind: EditorKind, id: string, value: string, placeholder: string, label: string): HTMLTextAreaElement {
  const input = el('textarea', 'editor-input');
  input.rows = 1;
  input.value = value;
  input.placeholder = placeholder;
  input.dataset.editor = kind;
  input.dataset.id = id;
  input.setAttribute('aria-label', label);
  input.setAttribute('enterkeyhint', kind === 'add-fixed' || kind === 'add-extra' ? 'next' : 'done');
  return input;
}

// ---------- פריטים ----------

/** מעדכן את מראה הפריט (מסומן או לא) בלי לבנות אותו מחדש. */
export function setItemChecked(row: HTMLElement, checked: boolean): void {
  row.classList.toggle('item--checked', checked);
  row.querySelector('.item__check')?.setAttribute('aria-checked', String(checked));
}

function checkButton(name: string): HTMLButtonElement {
  const check = button('item__check', '', `סמן ${name}`);
  check.setAttribute('role', 'checkbox');
  return check;
}

/** שורת פריט: עיגול, ושם (או שדה עריכה עם ✕ למחיקה). */
function renderItemRow(kind: 'item' | 'extra', id: string, name: string, checked: boolean, isEditing: boolean): HTMLLIElement {
  const row = el('li', kind === 'extra' ? 'item item--extra' : 'item');
  if (kind === 'extra') row.dataset.extraId = id;
  else row.dataset.itemId = id;

  if (isEditing) {
    row.classList.add('item--editing');
    row.append(
      checkButton(name),
      editorInput(kind, id, name, 'שם הפריט', `עריכת ${name}`),
      button('item__delete', '✕', `מחק ${name}`, true),
    );
  } else {
    const nameButton = el('button', 'item__name', withSlashBreaks(name));
    nameButton.type = 'button';
    row.append(checkButton(name), nameButton);
    // ידית גרירה — רק לפריטים קבועים (הסדר שלהם נשמר לרשימות הבאות).
    if (kind === 'item') {
      const handle = el('span', 'item__handle', '⠿');
      handle.setAttribute('aria-hidden', 'true');
      row.append(handle);
    }
  }

  setItemChecked(row, checked);
  return row;
}

export function renderFixedItem(item: FixedItem, checked: boolean, isEditing = false): HTMLLIElement {
  return renderItemRow('item', item.id, item.name, checked, isEditing);
}

/** פריט לפעם הזאת — מוצג בצבע אחר. */
export function renderExtraItem(item: ExtraItem, isEditing = false): HTMLLIElement {
  return renderItemRow('extra', item.id, item.name, item.checked, isEditing);
}

/** שורה ריקה לכתיבת פריטים חדשים (קבועים או לפעם הזאת). */
function renderAdderRow(kind: 'add-fixed' | 'add-extra', categoryId: string): HTMLLIElement {
  const isExtra = kind === 'add-extra';
  const row = el('li', isExtra ? 'item item--extra item--adder' : 'item item--adder');
  const placeholder = isExtra ? 'פריט לפעם הזאת' : 'פריט קבוע חדש';
  row.append(
    el('span', 'item__check item__check--placeholder'),
    editorInput(kind, categoryId, '', placeholder, placeholder),
  );
  return row;
}

// ---------- חלקי הכרטיס ----------

function renderHeader(category: Category, isEditing: boolean): HTMLDivElement {
  const header = el('div', 'card__tab');

  if (isEditing) {
    header.append(editorInput('category', category.id, category.name, 'שם הקטגוריה', `עריכת שם הקטגוריה ${category.name}`));
  } else {
    const title = el('h2', 'card__title');
    const titleButton = el('button', 'card__title-btn', withSlashBreaks(category.name));
    titleButton.type = 'button';
    title.append(titleButton);
    header.append(title);
  }

  const toggle = button(
    'card__toggle',
    '▾',
    category.collapsed ? `פתח ${category.name}` : `קפל ${category.name}`,
  );
  toggle.setAttribute('aria-expanded', String(!category.collapsed));
  header.append(toggle);
  return header;
}

/** שורה בראש הכרטיס: פלוס לפריט קבוע, ובמצב עריכת קטגוריה גם חיצים ומחיקה. */
function renderToolbar(category: Category, context: CardContext, isEditing: boolean): HTMLDivElement {
  const toolbar = el('div', 'card__toolbar');
  const addFixed = button('card__add-fixed', '+', `הוסף ל${category.name} פריט קבוע`, isEditing);
  addFixed.title = 'פריט קבוע';
  toolbar.append(addFixed);

  if (isEditing) {
    const actions = el('div', 'card__actions');
    const moveBack = button('card__move', '▲', 'הזז קדימה', true);
    moveBack.dataset.direction = '-1';
    moveBack.disabled = context.isFirst;
    const moveForward = button('card__move', '▼', 'הזז אחורה', true);
    moveForward.dataset.direction = '1';
    moveForward.disabled = context.isLast;
    actions.append(moveBack, moveForward, button('card__delete', '🗑', `מחק את הקטגוריה ${category.name}`, true));
    toolbar.append(actions);
  }
  return toolbar;
}

function renderFooter(category: Category): HTMLDivElement {
  const footer = el('div', 'card__footer');
  const addExtra = button('card__add-extra', '+', `הוסף ל${category.name} פריט לפעם הזאת`);
  addExtra.title = 'פריט לפעם הזאת';
  footer.append(addExtra);
  return footer;
}

/** כרטיס קטגוריה: לשונית, שורת כלים, פריטים קבועים, פריטים לפעם הזאת ופלוס בתחתית. */
export function renderCategoryCard(category: Category, context: CardContext): HTMLElement {
  const { editing } = context;
  const card = el('section', `card tab-color-${category.colorIndex}`);
  card.dataset.categoryId = category.id;
  if (category.collapsed) card.classList.add('card--collapsed');

  const isEditingCategory = editing?.kind === 'category' && editing.id === category.id;
  if (isEditingCategory) card.classList.add('card--editing');

  const list = el('ul', 'card__items');
  // פריט קבוע חדש נוסף בראש הקטגוריה — לכן גם שדה ההוספה שלו בראש.
  if (editing?.kind === 'add-fixed' && editing.categoryId === category.id) {
    list.append(renderAdderRow('add-fixed', category.id));
  }
  list.append(
    ...category.items.map((item) =>
      renderFixedItem(item, context.checkedItemIds.has(item.id), editing?.kind === 'item' && editing.id === item.id),
    ),
  );
  list.append(
    ...context.extraItems.map((item) => renderExtraItem(item, editing?.kind === 'extra' && editing.id === item.id)),
  );
  if (editing?.kind === 'add-extra' && editing.categoryId === category.id) {
    list.append(renderAdderRow('add-extra', category.id));
  }

  card.append(renderHeader(category, isEditingCategory), renderToolbar(category, context, isEditingCategory), list, renderFooter(category));
  return card;
}

/** הכרטיס האחרון: פלוס גדול להוספת קטגוריה, או שדה לשם הקטגוריה החדשה. */
export function renderNewCategoryCard(isEditing: boolean): HTMLElement {
  if (!isEditing) {
    const card = el('section', 'card card--new');
    card.append(button('card__new-btn', '+', 'הוסף קטגוריה'));
    return card;
  }

  const card = el('section', 'card card--new card--new-editing tab-color-0');
  const header = el('div', 'card__tab');
  header.append(editorInput('new-category', '', '', 'שם הקטגוריה', 'שם הקטגוריה החדשה'));
  card.append(header);
  return card;
}
