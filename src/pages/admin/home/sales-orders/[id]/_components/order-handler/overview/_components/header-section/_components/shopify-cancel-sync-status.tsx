import { useLanguage } from "@/context/LanguageContext";
import useDataHandler from "@/hooks/useDataHandler";
import handleRequest from "@/utils/helpers/handle-request";
import { Badge, Button } from "@mantine/core";
import InfoItem from "@/components/ui/info-item";
import ErrorAlert from "@/components/ui/error-alert";
import { useOrder } from "../../../../../../context";

/**
 * Shown only when order.shopifyCancelSyncStatus is not "not_applicable" - i.e. only for an order
 * that originated from Shopify and was cancelled through the manual cancel endpoint, which
 * attempts to push that cancellation to Shopify. Surfaces the sync outcome and lets an
 * authorized user retry a failed/incomplete sync - per the requirement that a Shopify sync
 * failure must never be silently marked successful, and must be retryable.
 */
export default function ShopifyCancelSyncStatus() {
  const { translate, language } = useLanguage();
  const { order, setOrder } = useOrder();

  const { privateRequest, loading, setLoading, error, setError } = useDataHandler({ initialData: null });

  const statusColor =
    order.shopifyCancelSyncStatus === "synced" ? "teal" : order.shopifyCancelSyncStatus === "failed" ? "red" : "yellow";
  const statusLabel =
    order.shopifyCancelSyncStatus === "synced"
      ? translate("Synced", "تمت المزامنة")
      : order.shopifyCancelSyncStatus === "failed"
        ? translate("Failed", "فشلت")
        : translate("Pending", "قيد الانتظار");

  function retry() {
    handleRequest(language, setLoading, setError, async () => {
      const res = await privateRequest({
        method: "PATCH",
        url: `sale-orders/online/${order._id}/retry-shopify-cancel-sync`,
      });
      setOrder(res.data);
    });
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <InfoItem
          label={translate("Shopify Cancellation Sync", "مزامنة الإلغاء مع شوبيفاي")}
          value={<Badge color={statusColor}>{statusLabel}</Badge>}
        />
        {order.shopifyCancelSyncStatus === "failed" && (
          <Button size="xs" variant="light" color="red" loading={loading} onClick={retry}>
            {translate("Retry", "إعادة المحاولة")}
          </Button>
        )}
      </div>
      {order.shopifyCancelSyncStatus === "failed" && order.shopifyCancelSyncError && (
        <p className="text-xs text-red-500">{order.shopifyCancelSyncError}</p>
      )}
      {error && <ErrorAlert error={error} />}
    </div>
  );
}
