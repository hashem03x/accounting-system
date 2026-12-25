import { useLanguage } from "@/context/LanguageContext";
import useDataHandler from "@/hooks/useDataHandler";
import handleRequest from "@/utils/helpers/handle-request";
import DeleteModal from "@/components/ui/delete-modal";
import { PaymentMethodEntity } from "@/types/payment";

export default function DeletePaymentMethodModal({
  opened,
  close,
  methodToDelete,
  onDeleted,
}: {
  opened: boolean;
  close: () => void;
  methodToDelete: PaymentMethodEntity | null;
  onDeleted: (id: string) => void;
}) {
  const { language, translate } = useLanguage();

  const { privateRequest, loading, setLoading, error, setError } = useDataHandler({ initialData: null });

  function deleteMethod() {
    handleRequest(language, setLoading, setError, async () => {
      await privateRequest({ method: "DELETE", url: `payment-methods/${methodToDelete?._id}`, language });
      if (methodToDelete) onDeleted(methodToDelete._id);
      close();
    });
  }

  return (
    <DeleteModal
      opened={opened}
      onClose={close}
      title={translate(`Delete Payment Method "${methodToDelete?.name}"`, `حذف طريقة الدفع "${methodToDelete?.name}"`)}
      subTitle={translate(
        "Are you sure you want to delete this payment method? This cannot be undone. If it's referenced by any existing payment, deletion will be blocked - deactivate it instead.",
        "هل أنت متأكد من حذف طريقة الدفع هذه؟ لا يمكن التراجع عن هذا الإجراء. إذا كانت مستخدمة في أي عملية دفع سيتم رفض الحذف - قم بإلغاء التفعيل بدلاً من ذلك."
      )}
      disabled={false}
      action={deleteMethod}
      loading={loading}
      error={error}
    />
  );
}
