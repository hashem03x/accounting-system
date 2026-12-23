import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useLanguage } from "@/context/LanguageContext";
import { useWarehouses } from "@/context/WarehousesContext";
import useDocumentTitle from "@/hooks/useDocumentTitle";
import useDataHandler from "@/hooks/useDataHandler";
import handleRequest from "@/utils/helpers/handle-request";
import paths from "@/utils/constants/paths";
import { SalesChannel, OrderStatus } from "@/types/orders";
import { PaymentStatus } from "@/types/payment";
import { allSalesChannelsArray, getSalesChannelLabel } from "@/utils/constants/sales-channels";
import { orderStatusesArray } from "@/utils/constants/order-statuses";
import { paymentStatusesArray } from "@/utils/constants/payment-statuses";
import { solidIcons } from "@/components/icons";
import { DateTimePicker } from "@mantine/dates";
import { Button, Select, Table, Text } from "@mantine/core";
import AdminLayoutBox from "@/components/ui/admin-layout-box";
import LoadingSection from "@/components/ui/sections/loading";
import ErrorSection from "@/components/ui/sections/error";
import EmptySection from "@/components/ui/sections/empty";
import { Bar } from "react-chartjs-2";
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ChartOptions } from "chart.js";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const URL = "reports/sales-channel";
const FILENAME = "sales-by-channel-report.xlsx";

interface ChannelRow {
  salesChannel: SalesChannel;
  totalOrders: number;
  paidOrders: number;
  cancelledOrders: number;
  returnedOrders: number;
  grossSales: number;
  discounts: number;
  returnsAmount: number;
  netSales: number;
  itemsSold: number;
  averageOrderValue: number;
  orderPercentage: number;
  revenuePercentage: number;
}

interface Summary {
  totalOrders: number;
  totalSales: number;
  totalDiscounts: number;
  totalReturns: number;
  totalNetSales: number;
  averageOrderValue: number;
  bestPerformingChannel: SalesChannel | null;
}

interface ReportData {
  summary: Summary;
  data: ChannelRow[];
}

const emptySummary: Summary = {
  totalOrders: 0,
  totalSales: 0,
  totalDiscounts: 0,
  totalReturns: 0,
  totalNetSales: 0,
  averageOrderValue: 0,
  bestPerformingChannel: null,
};

