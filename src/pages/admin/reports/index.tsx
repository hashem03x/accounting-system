import { useMemo, useState } from "react";
import { IconType } from "react-icons";
import { useLanguage } from "@/context/LanguageContext";
import useDocumentTitle from "@/hooks/useDocumentTitle";
import { matchesSearchTerm } from "@/utils/helpers/local-search";
import AdminLayoutBox from "@/components/ui/admin-layout-box";
import paths from "@/utils/constants/paths";
import { outlineIcons, solidIcons } from "@/components/icons";
import { Button, TextInput } from "@mantine/core";
import ReportCard from "./_components/report-card";

type CategoryKey = "sales" | "inventory" | "purchase" | "financial" | "customerSupplier";

type ReportEntry = {
  key: string;
  to: string;
  category: CategoryKey;
  Icon: IconType;
  titleEn: string;
  titleAr: string;
  descriptionEn: string;
  descriptionAr: string;
};

// Every existing report route, preserved exactly as-is (same `to` values the old flat list used,
// including query-string defaults like `?sortBy=createdAt&sortOrder=desc`) - this page only
// changes how they're organized and presented, never which reports exist or where they point.
// Categorization follows the suggested Sales/Inventory/Purchase/Financial/Customer & Supplier
// split; a few calls were judgment: the three "Profit by ..." reports are grouped with Sales
// (they're sales-profitability analyses, not a distinct category of their own), and Vendors
// Report sits under Customer & Supplier (vendor = supplier in this codebase's own terminology,
// see models/vendor/vendor.js) rather than Purchase, matching the user's own suggested structure.
const REPORTS: ReportEntry[] = [
  {
    key: "salesOrders",
    to: `${paths.salesOrders}?sortBy=createdAt&sortOrder=desc`,
    category: "sales",
    Icon: outlineIcons.ShoppingCart,
    titleEn: "Sales Orders Report",
    titleAr: "تقرير طلبات البيع",
    descriptionEn: "Every sales order with totals, payment status, and source.",
    descriptionAr: "جميع طلبات البيع مع الإجماليات وحالة الدفع والمصدر.",
  },
  {
    key: "salesChannel",
    to: paths.salesChannelReport,
    category: "sales",
    Icon: outlineIcons.ChartBar,
    titleEn: "Sales by Channel Report",
    titleAr: "تقرير المبيعات حسب القناة",
    descriptionEn: "Compare revenue, orders, and returns across sales channels.",
    descriptionAr: "قارن الإيرادات والطلبات والمرتجعات حسب قناة البيع.",
  },
  {
    key: "salesLineItems",
    to: paths.salesLineItems,
    category: "sales",
    Icon: solidIcons.Receipt,
    titleEn: "Sales Line Items Report",
    titleAr: "تقرير تفاصيل المبيعات",
    descriptionEn: "One row per item sold - useful for spotting slow-moving stock.",
    descriptionAr: "سطر لكل صنف تم بيعه - مفيد لرصد الأصناف بطيئة الحركة.",
  },
  {
    key: "orderCancellations",
    to: paths.orderCancellations,
    category: "sales",
    Icon: solidIcons.XmarkCircle,
    titleEn: "Order Cancellation Report",
    titleAr: "تقرير إلغاء الطلبات",
    descriptionEn: "Cancelled orders with reason, date, and who cancelled them.",
    descriptionAr: "الطلبات الملغاة مع السبب والتاريخ ومن قام بالإلغاء.",
  },
  {
    key: "returns",
    to: `${paths.returns}?sortBy=createdAt&sortOrder=desc`,
    category: "sales",
    Icon: outlineIcons.ArrowDownOnSquare,
    titleEn: "Returns Report",
    titleAr: "تقرير المرتجعات",
    descriptionEn: "Returned items, amounts, reasons, and restock status.",
    descriptionAr: "الأصناف المرتجعة والمبالغ والأسباب وحالة إعادة التخزين.",
  },
  {
    key: "profitBySales",
    to: `${paths.profitBySales}?sortBy=createdAt`,
    category: "sales",
    Icon: outlineIcons.DollarSign,
    titleEn: "Profit by Sales Report",
    titleAr: "تقرير الربح من المبيعات",
    descriptionEn: "Gross profit per sales order after cost of goods sold.",
    descriptionAr: "الربح الإجمالي لكل طلب بيع بعد تكلفة البضاعة المباعة.",
  },
  {
    key: "profitByCustomer",
    to: paths.profitByCustomer,
    category: "sales",
    Icon: outlineIcons.DollarSign,
    titleEn: "Profit by Customer Report",
    titleAr: "تقرير الربح حسب العملاء",
    descriptionEn: "Profitability broken down by customer.",
    descriptionAr: "الربحية مقسمة حسب العميل.",
  },
  {
    key: "profitByProduct",
    to: `${paths.profitByProduct}?sortBy=createdAt`,
    category: "sales",
    Icon: outlineIcons.DollarSign,
    titleEn: "Profit by Product Report",
    titleAr: "تقرير الربح حسب المنتج",
    descriptionEn: "Profitability broken down by product.",
    descriptionAr: "الربحية مقسمة حسب المنتج.",
  },
  {
    key: "products",
    to: `${paths.products}?sortBy=createdAt&sortOrder=desc`,
    category: "inventory",
    Icon: outlineIcons.Squares,
    titleEn: "Products Report",
    titleAr: "تقرير المنتجات",
    descriptionEn: "Product catalog with stock, cost, and sales history dates.",
    descriptionAr: "كتالوج المنتجات مع المخزون والتكلفة وتواريخ تاريخ المبيعات.",
  },
  {
    key: "inventorySummary",
    to: `${paths.inventorySummary}?sortBy=sku&sortOrder=desc`,
    category: "inventory",
    Icon: solidIcons.Box,
    titleEn: "Inventory Summary Report",
    titleAr: "تقرير ملخص المخزون",
    descriptionEn: "Stock levels per variant, with last sale/purchase dates.",
    descriptionAr: "مستويات المخزون لكل متغير مع تواريخ آخر بيع وشراء.",
  },
  {
    key: "inventoryTransfer",
    to: `${paths.inventoryTransfer}?sortBy=date&sortOrder=desc`,
    category: "inventory",
    Icon: outlineIcons.Transaction,
    titleEn: "Inventory Transfer Report",
    titleAr: "تقرير نقل المخزون",
    descriptionEn: "Stock moved between warehouses.",
    descriptionAr: "المخزون المنقول بين المخازن.",
  },
  {
    key: "stockMovementLedger",
    to: paths.stockMovementLedger,
    category: "inventory",
    Icon: outlineIcons.Clock,
    titleEn: "Stock Movement Ledger",
    titleAr: "سجل حركة المخزون",
    descriptionEn: "Full audit trail of every inventory-changing transaction.",
    descriptionAr: "سجل تدقيق كامل لكل عملية تؤثر على المخزون.",
  },
  {
    key: "purchaseOrders",
    to: `${paths.purchaseOrders}?sortBy=createdAt&sortOrder=desc`,
    category: "purchase",
    Icon: outlineIcons.ShoppingBag,
    titleEn: "Purchase Orders Report",
    titleAr: "تقرير طلبات الشراء",
    descriptionEn: "Every purchase order with totals and payment status.",
    descriptionAr: "جميع طلبات الشراء مع الإجماليات وحالة الدفع.",
  },
  {
    key: "purchaseOrderLineItems",
    to: paths.purchaseOrderLineItems,
    category: "purchase",
    Icon: solidIcons.Barcode,
    titleEn: "Purchase Order Line Items Report",
    titleAr: "تقرير تفاصيل طلبات الشراء",
    descriptionEn: "One row per item received on a purchase order.",
    descriptionAr: "سطر لكل صنف تم استلامه في طلب شراء.",
  },
  {
    key: "expenses",
    to: `${paths.expenses}?sortBy=createdAt&sortOrder=desc`,
    category: "financial",
    Icon: outlineIcons.DollarSign,
    titleEn: "Expenses Report",
    titleAr: "تقرير المصروفات",
    descriptionEn: "Recorded business expenses.",
    descriptionAr: "المصروفات المسجلة للنشاط.",
  },
  {
    key: "payments",
    to: `${paths.payments}?sortBy=createdAt&sortOrder=desc`,
    category: "financial",
    Icon: outlineIcons.DollarSign,
    titleEn: "Payments Report",
    titleAr: "تقرير المدفوعات",
    descriptionEn: "Payments in and out across all parties.",
    descriptionAr: "المدفوعات الواردة والصادرة لجميع الأطراف.",
  },
  {
    key: "treasuryBalance",
    to: paths.treasuryBalance,
    category: "financial",
    Icon: outlineIcons.DollarSign,
    titleEn: "Treasury Balance Report",
    titleAr: "تقرير رصيد الخزينة",
    descriptionEn: "Cash and bank balances across warehouses.",
    descriptionAr: "أرصدة النقدية والبنوك عبر المخازن.",
  },
  {
    key: "fixedAssets",
    to: `${paths.fixedAssets}?sortBy=createdAt&sortOrder=desc`,
    category: "financial",
    Icon: outlineIcons.FixedAssets,
    titleEn: "Fixed Assets Report",
    titleAr: "تقرير الأصول الثابتة",
    descriptionEn: "Fixed assets and their depreciation.",
    descriptionAr: "الأصول الثابتة وإهلاكها.",
  },
  {
    key: "incomeStatement",
    to: paths.incomeStatement,
    category: "financial",
    Icon: outlineIcons.ChartBar,
    titleEn: "Income Statement Report",
    titleAr: "تقرير قائمة الدخل",
    descriptionEn: "Revenue, expenses, and net income for a period.",
    descriptionAr: "الإيرادات والمصروفات وصافي الدخل لفترة معينة.",
  },
  {
    key: "balanceSheet",
    to: paths.balanceSheet,
    category: "financial",
    Icon: outlineIcons.Squares,
    titleEn: "Balance Sheet Report",
    titleAr: "تقرير ملخص الرصيد",
    descriptionEn: "Assets, liabilities, and equity as of a date.",
    descriptionAr: "الأصول والخصوم وحقوق الملكية في تاريخ معين.",
  },
  {
    key: "customers",
    to: paths.customers,
    category: "customerSupplier",
    Icon: outlineIcons.Users,
    titleEn: "Customers Report",
    titleAr: "تقرير العملاء",
    descriptionEn: "Customer list with balances and order history.",
    descriptionAr: "قائمة العملاء مع الأرصدة وسجل الطلبات.",
  },
  {
    key: "vendors",
    to: paths.vendors,
    category: "customerSupplier",
    Icon: outlineIcons.Building,
    titleEn: "Vendors Report",
    titleAr: "تقرير البائعين",
    descriptionEn: "Vendor/supplier list with balances and order history.",
    descriptionAr: "قائمة البائعين (الموردين) مع الأرصدة وسجل الطلبات.",
  },
];

