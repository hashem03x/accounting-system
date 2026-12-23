import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useLanguage } from "@/context/LanguageContext";
import { useWarehouses } from "@/context/WarehousesContext";
import useDocumentTitle from "@/hooks/useDocumentTitle";
import useDataHandler from "@/hooks/useDataHandler";
import handleRequest from "@/utils/helpers/handle-request";
import { matchesSearchTerm } from "@/utils/helpers/local-search";
import { formatDateAndTime } from "@/utils/helpers/date-formaters";
import paths from "@/utils/constants/paths";
import { OrderSource, OrderStatus, SalesChannel } from "@/types/orders";
import { allSalesChannelsArray } from "@/utils/constants/sales-channels";
import { orderSourcesArray } from "@/utils/constants/order-sources";
import { orderStatusesArray } from "@/utils/constants/order-statuses";
import { solidIcons } from "@/components/icons";
import { DateTimePicker } from "@mantine/dates";
import { Button, Select, Table, TextInput } from "@mantine/core";
import AdminLayoutBox from "@/components/ui/admin-layout-box";
import LoadingSection from "@/components/ui/sections/loading";
import ErrorSection from "@/components/ui/sections/error";
import EmptySection from "@/components/ui/sections/empty";

const URL = "reports/sales-line-items";
const FILENAME = "sales-line-items-report.xlsx";

interface LineItemRow {
  orderId: string;
  orderDate: string;
  salesChannel: SalesChannel;
  source: OrderSource;
  warehouse: string;
  variantCode: string;
  sku: string;
  product: string;
  color: string;
  size: string;
  quantity: number;
  listPrice: number;
  discount: number;
  netUnitPrice: number;
  unitCostAtTimeOfSale: number;
  orderStatus: OrderStatus;
}

