import '@fontsource/rubik/hebrew-400.css';
import '@fontsource/rubik/hebrew-500.css';
import '@fontsource/amatic-sc/hebrew-700.css';
import './styles.css';
import { startApp, type AppHandle } from './app';
import { backupFileName, createBackup, readBackup } from './backup';
import { downloadText, pickTextFile } from './ui/files';
import { collectCheckedGroups } from './format';
import { copyList, shareList } from './listActions';
import { loadState, type StorageLike } from './storage';
import { openHistory } from './ui/history';
import { openMenu } from './ui/menu';
import { showNotice, showToast } from './ui/notice';
import { renderToolbar } from './ui/toolbar';

/** גישה ל-localStorage עלולה לזרוק שגיאה כשהוא חסום — אז עובדים בלי שמירה. */
function getStorage(): StorageLike {
  try {
    return window.localStorage;
  } catch {
    return {
      getItem: () => {
        throw new Error('localStorage unavailable');
      },
      setItem: () => {
        throw new Error('localStorage unavailable');
      },
    };
  }
}

function requireElement(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) throw new Error(`חסר אלמנט #${id} ב-index.html`);
  return element;
}

/** "רשימה חדשה": שואל לפני, ומודיע אחרי. */
function confirmNewList(app: AppHandle): void {
  const state = app.getState();
  const willSave = collectCheckedGroups(state).length > 0 || state.currentList.menu.trim() !== '';
  const message = willSave
    ? 'להתחיל רשימה חדשה? הרשימה הנוכחית והתפריט יישמרו בהיסטוריה, והסימונים, הפריטים לפעם הזאת והתפריט יתאפסו.'
    : 'להתחיל רשימה חדשה? אין פריטים מסומנים ואין תפריט, אז שום דבר לא יישמר בהיסטוריה.';
  if (!window.confirm(message)) return;
  app.newList();
  showToast(willSave ? 'נפתחה רשימה חדשה. הקודמת נשמרה בהיסטוריה' : 'נפתחה רשימה חדשה');
}

function saveBackup(app: AppHandle): void {
  const now = new Date();
  downloadText(backupFileName(now), createBackup(app.getState()));
  showToast('קובץ הגיבוי נשמר בהורדות');
}

/** שחזור מגיבוי: קורא קובץ, בודק תקינות, שואל לפני שמחליף הכול. */
async function restoreBackup(app: AppHandle): Promise<void> {
  const text = await pickTextFile('.json,application/json');
  if (text === null) return;
  const restored = readBackup(text);
  if (!restored) {
    showToast('הקובץ הזה לא גיבוי תקין של הרשימה — לא שוחזר כלום');
    return;
  }
  const message = 'לשחזר מהגיבוי? כל הנתונים הנוכחיים (רשימה, קטגוריות, תפריט והיסטוריה) יוחלפו בנתונים מהקובץ.';
  if (!window.confirm(message)) return;
  app.replaceState(restored);
  document.querySelector<HTMLDialogElement>('dialog[open]')?.close();
  showToast('הנתונים שוחזרו מהגיבוי');
}

/** מבקש מהדפדפן לא למחוק את הנתונים כשחסר מקום בטלפון. אם לא מאושר — ממשיכים כרגיל. */
function requestPersistentStorage(): void {
  navigator.storage?.persist?.().catch(() => undefined);
}

function start(): void {
  requestPersistentStorage();
  const storage = getStorage();
  const loaded = loadState(storage);
  if (loaded.notice) showNotice(loaded.notice);

  const app = startApp(requireElement('board'), storage, loaded.state);

  renderToolbar(requireElement('toolbar'), {
    onMenu: () => openMenu(app.getState().currentList.menu, app.setMenu),
    onCopy: () => void copyList(collectCheckedGroups(app.getState()), new Date()),
    onShare: () => void shareList(collectCheckedGroups(app.getState()), new Date()),
    onNewList: () => confirmNewList(app),
    onHistory: () =>
      openHistory(app.getState().history, {
        onCopy: (entry) => void copyList(entry.groups, new Date(entry.closedAt)),
        onShare: (entry) => void shareList(entry.groups, new Date(entry.closedAt)),
        onBackup: () => saveBackup(app),
        onRestore: () => void restoreBackup(app),
      }),
  });
}

// תקלה לא צפויה בעלייה: לא מוחקים כלום (הנתונים נשארים שמורים), אלא מציגים הודעה במקום דף ריק.
try {
  start();
} catch (error) {
  console.error(error);
  showNotice('אירעה תקלה בפתיחת האפליקציה. הנתונים שמורים — נסי לסגור ולפתוח שוב.');
}
