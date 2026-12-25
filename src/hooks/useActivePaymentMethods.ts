import { useEffect, useState } from "react";
import usePrivateRequest from "@/hooks/usePrivateRequest";
import { PaymentMethodEntity } from "@/types/payment";

/**
 * Lightweight hook for any dropdown that needs the current, admin-manageable list of ACTIVE
 * payment methods (see the Payment Methods management page / backend PaymentMethod model) -
 * replaces hardcoded arrays like `paymentMethodsArray` from utils/constants/payment-methods.ts
 * for new-transaction forms, since a method's existence/activity can now change at runtime
 * without a code change. Not a global Context (unlike useWarehouses) - deliberately simple,
 * since this is read-only reference data fetched fresh per form rather than shared app-wide state.
 */
export default function useActivePaymentMethods() {
  const privateRequest = usePrivateRequest();
  const [data, setData] = useState<PaymentMethodEntity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await privateRequest({ url: "payment-methods", params: { isActive: "true" } });
        if (!cancelled) setData(response.data);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { data, loading };
}
