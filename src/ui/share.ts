/** האם הדפדפן תומך בשיתוף (באנדרואיד Chrome — כן; ברוב המחשבים — לא). */
export function canShare(): boolean {
  return typeof navigator.share === 'function';
}

export type ShareResult = 'shared' | 'cancelled' | 'failed';

/** פותח את חלון השיתוף של הטלפון (וואטסאפ וכו') עם הטקסט. */
export async function shareText(text: string): Promise<ShareResult> {
  if (!canShare()) return 'failed';
  try {
    await navigator.share({ text });
    return 'shared';
  } catch (error) {
    // AbortError = המשתמשת סגרה את חלון השיתוף בלי לבחור — זה לא כישלון.
    return error instanceof DOMException && error.name === 'AbortError' ? 'cancelled' : 'failed';
  }
}
