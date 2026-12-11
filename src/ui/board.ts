import type { AppState, Category } from '../types';
import { renderCategoryCard, renderNewCategoryCard } from './categoryCard';
import type { Editing } from './editing';

function renderCard(state: AppState, editing: Editing, category: Category, index: number, checkedItemIds: ReadonlySet<string>): HTMLElement {
  return renderCategoryCard(category, {
    checkedItemIds,
    extraItems: state.currentList.extraItems.filter((item) => item.categoryId === category.id),
    editing,
    isFirst: index === 0,
    isLast: index === state.categories.length - 1,
  });
}

/** בונה כרטיס של קטגוריה אחת לפי המצב — משמש לעדכון כרטיס בודד בלי לבנות את כל הלוח. */
export function renderCardFor(state: AppState, editing: Editing, categoryId: string): HTMLElement | null {
  const index = state.categories.findIndex((category) => category.id === categoryId);
  const category = state.categories[index];
  if (!category) return null;
  return renderCard(state, editing, category, index, new Set(state.currentList.checkedItemIds));
}

/** מציג את כל הכרטיסים בלוח, ובסוף כרטיס להוספת קטגוריה. */
export function renderBoard(container: HTMLElement, state: AppState, editing: Editing): void {
  const checkedItemIds = new Set(state.currentList.checkedItemIds);
  container.replaceChildren(
    ...state.categories.map((category, index) => renderCard(state, editing, category, index, checkedItemIds)),
    renderNewCategoryCard(editing?.kind === 'new-category'),
  );
}
