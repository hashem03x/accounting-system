import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useLanguage } from "@/context/LanguageContext";
import { useWarehouses } from "@/context/WarehousesContext";
import useDocumentTitle from "@/hooks/useDocumentTitle";
import useDataHandler from "@/hooks/useDataHandler";
import handleRequest from "@/utils/helpers/handle-request";
import { matchesSearchTerm } from "@/utils/helpers/local-search";
import { formatDate } from "@/utils/helpers/date-formaters";
import paths from "@/utils/constants/paths";
import { PaymentStatus } from "@/types/payment";
import { OrderStatus, SalesChannel } from "@/types/orders";
import { getPaymentStatusLabel, paymentStatusesArray } from "@/utils/constants/payment-statuses";
import { getOrderStatusLabel } from "@/utils/constants/order-statuses";
import { allSalesChannelsArray, getSalesChannelLabel } from "@/utils/constants/sales-channels";
import { solidIcons } from "@/components/icons";
import { DateTimePicker } from "@mantine/dates";
import { Button, Select, Table, Text, TextInput } from "@mantine/core";
import AdminLayoutBox from "@/components/ui/admin-layout-box";
import LoadingSection from "@/components/ui/sections/loading";
import ErrorSection from "@/components/ui/sections/error";
import EmptySection from "@/components/ui/sections/empty";

const URL = "reports/order-cancellations";
const FILENAME = "order-cancellations-report.xlsx";
type PaymentStatusOption = PaymentStatus | "";

interface CancelledOrderRow {
  orderId: string;
  documentType: string;
  customerName: string;
  salesChannel: SalesChannel;
  orderDate: string;
  cancellationDate: string | null;
  originalAmount: number;
  paymentStatus: PaymentStatus;
  reason: string;
  cancelledByName: string;
  originalStatus: OrderStatus | "Not recorded";
  currentStatus: OrderStatus;
}

interface ReportData {
  summary: { totalCancelledOrders: number; totalCancelledValue: number };
  data: CancelledOrderRow[];
}