export default function SalesLineItemsReport() {
  const { language, translate } = useLanguage();
  const { data: warehouses } = useWarehouses();

  const title = translate("Sales Line Items Report", "تقرير تفاصيل المبيعات");
  useDocumentTitle(title);

  const [searchParams, setSearchParams] = useSearchParams();

  const startDateParam = searchParams.get("startDate");
  const endDateParam = searchParams.get("endDate");
  const startDate = startDateParam ? new Date(startDateParam) : null;
  const endDate = endDateParam ? new Date(endDateParam) : null;
  const warehouse = searchParams.get("warehouse") || "";
  const salesChannel = (searchParams.get("salesChannel") || "") as SalesChannel | "";
  const source = (searchParams.get("source") || "") as OrderSource | "";
  const orderStatus = (searchParams.get("orderStatus") || "") as OrderStatus | "";
  const variantCode = searchParams.get("variantCode") || "";

  const updateFilter = (key: string, value: string) => {
    if (!value) searchParams.delete(key);
    else searchParams.set(key, value);
    setSearchParams(searchParams);
  };

  const setStartDate = (v: string) => updateFilter("startDate", v);
  const setEndDate = (v: string) => updateFilter("endDate", v);
  const setWarehouse = (v: string) => updateFilter("warehouse", v);
  const setSalesChannel = (v: SalesChannel | "") => updateFilter("salesChannel", v);
  const setSource = (v: OrderSource | "") => updateFilter("source", v);
  const setOrderStatus = (v: OrderStatus | "") => updateFilter("orderStatus", v);
  const setVariantCode = (v: string) => updateFilter("variantCode", v);

  const { privateRequest, loading, setLoading, error, setError, data, setData } = useDataHandler<LineItemRow[]>({
    initialData: [],
    initialLoading: true,
  });

  const [search, setSearch] = useState("");
  const filteredData = useMemo(() => {
    return data.filter((row) => matchesSearchTerm(search, [row.orderId, row.variantCode, row.sku, row.product, row.color, row.size]));
  }, [data, search]);

  const hasActiveFilters = Boolean(search || startDate || endDate || warehouse || salesChannel || source || orderStatus || variantCode);
  const clearFilters = () => {
    setSearch("");
    setSearchParams(new URLSearchParams());
  };

  function handleLoadData() {
    const controller = new AbortController();
    const canceled = { current: false };

    const executeFetch = async () => {
      const response = await privateRequest({ url: URL, params: { ...Object.fromEntries(searchParams) }, signal: controller.signal, language });
      setData(response.data);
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
            placeholder={translate("Order ID, variant, SKU, product...", "رقم الطلب، الصنف، SKU، المنتج...")}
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
          <DateTimePicker label={translate("Start Date", "تاريخ البداية")} value={startDate} onChange={(d) => setStartDate(d?.toISOString() || "")} clearable />
          <DateTimePicker label={translate("End Date", "تاريخ النهاية")} value={endDate} onChange={(d) => setEndDate(d?.toISOString() || "")} clearable />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-6">
          <Select clearable label={translate("Warehouse", "المخزن")} value={warehouse} onChange={(v) => setWarehouse(v || "")} data={warehouses.map((w) => ({ value: w._id, label: w.name }))} />
          <Select
            clearable
            label={translate("Sales Channel", "قناة البيع")}
            value={salesChannel}
            onChange={(v) => setSalesChannel((v || "") as SalesChannel | "")}
            data={allSalesChannelsArray.map((c) => ({ value: c.value, label: translate(c.label.en, c.label.ar) }))}
          />
          <Select
            clearable
            label={translate("Source", "المصدر")}
            value={source}
            onChange={(v) => setSource((v || "") as OrderSource | "")}
            data={orderSourcesArray.map((s) => ({ value: s.value, label: translate(s.label.en, s.label.ar) }))}
          />
          <Select
            clearable
            label={translate("Order Status", "حالة الطلب")}
            value={orderStatus}
            onChange={(v) => setOrderStatus((v || "") as OrderStatus | "")}
            data={orderStatusesArray.map((s) => ({ value: s.value, label: translate(s.label.en, s.label.ar) }))}
          />
          <TextInput label={translate("Variant Code", "كود الصنف")} value={variantCode} onChange={(e) => setVariantCode(e.currentTarget.value)} />
        </div>
      </div>

      {loading ? (
        <LoadingSection message={translate("Generating report", "جاري إنشاء التقرير")} />
      ) : error ? (
        <ErrorSection errorMessage={error} errorTitle={translate("Error Generating Report", "خطأ في إنشاء التقرير")} button={{ text: translate("Try again", "حاول مرة أخرى"), onClick: handleLoadData }} />
      ) : data.length === 0 ? (
        <EmptySection useDefaultImg message={translate("No Data Found", "لا توجد بيانات")} />
      ) : filteredData.length === 0 ? (
        <EmptySection useDefaultImg message={translate("No line items match your search", "لا توجد عناصر مطابقة لبحثك")} />
      ) : (
        <div className="overflow-x-auto">
          <Table className="text-nowrap" verticalSpacing="xs" withColumnBorders>
            <Table.Thead className="bg-gray-100 text-gray-800">
              <Table.Tr>
                <Table.Th>{translate("Order ID", "رقم الطلب")}</Table.Th>
                <Table.Th>{translate("Order Date & Time", "تاريخ ووقت الطلب")}</Table.Th>
                <Table.Th>{translate("Sales Channel", "قناة البيع")}</Table.Th>
                <Table.Th>{translate("Source", "المصدر")}</Table.Th>
                <Table.Th>{translate("Warehouse", "المخزن")}</Table.Th>
                <Table.Th>{translate("Variant Code", "كود الصنف")}</Table.Th>
                <Table.Th>{translate("SKU", "SKU")}</Table.Th>
                <Table.Th>{translate("Product", "المنتج")}</Table.Th>
                <Table.Th>{translate("Color", "اللون")}</Table.Th>
                <Table.Th>{translate("Size", "المقاس")}</Table.Th>
                <Table.Th style={{ textAlign: "right" }}>{translate("Quantity", "الكمية")}</Table.Th>
                <Table.Th style={{ textAlign: "right" }}>{translate("List Price", "السعر الأساسي")}</Table.Th>
                <Table.Th style={{ textAlign: "right" }}>{translate("Discount", "الخصم")}</Table.Th>
                <Table.Th style={{ textAlign: "right" }}>{translate("Net Unit Price", "صافي سعر الوحدة")}</Table.Th>
                <Table.Th style={{ textAlign: "right" }}>{translate("Unit Cost at Time of Sale", "تكلفة الوحدة وقت البيع")}</Table.Th>
                <Table.Th>{translate("Order Status", "حالة الطلب")}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {filteredData.map((row, i) => (
                <Table.Tr key={`${row.orderId}-${row.variantCode}-${i}`} className="text-gray-600">
                  <Table.Td className="font-semibold text-gray-800">{row.orderId}</Table.Td>
                  <Table.Td>{formatDateAndTime(row.orderDate, language)}</Table.Td>
                  <Table.Td>{row.salesChannel}</Table.Td>
                  <Table.Td>{row.source}</Table.Td>
                  <Table.Td>{row.warehouse}</Table.Td>
                  <Table.Td>{row.variantCode}</Table.Td>
                  <Table.Td>{row.sku}</Table.Td>
                  <Table.Td>{row.product}</Table.Td>
                  <Table.Td>{row.color}</Table.Td>
                  <Table.Td>{row.size}</Table.Td>
                  <Table.Td style={{ textAlign: "right" }}>{row.quantity}</Table.Td>
                  <Table.Td style={{ textAlign: "right" }}>{row.listPrice.toFixed(2)}</Table.Td>
                  <Table.Td style={{ textAlign: "right" }}>{row.discount.toFixed(2)}</Table.Td>
                  <Table.Td style={{ textAlign: "right" }}>{row.netUnitPrice.toFixed(2)}</Table.Td>
                  <Table.Td style={{ textAlign: "right" }}>{row.unitCostAtTimeOfSale.toFixed(2)}</Table.Td>
                  <Table.Td>{row.orderStatus}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </div>
      )}
    </AdminLayoutBox>
  );
}
