import { useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { useExpenseCategories } from "@/context/ExpenseCategoriesContext";
import useDataHandler from "@/hooks/useDataHandler";
import handleRequest from "@/utils/helpers/handle-request";
import DeleteModal from "@/components/ui/delete-modal";
import { solidIcons } from "@/components/icons";
import { Alert, TextInput } from "@mantine/core";
import { ExpenseCategoryItem } from "@/types/expense";

export default function DeleteExpenseCategoryModal({
  opened,
  close,
  categoryToDelete,
  setCategoryToDelete,
}: {
  opened: boolean;
  close: () => void;
  categoryToDelete: ExpenseCategoryItem | null;
  setCategoryToDelete: React.Dispatch<React.SetStateAction<ExpenseCategoryItem | null>>;
}) {
  const { language, translate } = useLanguage();
  const { setData: setCategories } = useExpenseCategories();

  const [confirmation, setConfirmation] = useState("");

  const { privateRequest, loading, setLoading, error, setError } = useDataHandler({ initialData: null });

  function deleteCategory() {
    handleRequest(language, setLoading, setError, async () => {
      // The backend rejects this with a clear error if the category is still referenced by any
      // Expense - that error surfaces through `error` below exactly like any other failure, so no
      // special handling is needed here beyond letting the request fail normally.
      await privateRequest({ method: "DELETE", url: `expense-categories/${categoryToDelete?._id}`, language });
      setCategories((prev) => prev.filter((cat) => cat._id !== categoryToDelete?._id));
      handleClose();
    });
  }

  function handleClose() {
    close();
    setTimeout(() => {
      setCategoryToDelete(null);
      setConfirmation("");
      setError("");
    }, 250);
  }

  return (
    <DeleteModal
      opened={opened}
      onClose={handleClose}
      title={translate(`Delete Category "${categoryToDelete?.name}"`, `حذف فئة "${categoryToDelete?.name}"`)}
      subTitle={translate(
        "Are you sure you want to delete this expense category? If it's referenced by any existing expense, deletion will be blocked - deactivate it instead in that case.",
        "هل أنت متأكد أنك تريد حذف هذه الفئة؟ إذا كانت مستخدمة في أي نفقة سيتم رفض الحذف - قم بإلغاء تفعيلها بدلاً من ذلك في هذه الحالة.",
      )}
      disabled={confirmation !== categoryToDelete?.name}
      action={deleteCategory}
      loading={loading}
      error={error}
    >
      <TextInput
        required
        value={confirmation}
        onChange={(e) => setConfirmation(e.currentTarget.value)}
        label={translate("Please type the category name to confirm", "الرجاء كتابة اسم الفئة للتأكيد")}
        placeholder={translate("Category name", "اسم الفئة")}
      />
      <Alert color="orange" icon={<solidIcons.ExclamationCircle />}>
        {translate("Be careful! This action is irreversible!", "كن حذرًا! لا يمكن التراجع عن هذا الإجراء!")}
      </Alert>
    </DeleteModal>
  );
}
