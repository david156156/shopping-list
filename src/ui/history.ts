import { countItems, formatDate, itemsLabel } from '../format';
import type { HistoryEntry } from '../types';
import { el } from './dom';
import { canShare } from './share';
import { createSheet } from './sheet';

export interface HistoryActions {
  onCopy(entry: HistoryEntry): void;
  onShare(entry: HistoryEntry): void;
  onBackup(): void;
  onRestore(): void;
}

const weekdayFormat = new Intl.DateTimeFormat('he-IL', { weekday: 'long' });

function entryTitle(entry: HistoryEntry): string {
  const date = new Date(entry.closedAt);
  const count = countItems(entry.groups);
  const summary = count > 0 ? itemsLabel(count) : 'תפריט בלבד';
  return `${weekdayFormat.format(date)} ${formatDate(date)} · ${summary}`;
}

function actionButton(text: string, onClick: () => void): HTMLButtonElement {
  const button = el('button', 'history__btn', text);
  button.type = 'button';
  button.addEventListener('click', onClick);
  return button;
}

function renderActions(entry: HistoryEntry, actions: HistoryActions): HTMLDivElement {
  const buttons = el('div', 'history__actions');
  buttons.append(actionButton('📋 העתק', () => actions.onCopy(entry)));
  if (canShare()) buttons.append(actionButton('📤 שתף', () => actions.onShare(entry)));
  return buttons;
}

function renderEntry(entry: HistoryEntry, actions: HistoryActions): HTMLDetailsElement {
  const details = el('details', 'history__entry');
  details.append(el('summary', 'history__summary', entryTitle(entry)));

  const body = el('div', 'history__body');
  if (entry.menu.trim() !== '') {
    body.append(el('h3', 'history__category', '🍽️ תפריט'), el('p', 'history__menu', entry.menu));
  }
  for (const group of entry.groups) {
    const list = el('ul', 'history__items');
    list.append(...group.items.map((name) => el('li', '', name)));
    body.append(el('h3', 'history__category', group.categoryName), list);
  }
  if (entry.groups.length > 0) body.append(renderActions(entry, actions));

  details.append(body);
  return details;
}

/** גיבוי ושחזור של כל הנתונים (רשימה, קטגוריות, היסטוריה) לקובץ. */
function renderBackupSection(actions: HistoryActions): HTMLElement {
  const section = el('section', 'backup');
  const buttons = el('div', 'history__actions');
  buttons.append(actionButton('💾 שמירת גיבוי', actions.onBackup), actionButton('📂 שחזור מגיבוי', actions.onRestore));
  section.append(
    el('h3', 'history__category', 'גיבוי'),
    el('p', 'sheet__note', 'שומר קובץ עם כל הרשימה, הקטגוריות וההיסטוריה — למקרה של טלפון חדש או מחיקה בטעות.'),
    buttons,
  );
  return section;
}

/** חלון ההיסטוריה: רשימות קודמות מהחדשה לישנה; לחיצה פותחת את הפריטים והתפריט, עם העתקה ושיתוף. בסוף — גיבוי. */
export function openHistory(entries: readonly HistoryEntry[], actions: HistoryActions): void {
  const sheet = createSheet('רשימות קודמות');
  if (entries.length === 0) {
    sheet.content.append(
      el('p', 'sheet__empty', 'אין עדיין רשימות קודמות. רשימה נשמרת כאן כשלוחצים על "רשימה חדשה".'),
    );
  } else {
    sheet.content.append(...entries.map((entry) => renderEntry(entry, actions)));
    sheet.content.append(el('p', 'sheet__note', 'רשימות נשמרות 60 יום.'));
  }
  sheet.content.append(renderBackupSection(actions));
  sheet.open();
}
