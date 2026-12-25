import { useLanguage } from "@/context/LanguageContext";
import { formatDateAndTime } from "@/utils/helpers/date-formaters";
import paths from "@/utils/constants/paths";
import { Link } from "react-router-dom";
import { Button, Menu } from "@mantine/core";
import { outlineIcons } from "@/components/icons";
import { useOrder } from "../../../../../context";
import PrintInvoice from "./_components/print-invoice";
import PrintReceipt from "./_components/print-receipt";
import InfoItem from "@/components/ui/info-item";
import OrderStatus from "@/components/global/order-status";
import { isDeliveredOrder, isPendingOrder, isCanceledOrder } from "@/utils/constants/order-statuses";
import { getSalesChannelLabel } from "@/utils/constants/sales-channels";
import { useDisclosure } from "@mantine/hooks";
import DeliveryModal from "./_components/delivery-modal";
import SalesChannelModal from "./_components/sales-channel-modal";
import ShopifyCancelSyncStatus from "./_components/shopify-cancel-sync-status";

export default function HeaderSection() {
  const { translate, language, translations } = useLanguage();
  const { order, orderPaymentStatusElement } = useOrder();

  const isThereShippingCost = order.shippingCost > 0;

  const [deliveryModalOpened, { open: openDeliveryModal, close: closeDeliveryModal }] = useDisclosure();
  const [salesChannelModalOpened, { open: openSalesChannelModal, close: closeSalesChannelModal }] = useDisclosure();

  return (
    <header className="flex flex-wrap items-start justify-between gap-2">
      <div className="flex flex-col gap-2">
        <h1>{translate("Overview", "نظرة عامة")}</h1>
        <InfoItem label={translate("Order ID", "رقم الطلب")} value={order._id} />
        <InfoItem label={translate("Payment Status", "حالة الدفع")} value={orderPaymentStatusElement} />
        <div className="flex items-center gap-2">
          <InfoItem
            label={translate("Sales Channel", "قناة البيع")}
            value={getSalesChannelLabel(order.salesChannel, language)}
          />
          <span className="text-gray-800">-</span>
          <button className="text-sm font-medium text-blue-500 hover:underline" onClick={openSalesChannelModal}>
            {translate("Edit", "تعديل")}
          </button>
        </div>
        <InfoItem
          label={translate("Order Amount", "سعر الطلب")}
          value={`${order.totalAmount.toFixed(2)} ${translations.currency}`}
        />
        <InfoItem
          label={translate("Payment Method", "طريقة الدفع")}
          value={
            order.isCodOrder
              ? translate("Cash on Delivery (COD)", "الدفع عند الاستلام")
              : translate("Prepaid", "مدفوع مسبقًا")
          }
        />
        <InfoItem
          label={translate("Paid Amount", "المبلغ المدفوع")}
          value={`${order.paidAmount.toFixed(2)} ${translations.currency}`}
        />
        {order.remainingAmount > 0 && (
          <InfoItem
            label={translate("Remaining Amount", "المبلغ المتبقي")}
            value={`${order.remainingAmount.toFixed(2)} ${translations.currency}`}
          />
        )}
        {isThereShippingCost && (
          <>
            <div className="flex items-center gap-1.5">
              <InfoItem
                label={translate("Shipping Cost", "تكلفة الشحن")}
                value={`${order.shippingCost.toFixed(2)} ${translations.currency}`}
              />
              <span className="text-gray-800">-</span>
              <span className="text-sm font-medium text-gray-600">
                ({order.shippingCostPaid ? translate("Paid", "مدفوع") : translate("Not Paid", "غير مدفوع")})
              </span>
            </div>
            <InfoItem
              label={translate("Total Amount", "المبلغ الإجمالي")}
              value={`${order.totalAmountPlusShipping.toFixed(2)} ${translations.currency}`}
            />
          </>
        )}
        {/* Order Status is independent of shipping cost (a cashier/pickup order with no shipping
            can still be cancelled/returned) - previously nested under isThereShippingCost, which
            meant status (and the cancellation info below) never rendered for those orders. */}
        <div className="flex items-center gap-2">
          <InfoItem label={translate("Order Status", "حالة الطلب")} value={<OrderStatus order={order} />} />
          {isPendingOrder(order.orderStatus) && (
            <>
              <span className="text-gray-800">-</span>
              <button className="text-sm font-medium text-blue-500 hover:underline" onClick={openDeliveryModal}>
                {translate("Mark as Delivered?", "تأكيد التوصيل؟")}
              </button>
            </>
          )}
        </div>
        {order.deliveryDate && isDeliveredOrder(order.orderStatus) && (
          <InfoItem
            label={translate("Delivery Date", "تاريخ التوصيل")}
            value={formatDateAndTime(order.deliveryDate, language)}
          />
        )}
        {isCanceledOrder(order.orderStatus) && (
          <>
            {order.cancellationReason && (
              <InfoItem label={translate("Cancellation Reason", "سبب الإلغاء")} value={order.cancellationReason} />
            )}
            {order.cancelledAt && (
              <InfoItem
                label={translate("Cancelled At", "تم الإلغاء في")}
                value={formatDateAndTime(order.cancelledAt, language)}
              />
            )}
            <InfoItem
              label={translate("Cancelled By", "تم الإلغاء بواسطة")}
              value={order.cancelledBy?.name || translate("Shopify", "شوبيفاي")}
            />
            {order.shopifyCancelSyncStatus && order.shopifyCancelSyncStatus !== "not_applicable" && (
              <ShopifyCancelSyncStatus />
            )}
          </>
        )}
        <InfoItem
          label={translate("Order Created At", "تم انشاء الطلب في")}
          value={formatDateAndTime(order.createdAt, language)}
        />
        {order.createdBy && (
          <InfoItem
            label={translate("Order Created By", "تم انشاء الطلب بواسطة")}
            value={
              <Link to={`/${paths.admin}/${paths.users}/${order.createdBy._id}`} className="hover:underline">
                {order.createdBy.name}
              </Link>
            }
          />
        )}
      </div>

      {/* Printing */}
      <div className="flex flex-col gap-2">
        <Menu withArrow width={150} radius={7.5} shadow="md">
          <Menu.Target>
            <Button color="dark" variant="light" radius="md" leftSection={<outlineIcons.Print size={18} />}>
              {translate("Print", "طباعة")}
            </Button>
          </Menu.Target>

          <Menu.Dropdown dir={translations.dir}>
            <PrintInvoice />
            <PrintReceipt />
          </Menu.Dropdown>
        </Menu>
      </div>

      <DeliveryModal opened={deliveryModalOpened} close={closeDeliveryModal} />
      <SalesChannelModal opened={salesChannelModalOpened} close={closeSalesChannelModal} />
    </header>
  );
}
