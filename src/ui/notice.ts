import { el } from './dom';

/** מציג הודעה קבועה בראש הדף (למשל כשהשמירה נכשלה). לחיצה סוגרת אותה. */
export function showNotice(text: string): void {
  const existing = document.querySelector('.notice');
  if (existing?.textContent === text) return;
  existing?.remove();

  const notice = el('div', 'notice', text);
  notice.setAttribute('role', 'alert');
  notice.addEventListener('click', () => notice.remove());
  document.body.prepend(notice);
}

const TOAST_DURATION_MS = 2500;
let toastTimer: number | undefined;

/** הודעה קצרה בתחתית המסך שנעלמת לבד (למשל "הרשימה הועתקה"). */
export function showToast(text: string): void {
  document.querySelector('.toast')?.remove();
  window.clearTimeout(toastTimer);

  const toast = el('div', 'toast', text);
  toast.setAttribute('role', 'status');
  // חלון פתוח (למשל היסטוריה) נמצא מעל כל הדף — ההודעה צריכה להיות בתוכו כדי להיראות.
  (document.querySelector('dialog[open]') ?? document.body).append(toast);
  toastTimer = window.setTimeout(() => toast.remove(), TOAST_DURATION_MS);
}