const CATEGORY_ORDER: CategoryKey[] = ["sales", "inventory", "purchase", "financial", "customerSupplier"];

export default function Reports() {
  const { translations, translate } = useLanguage();

  useDocumentTitle(`${translations.pages.reports} | ${translations.adminPanel}`);

  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<CategoryKey | "all">("all");

  const categoryLabels: Record<CategoryKey, string> = {
    sales: translate("Sales Reports", "تقارير المبيعات"),
    inventory: translate("Inventory Reports", "تقارير المخزون"),
    purchase: translate("Purchase Reports", "تقارير المشتريات"),
    financial: translate("Financial Reports", "التقارير المالية"),
    customerSupplier: translate("Customer & Supplier Reports", "تقارير العملاء والموردين"),
  };

  const filteredReports = useMemo(() => {
    return REPORTS.filter((report) => {
      if (activeCategory !== "all" && report.category !== activeCategory) return false;
      const title = translate(report.titleEn, report.titleAr);
      const description = translate(report.descriptionEn, report.descriptionAr);
      return matchesSearchTerm(search, [title, description]);
    });
  }, [search, activeCategory, translate]);

  const groupedReports = useMemo(() => {
    return CATEGORY_ORDER.map((category) => ({
      category,
      reports: filteredReports.filter((report) => report.category === category),
    })).filter((group) => group.reports.length > 0);
  }, [filteredReports]);

  return (
    <AdminLayoutBox header={{ title: translations.pages.reports }}>
      <div className="flex flex-col gap-5">
        {/* Search + category filter */}
        <div className="flex flex-col gap-3">
          <TextInput
            placeholder={translate("Search reports...", "ابحث عن تقرير...")}
            leftSection={<solidIcons.Search size={16} />}
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
            className="max-w-md"
          />
          <div className="flex flex-wrap gap-2">
            <Button
              size="xs"
              variant={activeCategory === "all" ? "filled" : "light"}
              onClick={() => setActiveCategory("all")}
            >
              {translate("All", "الكل")}
            </Button>
            {CATEGORY_ORDER.map((category) => (
              <Button
                key={category}
                size="xs"
                variant={activeCategory === category ? "filled" : "light"}
                onClick={() => setActiveCategory(category)}
              >
                {categoryLabels[category]}
              </Button>
            ))}
          </div>
        </div>

        {/* Report groups */}
        {groupedReports.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-400">
            {translate("No reports match your search.", "لا توجد تقارير مطابقة لبحثك.")}
          </p>
        ) : (
          groupedReports.map((group) => (
            <div key={group.category} className="flex flex-col gap-3">
              <h3 className="text-sm font-semibold text-gray-600">{categoryLabels[group.category]}</h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {group.reports.map((report) => (
                  <ReportCard
                    key={report.key}
                    to={report.to}
                    Icon={report.Icon}
                    title={translate(report.titleEn, report.titleAr)}
                    description={translate(report.descriptionEn, report.descriptionAr)}
                  />
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </AdminLayoutBox>
  );
}
