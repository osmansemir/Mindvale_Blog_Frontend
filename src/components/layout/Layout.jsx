import Header from "./Header";
import Breadcrumb from "./Breadcrumb";
import { BreadcrumbProvider } from "../../context/BreadcrumbContext";

function Layout({ children }) {
  return (
    <BreadcrumbProvider>
      <div className="flex flex-col min-h-screen">
        <Header />
        <Breadcrumb />
        {children}
      </div>
    </BreadcrumbProvider>
  );
}

export default Layout;
