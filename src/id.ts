/** מזהה ייחודי לקטגוריה או לפריט. */
export function createId(): string {
  return crypto.randomUUID();
}
