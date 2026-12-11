import { countItems, formatListText, itemsLabel, type ListGroup } from './format';
import { copyText } from './ui/clipboard';
import { showToast } from './ui/notice';
import { shareText } from './ui/share';

const NOTHING_CHECKED = 'לא סומנו פריטים';

/** מעתיק רשימה ללוח (עם כותרת ותאריך), ומודיע מה קרה. */
export async function copyList(groups: readonly ListGroup[], date: Date): Promise<void> {
  if (groups.length === 0) {
    showToast(NOTHING_CHECKED);
    return;
  }
  const copied = await copyText(formatListText(groups, date));
  showToast(copied ? `הרשימה הועתקה (${itemsLabel(countItems(groups))})` : 'ההעתקה נכשלה — נסי שוב');
}

/** פותח שיתוף של הרשימה (וואטסאפ וכו'). אם השיתוף נכשל — מעתיק במקום. */
export async function shareList(groups: readonly ListGroup[], date: Date): Promise<void> {
  if (groups.length === 0) {
    showToast(NOTHING_CHECKED);
    return;
  }
  const result = await shareText(formatListText(groups, date));
  if (result === 'failed') await copyList(groups, date);
}
