/** פריט ברשימה הקבועה — מופיע בכל רשימה חדשה. */
export interface FixedItem {
  id: string;
  name: string;
}

/** קטגוריה (כרטיס) עם הפריטים הקבועים שלה. */
export interface Category {
  id: string;
  name: string;
  /** אינדקס בפלטת הצבעים של הלשוניות (נשמר כדי שהצבע לא ישתנה כשמשנים סדר). */
  colorIndex: number;
  collapsed: boolean;
  items: FixedItem[];
}

/** מספר הצבעים בפלטת הלשוניות (מוגדרים ב-styles.css). */
export const TAB_COLOR_COUNT = 6;

/** פריט לפעם הזאת בלבד — שייך לרשימה הנוכחית ולא יופיע ברשימה חדשה. */
export interface ExtraItem {
  id: string;
  categoryId: string;
  name: string;
  /** נוסף מסומן; אפשר לבטל את הסימון. */
  checked: boolean;
}

/** האורך המקסימלי של שם פריט או קטגוריה. */
export const MAX_NAME_LENGTH = 200;

/** הרשימה הפעילה כרגע. */
export interface CurrentList {
  /** מתי נפתחה הרשימה (ISO 8601). */
  createdAt: string;
  /** מזהי הפריטים הקבועים שסומנו. */
  checkedItemIds: string[];
  /** פריטים לפעם הזאת, לפי סדר ההוספה. */
  extraItems: ExtraItem[];
  /** התפריט השבועי — טקסט חופשי. */
  menu: string;
}

/** האורך המקסימלי של התפריט השבועי. */
export const MAX_MENU_LENGTH = 5000;

/** כל הנתונים של האפליקציה — זה מה שנשמר בטלפון. */
export interface AppState {
  categories: Category[];
  currentList: CurrentList;
  /** רשימות קודמות, מהחדשה לישנה. */
  history: HistoryEntry[];
}

/** קטגוריה עם שמות הפריטים — כך נשמרת רשימה בהיסטוריה וכך היא מועתקת. */
export interface ListGroup {
  categoryName: string;
  items: string[];
}

/** רשימה שנסגרה (בלחיצה על "רשימה חדשה"). נשמר עותק של השמות, כדי שעריכה מאוחרת לא תשנה אותה. */
export interface HistoryEntry {
  id: string;
  /** מתי הרשימה נפתחה (ISO 8601). */
  createdAt: string;
  /** מתי הרשימה נסגרה (ISO 8601). */
  closedAt: string;
  groups: ListGroup[];
  /** התפריט השבועי של הרשימה ('' אם לא נכתב). */
  menu: string;
}

/** כמה ימים נשמרת רשימה בהיסטוריה. */
export const HISTORY_DAYS = 60;
