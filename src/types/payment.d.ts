// Widened to `string` - payment methods are now an open-ended, admin-manageable catalog
// (see PaymentMethodEntity / the Payment Methods management page), not a fixed set of literals.
// The specific string literals below still exist as real, system-protected values (several have
// hardcoded business logic keyed on them server-side - see
// backend/server/scripts/backfillPaymentMethods.js) - kept here as a reference, not an exhaustive type.
export type PaymentMethod = string;

export type PaymentMethodEntity = {
  _id: string;
  name: string;
  value: string;
  isSystem: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy?: { _id: string; name: string };
};

// export type CardPaymentMethod = "card";
// export type WebsitePaymentMethod = Extract<PaymentMethod, "card" | "wallet">;

export type WebsitePaymentMethod = "card" | "wallet" | "cod";

export type PaymentType = "in" | "out";
export type PaymentCategory =
  | "purchase"
  | "purchase-return"
  | "sales"
  | "sales-return"
  | "expense"
  | "transfer"
  | "finance-charges"
  | "currency-transfer";
export type PaymentStatus = "unpaid" | "partial" | "paid" | "unknown" | "refunded" | "partiallyRefunded";

export type Payment = {
  _id: string;
  warehouseId: string;
  purchaseOrderId: string;
  vendorId: string;
  salesOrderId: string;
  customerId: string;
  amountPaid: number;
  type: PaymentType;
  paymentMethod: PaymentMethod;
  paymentCategory: PaymentCategory;
  paidWithPaymob: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: {
    _id: string;
    name: string;
  };
};
