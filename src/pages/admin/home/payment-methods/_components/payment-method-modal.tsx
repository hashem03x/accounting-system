import { useEffect, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import useDataHandler from "@/hooks/useDataHandler";
import handleRequest from "@/utils/helpers/handle-request";
import { Button, TextInput } from "@mantine/core";
import Modal from "@/components/ui/modal";
import ErrorAlert from "@/components/ui/error-alert";
import { PaymentMethodEntity } from "@/types/payment";

export default function PaymentMethodModal({
  opened,
  close,
  methodToUpdate,
  onSaved,
}: {
  opened: boolean;
  close: () => void;
  methodToUpdate: PaymentMethodEntity | null;
  onSaved: (method: PaymentMethodEntity) => void;
}) {
  const { language, translate } = useLanguage();

  const [name, setName] = useState("");
  const [value, setValue] = useState("");

  const { privateRequest, loading, setLoading, error, setError } = useDataHandler({ initialData: null });

  useEffect(() => {
    if (methodToUpdate) {
      setName(methodToUpdate.name);
      setValue(methodToUpdate.value);
    } else {
      setName("");
      setValue("");
    }
    setError("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [methodToUpdate, opened]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    handleRequest(language, setLoading, setError, async () => {
      if (!name.trim()) throw new Error(translate("Name is required.", "الاسم مطلوب."));
      if (!value.trim()) throw new Error(translate("Value is required.", "القيمة مطلوبة."));

      const res = await privateRequest({
        method: methodToUpdate ? "PUT" : "POST",
        url: methodToUpdate ? `payment-methods/${methodToUpdate._id}` : "payment-methods",
        // The value is immutable once created (whether system or custom) - avoids ever silently
        // orphaning a historical Payment whose stored string no longer matches any catalog entry.
        data: methodToUpdate ? { name } : { name, value },
        language,
      });

      onSaved(res.data);
      close();
    });
  }

  return (
    <Modal opened={opened} onClose={close} title={methodToUpdate ? translate("Edit Payment Method", "تعديل طريقة الدفع") : translate("Add Payment Method", "إضافة طريقة دفع")}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && <ErrorAlert error={error} />}

        <TextInput
          label={translate("Name", "الاسم")}
          placeholder={translate("e.g. Vodafone Cash", "مثال: فودافون كاش")}
          value={name}
          onChange={(e) => setName(e.currentTarget.value)}
          withAsterisk
        />

        <TextInput
          label={translate("Value (internal key, cannot be changed later)", "القيمة (مفتاح داخلي، لا يمكن تغييره لاحقاً)")}
          placeholder={translate("e.g. vodafone-cash", "مثال: vodafone-cash")}
          value={value}
          onChange={(e) => setValue(e.currentTarget.value)}
          disabled={Boolean(methodToUpdate)}
          withAsterisk
        />

        <Button type="submit" loading={loading} fullWidth>
          {translate("Save", "حفظ")}
        </Button>
      </form>
    </Modal>
  );
}
