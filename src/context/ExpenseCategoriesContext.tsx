import { createContext, ReactNode, useContext, useEffect } from "react";
import { useLanguage } from "@/context/LanguageContext";
import useDataHandler from "@/hooks/useDataHandler";
import handleRequest from "@/utils/helpers/handle-request";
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

  const { privateRequest, loading, setLoading, error, setError, data, setData } = useDataHandler<ExpenseCategoryItem[]>({
    initialData: [],
    initialLoading: true,
  });

  // Unlike WarehousesContext (which can use the plain, unauthenticated apiRequest because
  // GET /warehouses is deliberately public - mounted before authController.protect in that route
  // file), every /expense-categories route requires authentication
  // (router.use(authController.protect) is the first line in expenseCategoryRoute.js). This must
  // go through privateRequest, which attaches the Authorization header - using the plain
  // apiRequest here was a real bug (every request 401'd with "must login" regardless of being
  // logged in, since no token was ever attached).
  function getExpenseCategories() {
    handleRequest(language, setLoading, setError, async () => {
      const response = await privateRequest({ url: "expense-categories", language });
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
