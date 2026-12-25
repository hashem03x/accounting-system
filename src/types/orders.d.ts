import { Customer } from "./customer";
import { PaymentStatus } from "./payment";
import { ProductColor, Variant } from "./product";
import { Address } from "./user";

export type DiscountType = "percentage" | "fixed";
export type ItemDiscount = { type: DiscountType; value: number };
export type OrderSource = "cashier" | "website" | "shopify"; // For Sales Orders
export type OrderStatus = "pending" | "delivered" | "canceled" | "partiallyReturned" | "returned";

// Business/marketing attribution - separate from OrderSource (the technical system of origin).
// "unknown" is a system fallback for historical/unattributed orders, never user-selectable
// (see salesChannelsArray in utils/constants/sales-channels.ts).
export type SalesChannel =
  | "tiktok"
  | "instagram"
  | "facebook"
  | "website"
  | "physicalStore"
  | "whatsapp"
  | "phoneCall"
  | "referral"
  | "walkInCustomer"
  | "other"
  | "unknown"
  | "shopifyOrders";

// =============================================================

export type PurchaseOrder = {
  _id: string;
  code?: string; // Optional as old orders don't have a code
  vendor: { _id: string; name: string; contact: { phone: string; email?: string } };
  warehouseId: string;
  items: PurchaseOrderItem[];
  starterTotalAmount: number;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  paymentStatus: PaymentStatus;
  createdBy?: { _id: string; name: string };
  createdAt: string;
  updatedAt: string;
};

export type PurchaseOrderItem = {
  _id: string;
  variant: Variant & {
    product: {
      _id: string;
      title: { en: string; ar: string };
      price: number;
      priceAfterDiscount: number | null;
    };
  };
  unitPrice: number;
  itemDiscount: ItemDiscount;
  unitPriceAfterDiscount: number;
  starterQuantity: number;
  starterSubtotal: number;
  returnedQuantity: number;
  subtotal: number;
};

// =============================================================

export type SalesOrder = {
  _id: string;
  code?: string; // Optional as old orders don't have a code
  orderSource: OrderSource;
  salesChannel?: SalesChannel; // Optional as old orders predate this field
  isPrepaid: boolean;
  customer: Customer;
  warehouse: string;
  items: SalesOrderItem[];
  starterTotalAmount: number;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  paymentStatus: PaymentStatus;
  createdBy?: { _id: string; name: string };
  createdAt: string;
  updatedAt: string;

  shippingCost: number;
  shippingCostPaid: boolean;
  starterTotalAmountPlusShipping: number;
  totalAmountPlusShipping: number;
  orderStatus: OrderStatus;
  deliveryDate?: string;
  isCodOrder: boolean;
  isCodOrderConfirmed: boolean;
  needCardReader: boolean;

  // Populated only when orderStatus === "canceled". cancelledBy is absent for
  // externally-triggered (Shopify) cancellations - nobody internal performed the action.
  cancellationReason?: string;
  cancelledAt?: string;
  cancelledBy?: { _id: string; name: string };
  statusBeforeCancellation?: OrderStatus;
  originalAmountAtCancellation?: number;

  // Tracks pushing a cancellation OUT to Shopify (not the reverse) - "not_applicable" for every
  // non-Shopify order and the permanent value for those.
  shopifyCancelSyncStatus?: "not_applicable" | "pending" | "synced" | "failed";
  shopifyCancelSyncError?: string;
  shopifyCancelSyncAttempts?: number;

  // Same idea, but for pushing a RETURN out to Shopify as a refund. Reflects only the outcome of
  // the most recent return-sync attempt (an order can be returned multiple times).
  shopifyReturnSyncStatus?: "not_applicable" | "pending" | "synced" | "failed";
  shopifyReturnSyncError?: string;
  shopifyReturnSyncAttempts?: number;

  // For Website Orders
  shippingAddress?: Address;
  couponDiscount: number; // Persentage
};

export type SalesOrderItem = {
  _id: string;
  variant: Variant & {
    product: {
      _id: string;
      title: { en: string; ar: string };
      price: number;
      priceAfterDiscount: number | null;
      colors: ProductColor[];
    };
  };
  unitPrice: number;
  itemDiscount: ItemDiscount;
  unitPriceAfterDiscount: number;
  starterQuantity: number;
  starterSubtotal: number;
  returnedQuantity: number;
  subtotal: number;

  // For Website Orders
  quantityToBeReturned: number;
  // Captured when the customer requests the return - copied onto the ReturnRecord's own `reason`
  // when an admin approves it.
  returnReason?: string;
};

// =============================================================

export type ReturnRecord = {
  _id: string;
  variantId: string;
  returnedQuantity: number;
  returnedAmount: number;
  reason: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
};
