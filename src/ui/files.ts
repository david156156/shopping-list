/** מוריד טקסט כקובץ (בטלפון הוא נשמר בתיקיית ההורדות). */
export function downloadText(fileName: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  // נותנים לדפדפן להתחיל את ההורדה לפני ששחררים את הקישור.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** פותח בחירת קובץ ומחזיר את התוכן שלו, או null אם לא נבחר קובץ או שהקריאה נכשלה. */
export function pickTextFile(accept: string): Promise<string | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.addEventListener('change', () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      file.text().then(resolve, () => resolve(null));
    });
    input.addEventListener('cancel', () => resolve(null));
    input.click();
  });
}
