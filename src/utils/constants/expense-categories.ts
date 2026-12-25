import { ExpenseCategory } from "@/types/expense";

// Expense categories are now admin-managed (see context/ExpenseCategoriesContext.tsx and the
// Expense Categories settings page) instead of a hardcoded label map - whatever name an admin
// gives a category IS its display text, so there is no separate slug->label lookup to maintain
// anymore. This helper is kept (rather than updating every call site to read the raw string
// directly) purely so existing callers don't need to change - it's now just an identity pass-through.
export function getExpenseCategoryLabel(category: ExpenseCategory | undefined | null): string {
  return category || "";
}