export default function SalesChannelReport() {
  const { language, translate, translations } = useLanguage();
  const { data: warehouses } = useWarehouses();

  const title = translate("Sales by Channel Report", "تقرير المبيعات حسب القناة");
  useDocumentTitle(title);

  const [searchParams, setSearchParams] = useSearchParams();

  const startDateParam = searchParams.get("startDate");
  const endDateParam = searchParams.get("endDate");
  const startDate = startDateParam ? new Date(startDateParam) : null;
  const endDate = endDateParam ? new Date(endDateParam) : null;
  const salesChannel = (searchParams.get("salesChannel") || "") as SalesChannel | "";
  const warehouse = searchParams.get("warehouse") || "";
  const orderStatus = (searchParams.get("orderStatus") || "") as OrderStatus | "";
  const paymentStatus = (searchParams.get("paymentStatus") || "") as PaymentStatus | "";

  const updateFilter = (key: string, value: string) => {
    if (!value) searchParams.delete(key);
    else searchParams.set(key, value);
    setSearchParams(searchParams);
  };

  const setStartDate = (v: string) => updateFilter("startDate", v);
  const setEndDate = (v: string) => updateFilter("endDate", v);
  const setSalesChannel = (v: SalesChannel | "") => updateFilter("salesChannel", v);
  const setWarehouse = (v: string) => updateFilter("warehouse", v);
  const setOrderStatus = (v: OrderStatus | "") => updateFilter("orderStatus", v);
  const setPaymentStatus = (v: PaymentStatus | "") => updateFilter("paymentStatus", v);

  const { privateRequest, loading, setLoading, error, setError, data, setData } = useDataHandler<ReportData>({
    initialData: { summary: emptySummary, data: [] },
    initialLoading: true,
  });

  const hasActiveFilters = Boolean(startDate || endDate || salesChannel || warehouse || orderStatus || paymentStatus);
  const clearFilters = () => setSearchParams(new URLSearchParams());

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

  const chartLabels = data.data.map((row) => getSalesChannelLabel(row.salesChannel, language));
  const netSalesChartData = {
    labels: chartLabels,
    datasets: [
      {
        label: translate("Net Sales", "صافي المبيعات"),
        data: data.data.map((row) => row.netSales),
        backgroundColor: "#36A2EB",
      },
    ],
  };
  const ordersChartData = {
    labels: chartLabels,
    datasets: [
      {
        label: translate("Total Orders", "إجمالي الطلبات"),
        data: data.data.map((row) => row.totalOrders),
        backgroundColor: "#32CD32",
      },
    ],
  };
  const chartOptions: ChartOptions<"bar"> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true } },
  };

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
        <div className="flex justify-end">
          {hasActiveFilters && (
            <Button variant="subtle" color="gray" onClick={clearFilters}>
              {translate("Clear Filters", "مسح الفلاتر")}
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <DateTimePicker label={translate("Start Date", "تاريخ البداية")} value={startDate} onChange={(d) => setStartDate(d?.toISOString() || "")} clearable />
          <DateTimePicker label={translate("End Date", "تاريخ النهاية")} value={endDate} onChange={(d) => setEndDate(d?.toISOString() || "")} clearable />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Select
            clearable
            label={translate("Sales Channel", "قناة البيع")}
            value={salesChannel}
            onChange={(v) => setSalesChannel((v || "") as SalesChannel | "")}
            data={allSalesChannelsArray.map((c) => ({ value: c.value, label: translate(c.label.en, c.label.ar) }))}
          />
          <Select clearable label={translate("Warehouse", "المخزن")} value={warehouse} onChange={(v) => setWarehouse(v || "")} data={warehouses.map((w) => ({ value: w._id, label: w.name }))} />
          <Select
            clearable
            label={translate("Order Status", "حالة الطلب")}
            value={orderStatus}
            onChange={(v) => setOrderStatus((v || "") as OrderStatus | "")}
            data={orderStatusesArray.map((s) => ({ value: s.value, label: translate(s.label.en, s.label.ar) }))}
          />
          <Select
            clearable
            label={translate("Payment Status", "حالة الدفع")}
            value={paymentStatus}
            onChange={(v) => setPaymentStatus((v || "") as PaymentStatus | "")}
            data={paymentStatusesArray.map((s) => ({ value: s.value, label: translate(s.label.en, s.label.ar) }))}
          />
        </div>
      </div>

      {loading ? (
        <LoadingSection message={translate("Generating report", "جاري إنشاء التقرير")} />
      ) : error ? (
        <ErrorSection errorMessage={error} errorTitle={translate("Error Generating Report", "خطأ في إنشاء التقرير")} button={{ text: translate("Try again", "حاول مرة أخرى"), onClick: handleLoadData }} />
      ) : data.data.length === 0 ? (
        <EmptySection useDefaultImg message={translate("No Data Found", "لا توجد بيانات")} />
      ) : (
        <>
          {/* Summary cards */}
          <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div className="rounded border p-4">
              <Text size="sm" c="dimmed">{translate("Total Orders", "إجمالي الطلبات")}</Text>
              <Text size="xl" fw={700}>{data.summary.totalOrders}</Text>
            </div>
            <div className="rounded border p-4">
              <Text size="sm" c="dimmed">{translate("Total Sales (Gross)", "إجمالي المبيعات (قبل الخصومات)")}</Text>
              <Text size="xl" fw={700}>{data.summary.totalSales.toFixed(2)} {translations.currency}</Text>
            </div>
            <div className="rounded border p-4">
              <Text size="sm" c="dimmed">{translate("Total Net Sales", "صافي المبيعات")}</Text>
              <Text size="xl" fw={700}>{data.summary.totalNetSales.toFixed(2)} {translations.currency}</Text>
            </div>
            <div className="rounded border p-4">
              <Text size="sm" c="dimmed">{translate("Total Discounts", "إجمالي الخصومات")}</Text>
              <Text size="xl" fw={700}>{data.summary.totalDiscounts.toFixed(2)} {translations.currency}</Text>
            </div>
            <div className="rounded border p-4">
              <Text size="sm" c="dimmed">{translate("Total Returns/Refunds", "إجمالي المرتجعات")}</Text>
              <Text size="xl" fw={700}>{data.summary.totalReturns.toFixed(2)} {translations.currency}</Text>
            </div>
            <div className="rounded border p-4">
              <Text size="sm" c="dimmed">{translate("Average Order Value", "متوسط قيمة الطلب")}</Text>
              <Text size="xl" fw={700}>{data.summary.averageOrderValue.toFixed(2)} {translations.currency}</Text>
            </div>
            <div className="rounded border p-4 md:col-span-2">
              <Text size="sm" c="dimmed">{translate("Best Performing Channel", "أفضل قناة أداءً")}</Text>
              <Text size="xl" fw={700}>
                {data.summary.bestPerformingChannel ? getSalesChannelLabel(data.summary.bestPerformingChannel, language) : "-"}
              </Text>
            </div>
          </div>

          {/* Charts */}
          <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded border p-4" style={{ height: 320 }}>
              <Text size="sm" fw={600} className="mb-2">{translate("Net Sales by Sales Channel", "صافي المبيعات حسب القناة")}</Text>
              <Bar data={netSalesChartData} options={chartOptions} />
            </div>
            <div className="rounded border p-4" style={{ height: 320 }}>
              <Text size="sm" fw={600} className="mb-2">{translate("Orders by Sales Channel", "عدد الطلبات حسب القناة")}</Text>
              <Bar data={ordersChartData} options={chartOptions} />
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <Table className="text-nowrap" verticalSpacing="xs" withColumnBorders>
              <Table.Thead className="bg-gray-100 text-gray-800">
                <Table.Tr>
                  <Table.Th>{translate("Sales Channel", "قناة البيع")}</Table.Th>
                  <Table.Th style={{ textAlign: "right" }}>{translate("Total Orders", "إجمالي الطلبات")}</Table.Th>
                  <Table.Th style={{ textAlign: "right" }}>{translate("Paid Orders", "طلبات مدفوعة")}</Table.Th>
                  <Table.Th style={{ textAlign: "right" }}>{translate("Cancelled Orders", "طلبات ملغاة")}</Table.Th>
                  <Table.Th style={{ textAlign: "right" }}>{translate("Returned Orders", "طلبات مرتجعة")}</Table.Th>
                  <Table.Th style={{ textAlign: "right" }}>{translate("Gross Sales", "المبيعات الإجمالية")}</Table.Th>
                  <Table.Th style={{ textAlign: "right" }}>{translate("Discounts", "الخصومات")}</Table.Th>
                  <Table.Th style={{ textAlign: "right" }}>{translate("Returns/Refunds", "المرتجعات")}</Table.Th>
                  <Table.Th style={{ textAlign: "right" }}>{translate("Net Sales", "صافي المبيعات")}</Table.Th>
                  <Table.Th style={{ textAlign: "right" }}>{translate("Items Sold", "القطع المباعة")}</Table.Th>
                  <Table.Th style={{ textAlign: "right" }}>{translate("Average Order Value", "متوسط قيمة الطلب")}</Table.Th>
                  <Table.Th style={{ textAlign: "right" }}>{translate("Order %", "نسبة الطلبات")}</Table.Th>
                  <Table.Th style={{ textAlign: "right" }}>{translate("Revenue %", "نسبة الإيرادات")}</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {data.data.map((row) => (
                  <Table.Tr key={row.salesChannel} className="text-gray-600">
                    <Table.Td className="font-semibold text-gray-800">{getSalesChannelLabel(row.salesChannel, language)}</Table.Td>
                    <Table.Td style={{ textAlign: "right" }}>{row.totalOrders}</Table.Td>
                    <Table.Td style={{ textAlign: "right" }}>{row.paidOrders}</Table.Td>
                    <Table.Td style={{ textAlign: "right" }}>{row.cancelledOrders}</Table.Td>
                    <Table.Td style={{ textAlign: "right" }}>{row.returnedOrders}</Table.Td>
                    <Table.Td style={{ textAlign: "right" }}>{row.grossSales.toFixed(2)}</Table.Td>
                    <Table.Td style={{ textAlign: "right" }}>{row.discounts.toFixed(2)}</Table.Td>
                    <Table.Td style={{ textAlign: "right" }}>{row.returnsAmount.toFixed(2)}</Table.Td>
                    <Table.Td style={{ textAlign: "right" }} className="font-semibold text-gray-800">{row.netSales.toFixed(2)}</Table.Td>
                    <Table.Td style={{ textAlign: "right" }}>{row.itemsSold}</Table.Td>
                    <Table.Td style={{ textAlign: "right" }}>{row.averageOrderValue.toFixed(2)}</Table.Td>
                    <Table.Td style={{ textAlign: "right" }}>{row.orderPercentage.toFixed(1)}%</Table.Td>
                    <Table.Td style={{ textAlign: "right" }}>{row.revenuePercentage.toFixed(1)}%</Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </div>

          <Text size="xs" c="dimmed" className="mt-2">
            {translate(
              "Drill down into a channel's underlying orders from the Sales Orders Report using the Sales Channel filter.",
              "للاطلاع على الطلبات التفصيلية لكل قناة، استخدم فلتر قناة البيع في تقرير طلبات البيع.",
            )}
          </Text>
        </>
      )}
    </AdminLayoutBox>
  );
}
