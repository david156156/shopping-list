/** דרך הגיבוי: textarea זמני ו-execCommand (לדפדפנים או מצבים שבהם Clipboard API לא זמין). */
function copyWithTextarea(text: string): boolean {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.append(textarea);
  textarea.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    textarea.remove();
  }
}

/** מעתיק טקסט ללוח. מחזיר true אם הצליח. */
export async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // ממשיכים לדרך הגיבוי
    }
  }
  return copyWithTextarea(text);
}
