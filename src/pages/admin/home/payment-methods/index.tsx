import { useEffect, useState } from "react";
import { useDisclosure } from "@mantine/hooks";
import { useLanguage } from "@/context/LanguageContext";
import useDataHandler from "@/hooks/useDataHandler";
import useHasPermission from "@/hooks/useHasPermission";
import handleRequest from "@/utils/helpers/handle-request";
import { matchesSearchTerm } from "@/utils/helpers/local-search";
import resources from "@/utils/constants/resources";
import actions from "@/utils/constants/actions";
import { PaymentMethodEntity } from "@/types/payment";
import { Badge, Button, Switch, Table, TextInput } from "@mantine/core";
import { solidIcons } from "@/components/icons";
import AdminLayoutBox from "@/components/ui/admin-layout-box";
import LoadingSection from "@/components/ui/sections/loading";
import ErrorSection from "@/components/ui/sections/error";
import EmptySection from "@/components/ui/sections/empty";
import PaymentMethodModal from "./_components/payment-method-modal";
import DeletePaymentMethodModal from "./_components/delete-payment-method-modal";

export default function PaymentMethods() {
  const { language, translate } = useLanguage();

  const canICreate = useHasPermission(resources.paymentMethods, actions.create);
  const canIUpdate = useHasPermission(resources.paymentMethods, actions.update);
  const canIDelete = useHasPermission(resources.paymentMethods, actions.delete);

  const { privateRequest, loading, setLoading, error, setError, data, setData } = useDataHandler<PaymentMethodEntity[]>({
    initialData: [],
    initialLoading: true,
  });

  const [search, setSearch] = useState("");

  function fetchMethods() {
    handleRequest(language, setLoading, setError, async () => {
      const res = await privateRequest({ url: "payment-methods", language });
      setData(res.data);
    });
  }

  useEffect(() => {
    fetchMethods();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = data.filter((m) => matchesSearchTerm(search, [m.name, m.value]));

  const [modalOpened, { open: openModal, close: closeModal }] = useDisclosure(false);
  const [deleteModalOpened, { open: openDeleteModal, close: closeDeleteModal }] = useDisclosure(false);
  const [methodToUpdate, setMethodToUpdate] = useState<PaymentMethodEntity | null>(null);
  const [methodToDelete, setMethodToDelete] = useState<PaymentMethodEntity | null>(null);

  async function toggleActive(method: PaymentMethodEntity) {
    if (method.isSystem && method.isActive) {
      setError(translate("System payment methods cannot be deactivated.", "لا يمكن إلغاء تفعيل طرق الدفع الأساسية."));
      return;
    }
    await handleRequest(language, setLoading, setError, async () => {
      const res = await privateRequest({ method: "PUT", url: `payment-methods/${method._id}`, data: { isActive: !method.isActive }, language });
      setData((prev) => prev.map((m) => (m._id === method._id ? res.data : m)));
    });
  }

  return (
    <AdminLayoutBox
      header={{
        backLink: true,
        title: translate("Payment Methods", "طرق الدفع"),
        border: true,
        sideElements: canICreate && (
          <Button
            onClick={() => {
              setMethodToUpdate(null);
              openModal();
            }}
            variant="light"
            color="teal"
            leftSection={<solidIcons.Plus />}
          >
            {translate("Add Payment Method", "إضافة طريقة دفع")}
          </Button>
        ),
      }}
    >
      <TextInput
        className="mb-4"
        label={translate("Search", "بحث")}
        placeholder={translate("Search by name or value...", "ابحث بالاسم أو القيمة...")}
        leftSection={<solidIcons.Search />}
        value={search}
        onChange={(e) => setSearch(e.currentTarget.value)}
      />

      {loading ? (
        <LoadingSection message={translate("Loading Payment Methods...", "جاري تحميل طرق الدفع...")} />
      ) : error ? (
        <ErrorSection errorTitle={translate("Error", "خطأ")} errorMessage={error} button={{ text: translate("Retry", "إعادة المحاولة"), onClick: fetchMethods }} />
      ) : filtered.length === 0 ? (
        <EmptySection useDefaultImg message={translate("No Payment Methods Found", "لا توجد طرق دفع")} />
      ) : (
        <div className="overflow-x-auto">
          <Table className="text-nowrap" verticalSpacing="sm" withColumnBorders>
            <Table.Thead className="bg-gray-100 text-gray-800">
              <Table.Tr>
                <Table.Th>{translate("Name", "الاسم")}</Table.Th>
                <Table.Th>{translate("Value", "القيمة")}</Table.Th>
                <Table.Th>{translate("Type", "النوع")}</Table.Th>
                <Table.Th>{translate("Active", "مفعل")}</Table.Th>
                <Table.Th>{translate("Actions", "الإجراءات")}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {filtered.map((method) => (
                <Table.Tr key={method._id}>
                  <Table.Td className="font-semibold text-gray-800">{method.name}</Table.Td>
                  <Table.Td className="text-gray-500">{method.value}</Table.Td>
                  <Table.Td>
                    {method.isSystem ? (
                      <Badge color="blue" variant="light">
                        {translate("System", "أساسي")}
                      </Badge>
                    ) : (
                      <Badge color="gray" variant="light">
                        {translate("Custom", "مخصص")}
                      </Badge>
                    )}
                  </Table.Td>
                  <Table.Td>
                    <Switch
                      checked={method.isActive}
                      disabled={!canIUpdate || (method.isSystem && method.isActive)}
                      onChange={() => toggleActive(method)}
                    />
                  </Table.Td>
                  <Table.Td>
                    <div className="flex gap-2">
                      {canIUpdate && (
                        <Button
                          size="xs"
                          variant="light"
                          onClick={() => {
                            setMethodToUpdate(method);
                            openModal();
                          }}
                        >
                          {translate("Edit", "تعديل")}
                        </Button>
                      )}
                      {canIDelete && !method.isSystem && (
                        <Button
                          size="xs"
                          variant="light"
                          color="red"
                          onClick={() => {
                            setMethodToDelete(method);
                            openDeleteModal();
                          }}
                        >
                          {translate("Delete", "حذف")}
                        </Button>
                      )}
                    </div>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </div>
      )}

      <PaymentMethodModal
        opened={modalOpened}
        close={closeModal}
        methodToUpdate={methodToUpdate}
        onSaved={(saved) => {
          setData((prev) => {
            const exists = prev.some((m) => m._id === saved._id);
            return exists ? prev.map((m) => (m._id === saved._id ? saved : m)) : [...prev, saved];
          });
        }}
      />
      <DeletePaymentMethodModal
        opened={deleteModalOpened}
        close={closeDeleteModal}
        methodToDelete={methodToDelete}
        onDeleted={(id) => setData((prev) => prev.filter((m) => m._id !== id))}
      />
    </AdminLayoutBox>
  );
}
