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
import { solidIcons } from "@/components/icons";
import { DateTimePicker } from "@mantine/dates";
import { Button, Select, Table, TextInput } from "@mantine/core";
import AdminLayoutBox from "@/components/ui/admin-layout-box";
import LoadingSection from "@/components/ui/sections/loading";
import ErrorSection from "@/components/ui/sections/error";
import EmptySection from "@/components/ui/sections/empty";

const URL = "reports/stock-movement-ledger";
const FILENAME = "stock-movement-ledger.xlsx";

type MovementType = "Sale" | "Purchase" | "Transfer" | "Return" | "Adjustment";

interface MovementRow {
  date: string;
  variantCode: string;
  sku: string;
  product: string;
  warehouse: string;
  quantityChange: number;
  quantityIn: number;
  quantityOut: number;
  movementType: MovementType;
  referenceId: string;
  sourceDocument: string;
  user: string;
  notes: string;
  runningBalance: number;
  isGroupOpening?: boolean;
  openingBalance?: number;
}

export default function StockMovementLedgerReport() {
  const { language, translate } = useLanguage();
  const { data: warehouses } = useWarehouses();

  const title = translate("Stock Movement Ledger", "سجل حركة المخزون");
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

  const { privateRequest, loading, setLoading, error, setError, data, setData } = useDataHandler<MovementRow[]>({
    initialData: [],
    initialLoading: true,
  });

  const [search, setSearch] = useState("");
  const [movementTypeFilter, setMovementTypeFilter] = useState<MovementType | "">("");
  const filteredData = useMemo(() => {
    return data
      .filter((row) => (movementTypeFilter ? row.movementType === movementTypeFilter : true))
      .filter((row) => matchesSearchTerm(search, [row.variantCode, row.sku, row.product, row.referenceId, row.user, row.notes]));
  }, [data, search, movementTypeFilter]);

  const hasActiveFilters = Boolean(search || startDate || endDate || warehouse || variantCode || movementTypeFilter);
  const clearFilters = () => {
    setSearch("");
    setMovementTypeFilter("");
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
            placeholder={translate("Variant, SKU, product, reference, user, notes...", "الصنف، SKU، المنتج، المرجع، المستخدم، ملاحظات...")}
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

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Select clearable label={translate("Warehouse", "المخزن")} value={warehouse} onChange={(v) => setWarehouse(v || "")} data={warehouses.map((w) => ({ value: w._id, label: w.name }))} />
          <TextInput label={translate("Variant Code", "كود الصنف")} value={variantCode} onChange={(e) => setVariantCode(e.currentTarget.value)} />
          <Select
            clearable
            label={translate("Movement Type", "نوع الحركة")}
            value={movementTypeFilter}
            onChange={(v) => setMovementTypeFilter((v || "") as MovementType | "")}
            data={[
              { value: "Sale", label: translate("Sale", "بيع") },
              { value: "Purchase", label: translate("Purchase", "شراء") },
              { value: "Transfer", label: translate("Transfer", "نقل") },
              { value: "Return", label: translate("Return", "إرجاع") },
              { value: "Adjustment", label: translate("Adjustment", "تعديل") },
            ]}
          />
        </div>
      </div>

      {loading ? (
        <LoadingSection message={translate("Generating report", "جاري إنشاء التقرير")} />
      ) : error ? (
        <ErrorSection errorMessage={error} errorTitle={translate("Error Generating Report", "خطأ في إنشاء التقرير")} button={{ text: translate("Try again", "حاول مرة أخرى"), onClick: handleLoadData }} />
      ) : data.length === 0 ? (
        <EmptySection useDefaultImg message={translate("No Data Found", "لا توجد بيانات")} />
      ) : filteredData.length === 0 ? (
        <EmptySection useDefaultImg message={translate("No movements match your search", "لا توجد حركات مطابقة لبحثك")} />
      ) : (
        <div className="overflow-x-auto">
          <Table className="text-nowrap" verticalSpacing="xs" withColumnBorders>
            <Table.Thead className="bg-gray-100 text-gray-800">
              <Table.Tr>
                <Table.Th>{translate("Date & Time", "التاريخ والوقت")}</Table.Th>
                <Table.Th>{translate("Variant Code", "كود الصنف")}</Table.Th>
                <Table.Th>{translate("SKU", "SKU")}</Table.Th>
                <Table.Th>{translate("Product", "المنتج")}</Table.Th>
                <Table.Th>{translate("Warehouse", "المخزن")}</Table.Th>
                <Table.Th style={{ textAlign: "right" }}>{translate("Quantity In", "الوارد")}</Table.Th>
                <Table.Th style={{ textAlign: "right" }}>{translate("Quantity Out", "الصادر")}</Table.Th>
                <Table.Th style={{ textAlign: "right" }}>{translate("Running Balance", "الرصيد الجاري")}</Table.Th>
                <Table.Th>{translate("Movement Type", "نوع الحركة")}</Table.Th>
                <Table.Th>{translate("Source Document", "المستند المصدر")}</Table.Th>
                <Table.Th>{translate("User", "المستخدم")}</Table.Th>
                <Table.Th>{translate("Notes", "ملاحظات")}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {filteredData.map((row, i) => (
                <Table.Tr key={`${row.referenceId}-${row.variantCode}-${i}`} className="text-gray-600">
                  <Table.Td>{formatDateAndTime(row.date, language)}</Table.Td>
                  <Table.Td className="font-semibold text-gray-800">{row.variantCode}</Table.Td>
                  <Table.Td>{row.sku}</Table.Td>
                  <Table.Td>{row.product}</Table.Td>
                  <Table.Td>{row.warehouse}</Table.Td>
                  <Table.Td style={{ textAlign: "right" }} className="text-green-600">
                    {row.quantityIn > 0 ? `+${row.quantityIn}` : ""}
                  </Table.Td>
                  <Table.Td style={{ textAlign: "right" }} className="text-red-600">
                    {row.quantityOut > 0 ? `-${row.quantityOut}` : ""}
                  </Table.Td>
                  <Table.Td style={{ textAlign: "right" }} className="font-semibold text-gray-800">
                    {row.runningBalance}
                    {row.isGroupOpening && (
                      <div className="text-xs font-normal text-gray-400">
                        {translate("Opening", "افتتاحي")}: {row.openingBalance}
                      </div>
                    )}
                  </Table.Td>
                  <Table.Td>{row.movementType}</Table.Td>
                  <Table.Td>{row.sourceDocument || row.referenceId}</Table.Td>
                  <Table.Td>{row.user}</Table.Td>
                  <Table.Td>{row.notes}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </div>
      )}
    </AdminLayoutBox>
  );
}
