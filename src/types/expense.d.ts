import { Payment } from "@/types/payment";

// No longer a fixed union - categories are admin-managed (see ExpenseCategoryItem / the
// ExpenseCategoriesContext) rather than a hardcoded list, so any string a historical or newly
// created Expense carries is valid here; validation against the live, active category list
// happens server-side and in the create/edit dropdown, not via this type.
export type ExpenseCategory = string;

// The actual managed entity - one row in the Expense Categories admin screen.
export type ExpenseCategoryItem = {
  _id: string;
  name: string;
  isActive: boolean;
  createdBy?: { _id: string; name: string };
  createdAt: string;
  updatedAt: string;
};

export type Expense = {
  _id: string;
  expenseCategory: ExpenseCategory;
  description: string;
  payment: Payment;
  createdAt: Date;
  updatedAt: Date;
  createdBy?: { _id: string; name: string };
};
