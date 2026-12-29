import { useContext, useEffect } from "react";
import { BreadcrumbContext } from "../context/BreadcrumbContext";

/** The label a page set for its last breadcrumb, if any */
export function useBreadcrumbLabel() {
  return useContext(BreadcrumbContext).pageLabel;
}

/** Sets the last breadcrumb's label while the calling page is shown */
export function usePageLabel(label) {
  const { setPageLabel } = useContext(BreadcrumbContext);
  useEffect(() => {
    if (!label) return;
    setPageLabel(label);
    return () => setPageLabel(null);
  }, [label, setPageLabel]);
}
