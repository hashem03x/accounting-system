import { useLanguage } from "@/context/LanguageContext";
import useDataHandler from "@/hooks/useDataHandler";
import handleRequest from "@/utils/helpers/handle-request";
import { Badge, Button } from "@mantine/core";
import InfoItem from "@/components/ui/info-item";
import ErrorAlert from "@/components/ui/error-alert";
import { useOrder } from "../../../../context";

/**
 * Shown only when order.shopifyReturnSyncStatus is not "not_applicable" - i.e. only for an order
 * that originated from Shopify and has had at least one return pushed to Shopify as a refund.
 * Mirrors ShopifyCancelSyncStatus (header-section) - surfaces the sync outcome and lets an
 * authorized user retry a failed sync, since a Shopify sync failure must never be silently
 * marked successful.
 */
export default function ShopifyReturnSyncStatus() {
  const { translate, language } = useLanguage();
  const { order, setOrder } = useOrder();

  const { privateRequest, loading, setLoading, error, setError } = useDataHandler({ initialData: null });

  const statusColor =
    order.shopifyReturnSyncStatus === "synced" ? "teal" : order.shopifyReturnSyncStatus === "failed" ? "red" : "yellow";
  const statusLabel =
    order.shopifyReturnSyncStatus === "synced"
      ? translate("Synced", "تمت المزامنة")
      : order.shopifyReturnSyncStatus === "failed"
        ? translate("Failed", "فشلت")
        : translate("Pending", "قيد الانتظار");

  function retry() {
    handleRequest(language, setLoading, setError, async () => {
      const res = await privateRequest({
        method: "PATCH",
        url: `sale-orders/online/${order._id}/retry-shopify-return-sync`,
      });
      setOrder(res.data);
    });
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <InfoItem
          label={translate("Shopify Return Sync", "مزامنة الإرجاع مع شوبيفاي")}
          value={<Badge color={statusColor}>{statusLabel}</Badge>}
        />
        {order.shopifyReturnSyncStatus === "failed" && (
          <Button size="xs" variant="light" color="red" loading={loading} onClick={retry}>
            {translate("Retry", "إعادة المحاولة")}
          </Button>
        )}
      </div>
      {order.shopifyReturnSyncStatus === "failed" && order.shopifyReturnSyncError && (
        <p className="text-xs text-red-500">{order.shopifyReturnSyncError}</p>
      )}
      {error && <ErrorAlert error={error} />}
    </div>
  );
}
