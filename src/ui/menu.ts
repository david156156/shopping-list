import { MAX_MENU_LENGTH } from '../types';
import { el } from './dom';
import { createSheet } from './sheet';

const PLACEHOLDER = 'ראשון: \nשני: \nשלישי: \nרביעי: \nחמישי: \nשישי: \nשבת: ';

/**
 * חלון התפריט השבועי: טקסט חופשי שנשמר תוך כדי כתיבה (כאן Enter יורד שורה רגיל).
 * onChange נקרא בכל שינוי — השמירה עצמה קורית בבקר.
 */
export function openMenu(initialText: string, onChange: (text: string) => void): void {
  const textarea = el('textarea', 'menu__input');
  textarea.value = initialText;
  textarea.placeholder = PLACEHOLDER;
  textarea.maxLength = MAX_MENU_LENGTH;
  textarea.setAttribute('aria-label', 'התפריט השבועי');
  textarea.addEventListener('input', () => onChange(textarea.value));

  // אין שמירה נוספת בסגירה: כל הקלדה כבר נשמרת, ואירוע close מגיע באיחור —
  // שמירה בו עלולה להחזיר תפריט ישן אחרי "רשימה חדשה".
  const sheet = createSheet('🍽️ התפריט השבועי');
  sheet.content.append(
    textarea,
    el('p', 'sheet__note', 'נשמר אוטומטית. בלחיצה על "רשימה חדשה" התפריט נשמר בהיסטוריה עם הרשימה.'),
  );
  sheet.open();
  // בלי פוקוס אוטומטי אם כבר יש תפריט — כדי שהמקלדת לא תסתיר אותו כשרק רוצים לקרוא.
  if (initialText.trim() === '') textarea.focus();
}
