import { createContext, ReactNode, useContext, useEffect } from "react";
import { useLanguage } from "@/context/LanguageContext";
import useDataHandler from "@/hooks/useDataHandler";
import handleRequest from "@/utils/helpers/handle-request";
import apiRequest from "@/utils/helpers/api-request";
import { ExpenseCategoryItem } from "@/types/expense";
import { ContextProps } from "@/types/global";

// Fetches the FULL list (active + inactive) once, shared between the management page (needs
// both) and the expense-creation dropdown (filters to isActive itself) - mirrors
// WarehousesContext.tsx's pattern exactly.
export const ExpenseCategoriesContext = createContext<ContextProps<ExpenseCategoryItem[]>>({
  data: [],
  setData: () => {},
  loading: true,
  error: "",
  reFetch: () => {},
});

export default function ExpenseCategoriesProvider({ children }: { children: ReactNode }) {
  const { language } = useLanguage();

  const { loading, setLoading, error, setError, data, setData } = useDataHandler<ExpenseCategoryItem[]>({
    initialData: [],
    initialLoading: true,
  });

  function getExpenseCategories() {
    handleRequest(language, setLoading, setError, async () => {
      const response = await apiRequest({ url: "expense-categories", language });
      setData(response.data);
    });
  }

  useEffect(() => {
    getExpenseCategories();
  }, []);

  return (
    <ExpenseCategoriesContext.Provider value={{ data, setData, loading, error, reFetch: getExpenseCategories }}>
      {children}
    </ExpenseCategoriesContext.Provider>
  );
}

export const useExpenseCategories = () => useContext(ExpenseCategoriesContext);
