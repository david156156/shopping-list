/** מה עורכים כרגע — לכל היותר דבר אחד בכל רגע. */
export type Editing =
  | { kind: 'item'; id: string }
  | { kind: 'extra'; id: string }
  | { kind: 'category'; id: string }
  | { kind: 'add-fixed'; categoryId: string }
  | { kind: 'add-extra'; categoryId: string }
  | { kind: 'new-category' }
  | null;

export type EditorKind = NonNullable<Editing>['kind'];

const EDITOR_KINDS: readonly EditorKind[] = ['item', 'extra', 'category', 'add-fixed', 'add-extra', 'new-category'];

export function isEditorKind(value: string | undefined): value is EditorKind {
  return EDITOR_KINDS.some((kind) => kind === value);
}

/** שדות הוספה נשארים פתוחים אחרי Enter (לפריט הבא); שדות עריכה נסגרים. */
export function isAdderKind(kind: EditorKind): kind is 'add-fixed' | 'add-extra' {
  return kind === 'add-fixed' || kind === 'add-extra';
}

/** גובה שדה הכתיבה גדל עם הטקסט — שורה ארוכה יורדת שורה אבל נשארת פריט אחד. */
export function autoResize(input: HTMLTextAreaElement): void {
  input.style.height = 'auto';
  input.style.height = `${input.scrollHeight}px`;
}
