import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";

const pageTitles = {
  "/dashboard": "Dashboard",
  "/companies": "Company & Data",
  "/predict": "Prediction",
  "/compare": "Algorithm Comparison",
  "/results": "Results",
  "/reports": "Reports",
};

const getPageTitle = (pathname) => {
  if (pageTitles[pathname]) return pageTitles[pathname];
  if (pathname.startsWith("/stock/")) return "Stock Details";
  if (pathname.startsWith("/predict/")) return "Prediction";
  if (pathname.startsWith("/compare/")) return "Model Comparison";
  return "AI-Based Stock Market Prediction";
};

const Layout = () => {
  const location = useLocation();
  const title = getPageTitle(location.pathname);
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div
        className={`flex-1 min-w-0 transition-all duration-300 ${
          sidebarOpen ? "lg:ml-64" : "ml-0"
        }`}
      >
        <Header
          title={title}
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        />
        <main className="p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;
