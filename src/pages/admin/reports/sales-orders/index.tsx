import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useLanguage } from "@/context/LanguageContext";
import { useWarehouses } from "@/context/WarehousesContext";
import useWarehouseHelpers from "@/hooks/useWarehouseHelpers";
import useDocumentTitle from "@/hooks/useDocumentTitle";
import useDataHandler from "@/hooks/useDataHandler";
import handleRequest from "@/utils/helpers/handle-request";
import { matchesSearchTerm } from "@/utils/helpers/local-search";
import paths from "@/utils/constants/paths";
import { SortOrder } from "@/types/global";
import { OrderSource, SalesChannel, SalesOrder } from "@/types/orders";
import { PaymentStatus } from "@/types/payment";
import { sortOrdersArray } from "@/utils/constants/sort-order";
import { getOrderSourceLabel, isCashierOrder, orderSourcesArray } from "@/utils/constants/order-sources";
import { getSalesChannelLabel, allSalesChannelsArray } from "@/utils/constants/sales-channels";
import { getPaymentStatusLabel, paymentStatusesArray } from "@/utils/constants/payment-statuses";
import { formatDateAndTime } from "@/utils/helpers/date-formaters";
import { solidIcons } from "@/components/icons";
import { DateTimePicker } from "@mantine/dates";
import { Button, Select, Table, TextInput } from "@mantine/core";
import AdminLayoutBox from "@/components/ui/admin-layout-box";
import LoadingSection from "@/components/ui/sections/loading";
import ErrorSection from "@/components/ui/sections/error";
import EmptySection from "@/components/ui/sections/empty";

const URL = "reports/sales-orders";
const FILENAME = "sales-orders-report.xlsx";
type ReportData = SalesOrder[];
type SourceOption = OrderSource | "";
type SalesChannelOption = SalesChannel | "";
type PaymentStatusOption = PaymentStatus | "";
type SortByOption = "totalAmount" | "paidAmount" | "remainingAmount" | "createdAt";
type SortOrderOption = SortOrder;

