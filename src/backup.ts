import { formatDate } from './format';
import { parseState, serializeState } from './storage';
import type { AppState } from './types';

/** קובץ גיבוי גדול מזה הוא בוודאות לא גיבוי שלנו (רשימה רגילה שוקלת כמה עשרות KB). */
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;

/** שם קובץ הגיבוי, למשל shopping-list-backup-11.12.2026.json. */
export function backupFileName(date: Date): string {
  return `shopping-list-backup-${formatDate(date)}.json`;
}

/** תוכן הגיבוי הוא בדיוק מה שנשמר בטלפון — כך אותה בדיקת תקינות משמשת לשניהם. */
export function createBackup(state: AppState): string {
  return serializeState(state);
}

/** קורא קובץ גיבוי. קובץ פגום, לא שלנו או גדול מדי — null (ולא נוגעים במצב הקיים). */
export function readBackup(text: string): AppState | null {
  if (text.length > MAX_BACKUP_BYTES) return null;
  return parseState(text);
}
