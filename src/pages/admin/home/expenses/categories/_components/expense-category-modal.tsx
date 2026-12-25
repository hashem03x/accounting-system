import { useEffect, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { useExpenseCategories } from "@/context/ExpenseCategoriesContext";
import useDataHandler from "@/hooks/useDataHandler";
import handleRequest from "@/utils/helpers/handle-request";
import { ExpenseCategoryItem } from "@/types/expense";
import { Button, TextInput } from "@mantine/core";
import Modal from "@/components/ui/modal";
import ErrorAlert from "@/components/ui/error-alert";

export default function ExpenseCategoryModal({
  opened,
  close,
  categoryToUpdate,
  setCategoryToUpdate,
}: {
  opened: boolean;
  close: () => void;
  categoryToUpdate: ExpenseCategoryItem | null;
  setCategoryToUpdate: React.Dispatch<React.SetStateAction<ExpenseCategoryItem | null>>;
}) {
  const { language, translate, translations } = useLanguage();
  const { setData: setCategories } = useExpenseCategories();

  const [name, setName] = useState("");

  const { privateRequest, loading, setLoading, error, setError } = useDataHandler({ initialData: null });

  useEffect(() => {
    if (categoryToUpdate) setName(categoryToUpdate.name);
    else setName("");
  }, [categoryToUpdate]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    handleRequest(language, setLoading, setError, async () => {
      const res = await privateRequest({
        method: categoryToUpdate ? "PUT" : "POST",
        url: categoryToUpdate ? `expense-categories/${categoryToUpdate._id}` : "expense-categories",
        data: { name },
        language,
      });

      setCategories((prev) =>
        categoryToUpdate ? prev.map((cat) => (cat._id === categoryToUpdate._id ? res.data : cat)) : [res.data, ...prev],
      );

      handleClose();
    });
  }

  function handleClose() {
    close();
    setTimeout(() => {
      setCategoryToUpdate(null);
      setName("");
      setError("");
    }, 250);
  }

  const title = translate(`${categoryToUpdate ? "Update" : "Add"} Expense Category`, `${categoryToUpdate ? "تحديث" : "إضافة"} فئة نفقات`);
  const dataChanged = categoryToUpdate ? name.trim() !== categoryToUpdate.name : false;

  return (
    <Modal opened={opened} onClose={handleClose} title={title}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <TextInput
          label={translate("Name", "الاسم")}
          placeholder={translate("e.g. Office Supplies", "مثال: لوازم مكتبية")}
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />

        <div className="flex gap-2">
          <Button onClick={handleClose} variant="light" color="dark" fullWidth>
            {translations.cancel}
          </Button>
          <Button type="submit" loading={loading} disabled={!name.trim() || (categoryToUpdate ? !dataChanged : false)} fullWidth>
            {title}
          </Button>
        </div>

        {error && <ErrorAlert error={error} />}
      </form>
    </Modal>
  );
}