export default function SalesOrdersReport() {
  const { language, translate, translations } = useLanguage();

  const title = translate("Sales Orders Report", "تقرير طلبات البيع");

  useDocumentTitle(title);

  const { data: warehouses } = useWarehouses();
  const { getWarehouseNameById } = useWarehouseHelpers();

  const [searchParams, setSearchParams] = useSearchParams();

  const startDateParam = searchParams.get("startDate");
  const endDateParam = searchParams.get("endDate");

  const startDate = startDateParam ? new Date(startDateParam) : null;
  const endDate = endDateParam ? new Date(endDateParam) : null;
  const orderSource = (searchParams.get("orderSource") || "") as SourceOption;
  const salesChannel = (searchParams.get("salesChannel") || "") as SalesChannelOption;
  const warehouse = searchParams.get("warehouse") || "";
  const paymentStatus = (searchParams.get("paymentStatus") || "") as PaymentStatusOption;
  const sortBy = (searchParams.get("sortBy") || "createdAt") as SortByOption;
  const sortOrder = (searchParams.get("sortOrder") || "desc") as SortOrderOption;

  const updateFilter = (key: string, value: string) => {
    if (!value) searchParams.delete(key);
    else searchParams.set(key, value);
    setSearchParams(searchParams);
  };

  const setStartDate = (startDate: string) => updateFilter("startDate", startDate);
  const setEndDate = (endDate: string) => updateFilter("endDate", endDate);
  const setOrderSource = (orderSource: SourceOption) => updateFilter("orderSource", orderSource);
  const setSalesChannel = (salesChannel: SalesChannelOption) => updateFilter("salesChannel", salesChannel);
  const setWarehouse = (warehouse: string) => updateFilter("warehouse", warehouse);
  const setPaymentStatus = (paymentStatus: PaymentStatusOption) => updateFilter("paymentStatus", paymentStatus);
  const setSortBy = (sortBy: SortByOption) => updateFilter("sortBy", sortBy);
  const setSortOrder = (sortOrder: SortOrderOption) => updateFilter("sortOrder", sortOrder);

  const { privateRequest, loading, setLoading, error, setError, data, setData } = useDataHandler<ReportData>({
    initialData: [],
    initialLoading: true,
  });

  // Local, frontend-only search - filters the already-fetched report data in the browser, no
  // extra request per keystroke. Searches order id/code, customer identity, and every product
  // across every line item (not just the first), per order.
  const [search, setSearch] = useState("");
  const filteredData = useMemo(() => {
    return data.filter((order) =>
      matchesSearchTerm(search, [
        order._id,
        order.code,
        order.customer?.name,
        order.customer?.phone,
        order.customer?.email,
        ...order.items.flatMap((item) => [
          item.variant?.product?.title?.en,
          item.variant?.product?.title?.ar,
          item.variant?.variantCode,
          item.variant?.size,
        ]),
      ]),
    );
  }, [data, search]);

  const hasActiveFilters = Boolean(search || startDate || endDate || orderSource || salesChannel || warehouse || paymentStatus);
  const clearFilters = () => {
    setSearch("");
    setSearchParams(new URLSearchParams());
  };

  function handleLoadData() {
    const controller = new AbortController();
    const canceled = { current: false };

    const executeFetch = async () => {
      const response = await privateRequest({
        url: URL,
        params: { ...Object.fromEntries(searchParams) },
        signal: controller.signal,
        language,
      });
      setData(response.data);
    };

    handleRequest(language, setLoading, setError, executeFetch, canceled);

    // Return a function to cancel this request
    return () => {
      controller.abort();
      canceled.current = true;
    };
  }

  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    const cancelRequest = handleLoadData();
    return cancelRequest;
  }, [searchParams]);

  return (
    <AdminLayoutBox
      header={{
        backLink: `/${paths.admin}/${paths.reports}`,
        title: title,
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
              await privateRequest({
                method: "POST",
                url: URL,
                params: { ...Object.fromEntries(searchParams) },
                filename: FILENAME,
                download: true,
              });
              setDownloading(false);
            }}
          >
            {downloading ? translate("Preparing...", "جاري التحضير...") : translate("Download", "تحميل")}
          </Button>
        ),
      }}
    >
      {/* Filters */}
      <div className="flex flex-col gap-4">
        {/* Local search (order id/code, customer, product - filters the already-loaded data client-side) */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <TextInput
            className="flex-1"
            label={translate("Search", "بحث")}
            placeholder={translate("Order ID, customer, or product...", "الرقم المرجعي، العميل، أو المنتج...")}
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

        {/* Date Range */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <DateTimePicker
            label={translate("Start Date", "تاريخ البداية")}
            placeholder={translate("Select Start Date", "حدد تاريخ البداية")}
            value={startDate}
            onChange={(date) => setStartDate(date?.toISOString() || "")}
            clearable
          />
          <DateTimePicker
            label={translate("End Date", "تاريخ النهاية")}
            placeholder={translate("Select End Date", "حدد تاريخ النهاية")}
            value={endDate}
            onChange={(date) => setEndDate(date?.toISOString() || "")}
            clearable
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {/* Source */}
          <Select
            clearable
            label={translate("Source", "المصدر")}
            placeholder={translate("Select Source", "اختر المصدر")}
            value={orderSource}
            onChange={(value) => setOrderSource((value || "") as SourceOption)}
            data={orderSourcesArray.map((source) => ({
              value: source.value,
              label: translate(source.label.en, source.label.ar),
            }))}
          />

          {/* Sales Channel */}
          <Select
            clearable
            label={translate("Sales Channel", "قناة البيع")}
            placeholder={translate("Select Sales Channel", "اختر قناة البيع")}
            value={salesChannel}
            onChange={(value) => setSalesChannel((value || "") as SalesChannelOption)}
            data={allSalesChannelsArray.map((channel) => ({
              value: channel.value,
              label: translate(channel.label.en, channel.label.ar),
            }))}
          />

          {/* Warehouse */}
          <Select
            clearable
            label={translate("Warehouse", "الفرع")}
            placeholder={translate("Select Warehouse", "اختر الفرع")}
            value={warehouse}
            onChange={(value) => setWarehouse(value || "")}
            data={warehouses.map((warehouse) => ({
              value: warehouse._id,
              label: warehouse.name,
            }))}
          />

          {/* Payment Status */}
          <Select
            clearable
            label={translate("Payment Status", "حالة الدفع")}
            placeholder={translate("Select Payment Status", "اختر حالة الدفع")}
            value={paymentStatus}
            onChange={(value) => setPaymentStatus((value || "") as PaymentStatusOption)}
            data={paymentStatusesArray.map((status) => ({
              value: status.value,
              label: translate(status.label.en, status.label.ar),
            }))}
          />

          {/* Sort By */}
          <Select
            allowDeselect={false}
            label={translate("Sort By", "ترتيب حسب")}
            placeholder={translate("Select Sort By", "اختر الترتيب حسب")}
            value={sortBy}
            onChange={(value) => setSortBy((value || "") as SortByOption)}
            data={[
              { value: "createdAt", label: translate("Date & Time", "التاريخ والوقت") },
              { value: "totalAmount", label: translate("Total Amount", "المبلغ الإجمالي") },
              { value: "paidAmount", label: translate("Paid Amount", "المبلغ المدفوع") },
              { value: "remainingAmount", label: translate("Remaining Amount", "المبلغ المتبقي") },
            ]}
          />

          {/* Sort Order */}
          <Select
            allowDeselect={false}
            label={translate("Sort Order", "طريقة الترتيب")}
            placeholder={translate("Select Sort Order", "اختر طريقة الترتيب")}
            value={sortOrder}
            onChange={(value) => setSortOrder((value || "desc") as SortOrder)}
            data={sortOrdersArray.map((option) => ({
              value: option.value,
              label: translate(option.label.en, option.label.ar),
            }))}
          />
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <LoadingSection message={translate("Generating report", "جاري إنشاء التقرير")} />
      ) : error ? (
        <ErrorSection
          errorMessage={error}
          errorTitle={translate("Error Generating Report", "خطأ في إنشاء التقرير")}
          button={{ text: translate("Try again", "حاول مرة أخرى"), onClick: handleLoadData }}
        />
      ) : data.length === 0 ? (
        <EmptySection useDefaultImg message={translate("No Data Found", "لا توجد بيانات")} />
      ) : filteredData.length === 0 ? (
        <EmptySection useDefaultImg message={translate("No orders match your search", "لا توجد طلبات مطابقة لبحثك")} />
      ) : (
        <>
          {/* Table */}
          <div className="overflow-x-auto">
            <Table className="text-nowrap" verticalSpacing="xs" withColumnBorders>
              <Table.Thead className="bg-gray-100 text-gray-800">
                <Table.Tr>
                  <Table.Th>{translate("Order ID", "الرقم المرجعي")}</Table.Th>
                  <Table.Th>{translate("Source", "المصدر")}</Table.Th>
                  <Table.Th>{translate("Sales Channel", "قناة البيع")}</Table.Th>
                  <Table.Th>{translate("Warehouse", "الفرع")}</Table.Th>
                  <Table.Th>{translate("Customer", "العميل")}</Table.Th>
                  <Table.Th>{translate("Payment Status", "حالة الدفع")}</Table.Th>
                  <Table.Th>{translate("Total Amount", "المبلغ الإجمالي")}</Table.Th>
                  <Table.Th>{translate("Paid Amount", "المبلغ المدفوع")}</Table.Th>
                  <Table.Th>{translate("Remaining Amount", "المبلغ المتبقي")}</Table.Th>
                  <Table.Th>{translate("Date & Time", "التاريخ والوقت")}</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {filteredData.map((order) => (
                  <Table.Tr key={order._id} className="text-gray-600">
                    <Table.Td className="font-semibold text-gray-800">{order._id}</Table.Td>
                    <Table.Td>{getOrderSourceLabel(order.orderSource, language)}</Table.Td>
                    <Table.Td>{getSalesChannelLabel(order.salesChannel, language)}</Table.Td>
                    <Table.Td>{isCashierOrder(order.orderSource) ? getWarehouseNameById(order.warehouse) : ""}</Table.Td>
                    <Table.Td>{order.customer.name}</Table.Td>
                    <Table.Td>{getPaymentStatusLabel(order.paymentStatus, language)}</Table.Td>
                    <Table.Td className="font-semibold text-gray-800">
                      {order.totalAmount.toFixed(2)} {translations.currency}
                    </Table.Td>
                    <Table.Td>
                      {order.paidAmount.toFixed(2)} {translations.currency}
                    </Table.Td>
                    <Table.Td>
                      {order.remainingAmount.toFixed(2)} {translations.currency}
                    </Table.Td>
                    <Table.Td>{formatDateAndTime(order.createdAt, language)}</Table.Td>
                  </Table.Tr>
                ))}

                {/* Total Row */}
                <Table.Tr className="font-semibold text-gray-800" style={{ backgroundColor: "#f3f4f6 " }}>
                  <Table.Td />
                  <Table.Td />
                  <Table.Td />
                  <Table.Td />
                  <Table.Td />
                  <Table.Td />
                  <Table.Td>
                    {filteredData.reduce((acc, po) => acc + po.totalAmount, 0).toFixed(2)} {translations.currency}
                  </Table.Td>
                  <Table.Td>
                    {filteredData.reduce((acc, po) => acc + po.paidAmount, 0).toFixed(2)} {translations.currency}
                  </Table.Td>
                  <Table.Td>
                    {filteredData.reduce((acc, po) => acc + po.remainingAmount, 0).toFixed(2)} {translations.currency}
                  </Table.Td>
                  <Table.Td />
                </Table.Tr>
              </Table.Tbody>
            </Table>
          </div>
          <div>
            <p className="text-sm text-gray-600">
              {translate("Total Orders", "إجمالي الطلبات")}:{" "}
              <span className="font-bold text-gray-800">
                {filteredData.length} ({filteredData.reduce((acc, order) => acc + order.totalAmount, 0).toFixed(2)} {translations.currency})
              </span>
            </p>
            {/* Total Shipped Orders */}
            <p className="text-sm text-gray-600">
              {translate("Total Shipped Orders", "إجمالي الطلبات المشحونة")}:{" "}
              <span className="font-bold text-gray-800">
                {filteredData.filter((order) => order.shippingCost > 0).length} (
                {filteredData
                  .filter((order) => order.shippingCost > 0)
                  .reduce((acc, order) => acc + order.totalAmount, 0)
                  .toFixed(2)}{" "}
                {translations.currency})
              </span>
            </p>
            {/* Total Unshipped Orders */}
            <p className="text-sm text-gray-600">
              {translate("Total Unshipped Orders", "إجمالي الطلبات غير المشحونة")}:{" "}
              <span className="font-bold text-gray-800">
                {filteredData.filter((order) => order.shippingCost === 0).length} (
                {filteredData
                  .filter((order) => order.shippingCost === 0)
                  .reduce((acc, order) => acc + order.totalAmount, 0)
                  .toFixed(2)}{" "}
                {translations.currency})
              </span>
            </p>
          </div>
        </>
      )}
    </AdminLayoutBox>
  );
}
