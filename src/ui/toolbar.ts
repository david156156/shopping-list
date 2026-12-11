import { el } from './dom';
import { canShare } from './share';

export interface ToolbarActions {
  onMenu(): void;
  onCopy(): void;
  onShare(): void;
  onNewList(): void;
  onHistory(): void;
}

function toolbarButton(icon: string, label: string, ariaLabel: string, onClick: () => void): HTMLButtonElement {
  const button = el('button', 'toolbar__btn');
  button.type = 'button';
  button.setAttribute('aria-label', ariaLabel);
  button.append(el('span', 'toolbar__icon', icon), el('span', 'toolbar__label', label));
  button.addEventListener('click', onClick);
  return button;
}

/** הסרגל התחתון הקבוע: תפריט, העתק, שתף (רק כשהטלפון תומך), רשימה חדשה, היסטוריה. */
export function renderToolbar(container: HTMLElement, actions: ToolbarActions): void {
  const buttons = [
    toolbarButton('🍽️', 'תפריט', 'התפריט השבועי', actions.onMenu),
    toolbarButton('📋', 'העתק', 'העתק את הפריטים המסומנים', actions.onCopy),
  ];
  if (canShare()) buttons.push(toolbarButton('📤', 'שתף', 'שתף את הפריטים המסומנים', actions.onShare));
  buttons.push(
    toolbarButton('🗒️', 'רשימה חדשה', 'התחל רשימה חדשה', actions.onNewList),
    toolbarButton('🕓', 'היסטוריה', 'רשימות קודמות', actions.onHistory),
  );
  container.replaceChildren(...buttons);
}
