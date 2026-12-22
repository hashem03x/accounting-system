import { useState } from "react";
import ErrorAlert from "@/components/ui/error-alert";
import Modal from "@/components/ui/modal";
import { useLanguage } from "@/context/LanguageContext";
import useDataHandler from "@/hooks/useDataHandler";
import handleRequest from "@/utils/helpers/handle-request";
import { SalesChannel } from "@/types/orders";
import { salesChannelsArray } from "@/utils/constants/sales-channels";
import { Button, Select } from "@mantine/core";
import { useOrder } from "../../../../../../context";

export default function SalesChannelModal({ opened, close }: { opened: boolean; close: () => void }) {
  const { translations, language, translate } = useLanguage();

  const { order, setOrder } = useOrder();

  const [salesChannel, setSalesChannel] = useState<SalesChannel | "">(order.salesChannel || "");

  const { privateRequest, loading, setLoading, error, setError } = useDataHandler({ initialData: null });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    handleRequest(language, setLoading, setError, async () => {
      if (!salesChannel) {
        setError(translate("Please select a sales channel.", "يرجى اختيار قناة البيع."));
        return;
      }

      const res = await privateRequest({
        method: "PATCH",
        url: `sale-orders/${order._id}/sales-channel`,
        data: { salesChannel },
      });
      setOrder(res.data);
      close();
    });
  }

  return (
    <Modal opened={opened} onClose={close} title={translate("Edit Sales Channel", "تعديل قناة البيع")}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <Select
          label={translate("Sales Channel", "قناة البيع")}
          placeholder={translate("Select Sales Channel", "اختر قناة البيع")}
          value={salesChannel || null}
          onChange={(value) => setSalesChannel((value as SalesChannel) || "")}
          data={salesChannelsArray.map((channel) => ({
            value: channel.value,
            label: translate(channel.label.en, channel.label.ar),
          }))}
          allowDeselect={false}
          withAsterisk
        />

        <div className="flex gap-2">
          <Button variant="light" color="dark" onClick={close} fullWidth>
            {translations.cancel}
          </Button>
          <Button type="submit" loading={loading} fullWidth>
            {translations.confirm}
          </Button>
        </div>

        {error && <ErrorAlert error={error} />}
      </form>
    </Modal>
  );
}
