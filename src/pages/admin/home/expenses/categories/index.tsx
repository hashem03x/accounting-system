import { useMemo, useState } from "react";
import { useDisclosure } from "@mantine/hooks";
import { useLanguage } from "@/context/LanguageContext";
import { useExpenseCategories } from "@/context/ExpenseCategoriesContext";
import useDocumentTitle from "@/hooks/useDocumentTitle";
import useHasPermission from "@/hooks/useHasPermission";
import useDataHandler from "@/hooks/useDataHandler";
import handleRequest from "@/utils/helpers/handle-request";
import { matchesSearchTerm } from "@/utils/helpers/local-search";
import resources from "@/utils/constants/resources";
import actions from "@/utils/constants/actions";
import paths from "@/utils/constants/paths";
import { ExpenseCategoryItem } from "@/types/expense";
import { Badge, Button, Switch, Table, TextInput } from "@mantine/core";
import { solidIcons } from "@/components/icons";
import AdminLayoutBox from "@/components/ui/admin-layout-box";
import LoadingSection from "@/components/ui/sections/loading";
import ErrorSection from "@/components/ui/sections/error";
import EmptySection from "@/components/ui/sections/empty";
import UnauthorizedSection from "@/components/ui/sections/unauthorized";
import ExpenseCategoryModal from "./_components/expense-category-modal";
import DeleteExpenseCategoryModal from "./_components/delete-expense-category-modal";

export default function ExpenseCategories() {
  const { translate, language } = useLanguage();
  useDocumentTitle(translate("Expense Categories", "فئات النفقات"));

  const { data: categories, setData: setCategories, loading, error, reFetch } = useExpenseCategories();

  const canIRead = useHasPermission(resources.expenseCategories, actions.read);
  const canICreate = useHasPermission(resources.expenseCategories, actions.create);
  const canIUpdate = useHasPermission(resources.expenseCategories, actions.update);
  const canIDelete = useHasPermission(resources.expenseCategories, actions.delete);

  const [search, setSearch] = useState("");
  const filteredCategories = useMemo(
    () => categories.filter((cat) => matchesSearchTerm(search, [cat.name])),
    [categories, search],
  );

  const [modalOpened, { open: openModal, close: closeModal }] = useDisclosure(false);
  const [deleteModalOpened, { open: openDeleteModal, close: closeDeleteModal }] = useDisclosure(false);
  const [categoryToUpdate, setCategoryToUpdate] = useState<ExpenseCategoryItem | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<ExpenseCategoryItem | null>(null);

  const { privateRequest, setError: setToggleError } = useDataHandler({ initialData: null });
  const [togglingId, setTogglingId] = useState<string | null>(null);

  function toggleActive(category: ExpenseCategoryItem) {
    setTogglingId(category._id);
    handleRequest(language, () => {}, setToggleError, async () => {
      const res = await privateRequest({
        method: "PATCH",
        url: `expense-categories/${category._id}/active`,
        data: { isActive: !category.isActive },
        language,
      });
      setCategories((prev) => prev.map((c) => (c._id === category._id ? res.data : c)));
      setTogglingId(null);
    });
  }

  function handleOpenUpdateModal(category: ExpenseCategoryItem) {
    setCategoryToUpdate(category);
    openModal();
  }

  function handleOpenDeleteModal(category: ExpenseCategoryItem) {
    setCategoryToDelete(category);
    openDeleteModal();
  }

  return (
    <AdminLayoutBox
      header={{
        backLink: `/${paths.admin}/${paths.home}/${paths.expenses}`,
        title: translate("Expense Categories", "فئات النفقات"),
        border: true,
        sideElements: canICreate && (
          <Button onClick={openModal} variant="light" color="teal" leftSection={<solidIcons.Plus />}>
            {translate("Add Category", "إضافة فئة")}
          </Button>
        ),
      }}
    >
      {!canIRead ? (
        <UnauthorizedSection message={translate("You don't have permission to view expense categories", "ليس لديك إذن لعرض فئات النفقات")} />
      ) : loading ? (
        <LoadingSection message={translate("Loading categories...", "جاري تحميل الفئات...")} />
      ) : error ? (
        <ErrorSection
          errorTitle={translate("Error Loading Categories", "خطأ في تحميل الفئات")}
          errorMessage={error}
          button={{ text: translate("Retry", "إعادة المحاولة"), onClick: reFetch }}
        />
      ) : (
        <div className="flex flex-col gap-4">
          <TextInput
            placeholder={translate("Search categories...", "ابحث عن فئة...")}
            leftSection={<solidIcons.Search />}
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
            className="max-w-sm"
          />

          {categories.length === 0 ? (
            <EmptySection useDefaultImg message={translate("No Expense Categories Found", "لا توجد فئات نفقات")} />
          ) : filteredCategories.length === 0 ? (
            <EmptySection useDefaultImg message={translate("No categories match your search", "لا توجد فئات مطابقة لبحثك")} />
          ) : (
            <div className="overflow-x-auto">
              <Table className="text-nowrap" verticalSpacing="xs" withColumnBorders>
                <Table.Thead className="bg-gray-100 text-gray-800">
                  <Table.Tr>
                    <Table.Th>{translate("Name", "الاسم")}</Table.Th>
                    <Table.Th>{translate("Status", "الحالة")}</Table.Th>
                    <Table.Th>{translate("Actions", "إجراءات")}</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {filteredCategories.map((category) => (
                    <Table.Tr key={category._id} className="text-gray-600">
                      <Table.Td className="font-semibold text-gray-800">{category.name}</Table.Td>
                      <Table.Td>
                        {canIUpdate ? (
                          <Switch
                            checked={category.isActive}
                            disabled={togglingId === category._id}
                            onChange={() => toggleActive(category)}
                            label={category.isActive ? translate("Active", "مفعّلة") : translate("Inactive", "معطّلة")}
                          />
                        ) : (
                          <Badge color={category.isActive ? "teal" : "gray"}>
                            {category.isActive ? translate("Active", "مفعّلة") : translate("Inactive", "معطّلة")}
                          </Badge>
                        )}
                      </Table.Td>
                      <Table.Td>
                        <div className="flex gap-2">
                          {canIUpdate && (
                            <Button size="xs" variant="light" onClick={() => handleOpenUpdateModal(category)}>
                              {translate("Edit", "تعديل")}
                            </Button>
                          )}
                          {canIDelete && (
                            <Button size="xs" variant="light" color="red" onClick={() => handleOpenDeleteModal(category)}>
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
        </div>
      )}

      <ExpenseCategoryModal opened={modalOpened} close={closeModal} categoryToUpdate={categoryToUpdate} setCategoryToUpdate={setCategoryToUpdate} />
      <DeleteExpenseCategoryModal
        opened={deleteModalOpened}
        close={closeDeleteModal}
        categoryToDelete={categoryToDelete}
        setCategoryToDelete={setCategoryToDelete}
      />
    </AdminLayoutBox>
  );
}
