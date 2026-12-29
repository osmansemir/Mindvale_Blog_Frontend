import { createContext, useContext, useEffect, useState } from "react";

// eslint-disable-next-line
export const BreadcrumbContext = createContext({
  pageLabel: null,
  setPageLabel: () => {},
});

/** Lets a page name its own last breadcrumb, such as an article's title */
export function BreadcrumbProvider({ children }) {
  const [pageLabel, setPageLabel] = useState(null);
  return (
    <BreadcrumbContext.Provider value={{ pageLabel, setPageLabel }}>
      {children}
    </BreadcrumbContext.Provider>
  );
}

/** The label a page set for its last breadcrumb, if any */
export function useBreadcrumbLabel() {
  return useContext(BreadcrumbContext).pageLabel;
}

/** Sets the last breadcrumb's label while the calling page is shown */
// eslint-disable-next-line
export function usePageLabel(label) {
  const { setPageLabel } = useContext(BreadcrumbContext);
  useEffect(() => {
    if (!label) return;
    setPageLabel(label);
    return () => setPageLabel(null);
  }, [label, setPageLabel]);
}
