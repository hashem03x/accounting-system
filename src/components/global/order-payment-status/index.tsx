import { SalesOrder } from "@/types/orders";
import { useLanguage } from "@/context/LanguageContext";
import { getPaymentStatusLabel, isPaid, isUnpaid, isRefunded, isPartiallyRefunded } from "@/utils/constants/payment-statuses";
import { solidIcons, outlineIcons } from "@/components/icons";

export default function OrderPaymentStatus({ order }: { order: SalesOrder }) {
  const { language } = useLanguage();

  const paymentStatus = order.paymentStatus;

  return (
    <div className="flex items-center gap-1.5">
      {isPaid(paymentStatus) ? (
        <solidIcons.CheckCircle className="text-green-500" />
      ) : isUnpaid(paymentStatus) ? (
        <solidIcons.XmarkCircle className="text-red-500" />
      ) : isRefunded(paymentStatus) ? (
        <outlineIcons.ArrowDownCircle className="text-red-500" />
      ) : isPartiallyRefunded(paymentStatus) ? (
        <outlineIcons.ArrowDownCircle className="text-orange-500" />
      ) : (
        <solidIcons.Circle className="text-orange-500" />
      )}
      <span className="font-bold text-gray-800">{getPaymentStatusLabel(paymentStatus, language)}</span>
    </div>
  );
}
