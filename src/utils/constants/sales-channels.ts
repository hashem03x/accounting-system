import { Language } from "@/types/language";
import { LocalizedEntity } from "@/types/global";
import { SalesChannel } from "@/types/orders";
import translate from "@/utils/helpers/translate";

// Business/marketing attribution for a Sales Order - separate from `orderSource` (order-sources.ts),
// which is the technical system of origin (cashier/website/shopify). Mandatory when manually
// creating an order; "unknown" is a system fallback for historical/unattributed orders, never a
// user-selectable choice (see salesChannelsArray, which excludes it).
const salesChannels: LocalizedEntity<SalesChannel> = {
  tiktok: { value: "tiktok", label: { en: "TikTok", ar: "تيك توك" } },
  instagram: { value: "instagram", label: { en: "Instagram", ar: "إنستغرام" } },
  facebook: { value: "facebook", label: { en: "Facebook", ar: "فيسبوك" } },
  website: { value: "website", label: { en: "Website", ar: "الموقع الإلكتروني" } },
  physicalStore: { value: "physicalStore", label: { en: "Physical Store", ar: "المتجر" } },
  whatsapp: { value: "whatsapp", label: { en: "WhatsApp", ar: "واتساب" } },
  phoneCall: { value: "phoneCall", label: { en: "Phone Call", ar: "مكالمة هاتفية" } },
  referral: { value: "referral", label: { en: "Referral", ar: "إحالة" } },
  walkInCustomer: { value: "walkInCustomer", label: { en: "Walk-in Customer", ar: "عميل زائر" } },
  other: { value: "other", label: { en: "Other", ar: "أخرى" } },
  unknown: { value: "unknown", label: { en: "Unknown / Not Recorded", ar: "غير معروف / غير مسجل" } },
  // Auto-assigned, system-only - every order imported from Shopify. Not user-selectable (see
  // salesChannelsArray), same reasoning as "unknown": a human manually creating an order didn't
  // actually receive it via Shopify.
  shopifyOrders: { value: "shopifyOrders", label: { en: "Shopify Orders", ar: "طلبات شوبيفاي" } },
};

export default salesChannels;

// Every value a user may explicitly pick (excludes the system-only "unknown" and "shopifyOrders" values).
export const salesChannelsArray = Object.values(salesChannels).filter(
  (channel) => channel.value !== "unknown" && channel.value !== "shopifyOrders",
);

// Every value, including "unknown" - for display/filtering where historical orders may appear.
export const allSalesChannelsArray = Object.values(salesChannels);

// ================ Helpers ================

export function getSalesChannelLabel(channel: SalesChannel | undefined | null, language: Language) {
  if (!channel || !salesChannels[channel]) {
    return translate(language, salesChannels.unknown.label.en, salesChannels.unknown.label.ar);
  }
  return translate(language, salesChannels[channel].label.en, salesChannels[channel].label.ar);
}
