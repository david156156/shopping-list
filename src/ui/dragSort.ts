/** מה שהגרירה מדווחת בסופה: איזה פריט, באיזו קטגוריה, ולאיזה מקום (בין הפריטים הקבועים). */
export type DropHandler = (categoryId: string, itemId: string, toIndex: number) => void;

/** גלילה אוטומטית כשגוררים קרוב לקצה המסך (פיקסלים מהקצה, ומהירות לכל תזוזה). */
const EDGE_ZONE_PX = 70;
const EDGE_SCROLL_PX = 12;

interface DragSession {
  row: HTMLElement;
  list: HTMLElement;
  pointerId: number;
  /** מיקום האצבע ביחס לראש השורה, כדי שהשורה תזוז יחד עם האצבע. */
  grabOffset: number;
}

function fixedRows(list: HTMLElement): HTMLElement[] {
  return [...list.querySelectorAll<HTMLElement>(':scope > .item[data-item-id]')];
}

/** מזיז את השורה ב-DOM למקום שמתאים לגובה האצבע (מעל/מתחת לאמצע השכנה). */
function reorderToPointer(session: DragSession, clientY: number): void {
  const others = fixedRows(session.list).filter((row) => row !== session.row);
  const before = others.find((row) => {
    const rect = row.getBoundingClientRect();
    return clientY < rect.top + rect.height / 2;
  });
  if (before) {
    if (session.row.nextElementSibling !== before) before.before(session.row);
  } else {
    const last = others.at(-1);
    if (last && last.nextElementSibling !== session.row) last.after(session.row);
  }
}

/** מזיז את השורה ויזואלית כך שתישאר מתחת לאצבע. */
function followPointer(session: DragSession, clientY: number): void {
  session.row.style.transform = '';
  const top = session.row.getBoundingClientRect().top;
  session.row.style.transform = `translateY(${clientY - session.grabOffset - top}px)`;
}

function autoScroll(clientY: number): void {
  if (clientY < EDGE_ZONE_PX) window.scrollBy(0, -EDGE_SCROLL_PX);
  else if (clientY > window.innerHeight - EDGE_ZONE_PX) window.scrollBy(0, EDGE_SCROLL_PX);
}

/**
 * גרירת פריטים קבועים בתוך הקטגוריה שלהם, בעזרת הידית ⠿.
 * הידית מסומנת touch-action: none (ב-CSS), כך שגרירה עליה לא גוללת את הדף.
 */
export function enableDragSort(board: HTMLElement, onDrop: DropHandler): void {
  let session: DragSession | null = null;

  function finish(commit: boolean): void {
    if (!session) return;
    const { row, list } = session;
    row.classList.remove('item--dragging');
    row.style.transform = '';
    const categoryId = list.closest<HTMLElement>('.card')?.dataset.categoryId;
    const itemId = row.dataset.itemId;
    session = null;
    if (commit && categoryId && itemId) onDrop(categoryId, itemId, fixedRows(list).indexOf(row));
  }

  board.addEventListener('pointerdown', (event) => {
    if (!(event.target instanceof Element)) return;
    const handle = event.target.closest<HTMLElement>('.item__handle');
    const row = handle?.closest<HTMLElement>('.item[data-item-id]');
    const list = row?.parentElement;
    if (!handle || !row || !list) return;

    event.preventDefault();
    handle.setPointerCapture(event.pointerId);
    session = {
      row,
      list,
      pointerId: event.pointerId,
      grabOffset: event.clientY - row.getBoundingClientRect().top,
    };
    row.classList.add('item--dragging');
  });

  board.addEventListener('pointermove', (event) => {
    if (!session || event.pointerId !== session.pointerId) return;
    event.preventDefault();
    autoScroll(event.clientY);
    reorderToPointer(session, event.clientY);
    followPointer(session, event.clientY);
  });

  board.addEventListener('pointerup', (event) => {
    if (session && event.pointerId === session.pointerId) finish(true);
  });

  // הגרירה נקטעה (למשל שיחה נכנסת) — שומרים את המקום שבו השורה נמצאת כרגע, כמו בשחרור.
  board.addEventListener('pointercancel', (event) => {
    if (session && event.pointerId === session.pointerId) finish(true);
  });
}
