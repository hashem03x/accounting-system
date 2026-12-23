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
import { solidIcons } from "@/components/icons";
import { DateTimePicker } from "@mantine/dates";
import { Button, Select, Table, TextInput } from "@mantine/core";
import AdminLayoutBox from "@/components/ui/admin-layout-box";
import LoadingSection from "@/components/ui/sections/loading";
import ErrorSection from "@/components/ui/sections/error";
import EmptySection from "@/components/ui/sections/empty";

const URL = "reports/purchase-order-line-items";
const FILENAME = "purchase-order-line-items-report.xlsx";

interface PoLineItemRow {
  poId: string;
  poDate: string;
  vendor: string;
  warehouse: string;
  variantCode: string;
  sku: string;
  product: string;
  quantityOrdered: number;
  quantityReceived: number;
  actualReceivedDate: string;
  unitCost: number;
  landedCost: number;
  poStatus: string;
}

export default function PurchaseOrderLineItemsReport() {
  const { language, translate } = useLanguage();
  const { data: warehouses } = useWarehouses();

  const title = translate("Purchase Order Line Items Report", "تقرير تفاصيل طلبات الشراء");
  useDocumentTitle(title);

  const [searchParams, setSearchParams] = useSearchParams();

  const startDateParam = searchParams.get("startDate");
  const endDateParam = searchParams.get("endDate");
  const startDate = startDateParam ? new Date(startDateParam) : null;
  const endDate = endDateParam ? new Date(endDateParam) : null;
  const warehouse = searchParams.get("warehouse") || "";
  const variantCode = searchParams.get("variantCode") || "";

  const updateFilter = (key: string, value: string) => {
    if (!value) searchParams.delete(key);
    else searchParams.set(key, value);
    setSearchParams(searchParams);
  };

  const setStartDate = (v: string) => updateFilter("startDate", v);
  const setEndDate = (v: string) => updateFilter("endDate", v);
  const setWarehouse = (v: string) => updateFilter("warehouse", v);
  const setVariantCode = (v: string) => updateFilter("variantCode", v);

  const { privateRequest, loading, setLoading, error, setError, data, setData } = useDataHandler<PoLineItemRow[]>({
    initialData: [],
    initialLoading: true,
  });

  const [search, setSearch] = useState("");
  const filteredData = useMemo(() => {
    return data.filter((row) => matchesSearchTerm(search, [row.poId, row.vendor, row.variantCode, row.sku, row.product]));
  }, [data, search]);

  const hasActiveFilters = Boolean(search || startDate || endDate || warehouse || variantCode);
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
            placeholder={translate("PO ID, vendor, variant, product...", "رقم الطلب، المورد، الصنف، المنتج...")}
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

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Select clearable label={translate("Warehouse", "المخزن")} value={warehouse} onChange={(v) => setWarehouse(v || "")} data={warehouses.map((w) => ({ value: w._id, label: w.name }))} />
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
                <Table.Th>{translate("PO ID", "رقم الطلب")}</Table.Th>
                <Table.Th>{translate("PO Date", "تاريخ الطلب")}</Table.Th>
                <Table.Th>{translate("Vendor", "المورد")}</Table.Th>
                <Table.Th>{translate("Warehouse", "المخزن")}</Table.Th>
                <Table.Th>{translate("Variant Code", "كود الصنف")}</Table.Th>
                <Table.Th>{translate("SKU", "SKU")}</Table.Th>
                <Table.Th>{translate("Product", "المنتج")}</Table.Th>
                <Table.Th style={{ textAlign: "right" }}>{translate("Quantity Ordered", "الكمية المطلوبة")}</Table.Th>
                <Table.Th style={{ textAlign: "right" }}>{translate("Quantity Received", "الكمية المستلمة")}</Table.Th>
                <Table.Th>{translate("Actual Received Date", "تاريخ الاستلام الفعلي")}</Table.Th>
                <Table.Th style={{ textAlign: "right" }}>{translate("Unit Cost", "تكلفة الوحدة")}</Table.Th>
                <Table.Th style={{ textAlign: "right" }}>{translate("Landed Cost", "التكلفة الإجمالية")}</Table.Th>
                <Table.Th>{translate("PO Status", "حالة الطلب")}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {filteredData.map((row, i) => (
                <Table.Tr key={`${row.poId}-${row.variantCode}-${i}`} className="text-gray-600">
                  <Table.Td className="font-semibold text-gray-800">{row.poId}</Table.Td>
                  <Table.Td>{formatDate(row.poDate, language)}</Table.Td>
                  <Table.Td>{row.vendor}</Table.Td>
                  <Table.Td>{row.warehouse}</Table.Td>
                  <Table.Td>{row.variantCode}</Table.Td>
                  <Table.Td>{row.sku}</Table.Td>
                  <Table.Td>{row.product}</Table.Td>
                  <Table.Td style={{ textAlign: "right" }}>{row.quantityOrdered}</Table.Td>
                  <Table.Td style={{ textAlign: "right" }}>{row.quantityReceived}</Table.Td>
                  <Table.Td>{formatDate(row.actualReceivedDate, language)}</Table.Td>
                  <Table.Td style={{ textAlign: "right" }}>{row.unitCost.toFixed(2)}</Table.Td>
                  <Table.Td style={{ textAlign: "right" }}>{row.landedCost.toFixed(2)}</Table.Td>
                  <Table.Td>{row.poStatus}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </div>
      )}
    </AdminLayoutBox>
  );
}
