import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const Header = ({ title, sidebarOpen, onToggleSidebar }) => {
  const [search, setSearch] = useState("");
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    const query = search.trim();
    if (!query) {
      navigate("/companies");
      return;
    }
    navigate(`/companies?q=${encodeURIComponent(query)}`);
  };

  return (
    <header className="bg-white border-b border-slate-200 px-4 md:px-6 py-3.5 sticky top-0 z-30">
      <div className="flex justify-between items-center gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="w-9 h-9 shrink-0 flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
            aria-label={sidebarOpen ? "Collapse navigation" : "Expand navigation"}
            title={sidebarOpen ? "Collapse navigation" : "Expand navigation"}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <div className="min-w-0">
            <h2 className="text-lg md:text-xl font-bold text-slate-900 truncate leading-tight">
              {title || "AI-Based Stock Market Prediction"}
            </h2>
            <p className="text-xs text-slate-500 truncate">
              Real-time stock market prediction and analytics
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 md:gap-4">
          <form onSubmit={handleSearch} className="hidden md:block relative">
            <svg
              className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company (e.g. Tata Steel)"
              className="w-64 pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
            />
          </form>

          <div className="hidden sm:flex items-center gap-2.5 pl-3 border-l border-slate-200">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center text-xs font-bold">
              {user?.name?.charAt(0)?.toUpperCase() || "U"}
            </div>
            <div className="leading-tight">
              <p className="text-xs font-semibold text-slate-800">{user?.name || "User"}</p>
              <p className="text-[11px] text-slate-500">Metal & Mining</p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
