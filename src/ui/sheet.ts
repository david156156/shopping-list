import { el } from './dom';

export interface Sheet {
  dialog: HTMLDialogElement;
  /** האזור שאליו מכניסים את התוכן. */
  content: HTMLDivElement;
  open(): void;
}

/**
 * חלון מודאלי עם כותרת וכפתור ✕ (משמש להיסטוריה ולתפריט השבועי).
 * לחיצה על הרקע סוגרת אותו; אחרי סגירה הוא נמחק מהדף ו-onClose נקרא.
 */
export function createSheet(title: string, onClose?: () => void): Sheet {
  const dialog = el('dialog', 'sheet');
  dialog.setAttribute('aria-label', title);

  const header = el('div', 'sheet__header');
  const close = el('button', 'sheet__close', '✕');
  close.type = 'button';
  close.setAttribute('aria-label', 'סגור');
  close.addEventListener('click', () => dialog.close());
  header.append(el('h2', 'sheet__title', title), close);

  const content = el('div', 'sheet__content');
  dialog.append(header, content);

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    onClose?.();
    dialog.remove();
  });

  return {
    dialog,
    content,
    open: () => {
      document.body.append(dialog);
      dialog.showModal();
    },
  };
}
