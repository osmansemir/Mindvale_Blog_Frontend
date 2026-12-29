import { createContext, useState } from "react";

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