export default function OrderCancellationReport() {
  const { language, translate, translations } = useLanguage();
  const { data: warehouses } = useWarehouses();

  const title = translate("Order Cancellation Report", "تقرير إلغاء الطلبات");
  useDocumentTitle(title);

  const [searchParams, setSearchParams] = useSearchParams();

  const startDateParam = searchParams.get("startDate");
  const endDateParam = searchParams.get("endDate");
  const startDate = startDateParam ? new Date(startDateParam) : null;
  const endDate = endDateParam ? new Date(endDateParam) : null;
  const warehouse = searchParams.get("warehouse") || "";
  const paymentStatus = (searchParams.get("paymentStatus") || "") as PaymentStatusOption;
  const salesChannel = (searchParams.get("salesChannel") || "") as SalesChannel | "";

  const updateFilter = (key: string, value: string) => {
    if (!value) searchParams.delete(key);
    else searchParams.set(key, value);
    setSearchParams(searchParams);
  };

  const setStartDate = (v: string) => updateFilter("startDate", v);
  const setEndDate = (v: string) => updateFilter("endDate", v);
  const setWarehouse = (v: string) => updateFilter("warehouse", v);
  const setPaymentStatus = (v: PaymentStatusOption) => updateFilter("paymentStatus", v);
  const setSalesChannel = (v: SalesChannel | "") => updateFilter("salesChannel", v);

  const { privateRequest, loading, setLoading, error, setError, data, setData } = useDataHandler<ReportData>({
    initialData: { summary: { totalCancelledOrders: 0, totalCancelledValue: 0 }, data: [] },
    initialLoading: true,
  });

  const [search, setSearch] = useState("");
  const filteredRows = useMemo(() => {
    return data.data.filter((row) => matchesSearchTerm(search, [row.orderId, row.customerName, row.reason, row.cancelledByName]));
  }, [data, search]);

  const hasActiveFilters = Boolean(search || startDate || endDate || warehouse || paymentStatus || salesChannel);
  const clearFilters = () => {
    setSearch("");
    setSearchParams(new URLSearchParams());
  };

  function handleLoadData() {
    const controller = new AbortController();
    const canceled = { current: false };

    const executeFetch = async () => {
      const response = await privateRequest({ url: URL, params: { ...Object.fromEntries(searchParams) }, signal: controller.signal, language });
      setData({ summary: response.summary, data: response.data });
    };

    handleRequest(language, setLoading, setError, executeFetch, canceled);
    return () => {
      controller.abort();
      canceled.current = true;
    };
  }

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    const cancelRequest = handleLoadData();
    return cancelRequest;
  }, [searchParams]);

  const [downloading, setDownloading] = useState(false);

  return (
    <AdminLayoutBox
      header={{
        backLink: `/${paths.admin}/${paths.reports}`,
        title,
        border: true,
        sideElements: (
          <Button
            variant="light"
            color="green"
            radius="md"
            disabled={downloading}
            leftSection={downloading ? <solidIcons.Spinner className="animate-spin" /> : <solidIcons.Download />}
            onClick={async () => {
              setDownloading(true);
              await privateRequest({ method: "POST", url: URL, params: { ...Object.fromEntries(searchParams) }, filename: FILENAME, download: true });
              setDownloading(false);
            }}
          >
            {downloading ? translate("Preparing...", "جاري التحضير...") : translate("Download", "تحميل")}
          </Button>
        ),
      }}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <TextInput
            className="flex-1"
            label={translate("Search", "بحث")}
            placeholder={translate("Order ID, customer, reason...", "رقم الطلب، العميل، السبب...")}
            leftSection={<solidIcons.Search />}
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
          />
          {hasActiveFilters && (
            <Button variant="subtle" color="gray" onClick={clearFilters}>
              {translate("Clear Filters", "مسح الفلاتر")}
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <DateTimePicker
            label={translate("Start Date", "تاريخ البداية")}
            value={startDate}
            onChange={(date) => setStartDate(date?.toISOString() || "")}
            clearable
          />
          <DateTimePicker
            label={translate("End Date", "تاريخ النهاية")}
            value={endDate}
            onChange={(date) => setEndDate(date?.toISOString() || "")}
            clearable
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Select
            clearable
            label={translate("Warehouse", "المخزن")}
            value={warehouse}
            onChange={(v) => setWarehouse(v || "")}
            data={warehouses.map((w) => ({ value: w._id, label: w.name }))}
          />
          <Select
            clearable
            label={translate("Payment Status", "حالة الدفع")}
            value={paymentStatus}
            onChange={(v) => setPaymentStatus((v || "") as PaymentStatusOption)}
            data={paymentStatusesArray.map((s) => ({ value: s.value, label: translate(s.label.en, s.label.ar) }))}
          />
          <Select
            clearable
            label={translate("Sales Channel", "قناة البيع")}
            value={salesChannel}
            onChange={(v) => setSalesChannel((v || "") as SalesChannel | "")}
            data={allSalesChannelsArray.map((c) => ({ value: c.value, label: translate(c.label.en, c.label.ar) }))}
          />
        </div>
      </div>

      {loading ? (
        <LoadingSection message={translate("Generating report", "جاري إنشاء التقرير")} />
      ) : error ? (
        <ErrorSection errorMessage={error} errorTitle={translate("Error Generating Report", "خطأ في إنشاء التقرير")} button={{ text: translate("Try again", "حاول مرة أخرى"), onClick: handleLoadData }} />
      ) : data.data.length === 0 ? (
        <EmptySection useDefaultImg message={translate("No Data Found", "لا توجد بيانات")} />
      ) : filteredRows.length === 0 ? (
        <EmptySection useDefaultImg message={translate("No cancelled orders match your search", "لا توجد طلبات ملغاة مطابقة لبحثك")} />
      ) : (
        <>
          <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded border p-4">
              <Text size="sm" c="dimmed">{translate("Total Cancelled Orders", "إجمالي الطلبات الملغاة")}</Text>
              <Text size="xl" fw={700}>{data.summary.totalCancelledOrders}</Text>
            </div>
            <div className="rounded border p-4">
              <Text size="sm" c="dimmed">{translate("Total Cancelled Value", "إجمالي قيمة الإلغاء")}</Text>
              <Text size="xl" fw={700}>{data.summary.totalCancelledValue.toFixed(2)} {translations.currency}</Text>
            </div>
          </div>

          <div className="overflow-x-auto">
            <Table className="text-nowrap" verticalSpacing="xs" withColumnBorders>
              <Table.Thead className="bg-gray-100 text-gray-800">
                <Table.Tr>
                  <Table.Th>{translate("Document Number", "رقم المستند")}</Table.Th>
                  <Table.Th>{translate("Document Type", "نوع المستند")}</Table.Th>
                  <Table.Th>{translate("Customer", "العميل")}</Table.Th>
                  <Table.Th>{translate("Sales Channel", "قناة البيع")}</Table.Th>
                  <Table.Th>{translate("Order Date", "تاريخ الطلب")}</Table.Th>
                  <Table.Th>{translate("Cancellation Date", "تاريخ الإلغاء")}</Table.Th>
                  <Table.Th style={{ textAlign: "right" }}>{translate("Original Amount", "المبلغ الأصلي")}</Table.Th>
                  <Table.Th>{translate("Payment Status", "حالة الدفع")}</Table.Th>
                  <Table.Th style={{ minWidth: 220, whiteSpace: "normal" }}>{translate("Cancellation Reason", "سبب الإلغاء")}</Table.Th>
                  <Table.Th>{translate("Cancelled By", "تم الإلغاء بواسطة")}</Table.Th>
                  <Table.Th>{translate("Original Status", "الحالة الأصلية")}</Table.Th>
                  <Table.Th>{translate("Current Status", "الحالة الحالية")}</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {filteredRows.map((row) => (
                  <Table.Tr key={row.orderId} className="text-gray-600">
                    <Table.Td className="font-semibold text-gray-800">{row.orderId}</Table.Td>
                    <Table.Td>{row.documentType}</Table.Td>
                    <Table.Td>{row.customerName}</Table.Td>
                    <Table.Td>{getSalesChannelLabel(row.salesChannel, language)}</Table.Td>
                    <Table.Td>{formatDate(row.orderDate, language)}</Table.Td>
                    <Table.Td>{row.cancellationDate ? formatDate(row.cancellationDate, language) : "-"}</Table.Td>
                    <Table.Td style={{ textAlign: "right" }}>{row.originalAmount.toFixed(2)} {translations.currency}</Table.Td>
                    <Table.Td>{getPaymentStatusLabel(row.paymentStatus, language)}</Table.Td>
                    {/* Shown in full, never truncated - long reasons wrap instead of being cut off */}
                    <Table.Td style={{ whiteSpace: "normal", minWidth: 220 }}>{row.reason}</Table.Td>
                    <Table.Td>{row.cancelledByName || "-"}</Table.Td>
                    <Table.Td>{row.originalStatus === "Not recorded" ? row.originalStatus : getOrderStatusLabel(row.originalStatus, language)}</Table.Td>
                    <Table.Td>{getOrderStatusLabel(row.currentStatus, language)}</Table.Td>
                  </Table.Tr>
                ))}
                <Table.Tr className="font-semibold text-gray-800" style={{ backgroundColor: "#f3f4f6" }}>
                  <Table.Td colSpan={6}>{translate("Total", "المجموع")}</Table.Td>
                  <Table.Td style={{ textAlign: "right" }}>
                    {filteredRows.reduce((sum, r) => sum + r.originalAmount, 0).toFixed(2)} {translations.currency}
                  </Table.Td>
                  <Table.Td colSpan={5} />
                </Table.Tr>
              </Table.Tbody>
            </Table>
          </div>
        </>
      )}
    </AdminLayoutBox>
  );
}
