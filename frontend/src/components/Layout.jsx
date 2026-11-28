import { Outlet, NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  Home,
  PlusCircle,
  Users,
  ArrowLeftRight,
  BarChart3,
  Settings,
  Info,
  LogOut,
  Search,
  Sun,
  Moon,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Menu,
  Compass,
} from "lucide-react";
import { useState, useEffect } from "react";
import NewBillModal from "./NewBillModal";
import AboutModal from "./AboutModal";
import api from "../api/client";

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false); // Mobile drawer state
  const [isCollapsed, setIsCollapsed] = useState(() => {
    // Persist collapsed state preference in localStorage
    return localStorage.getItem("smartsplit_sidebar_collapsed") === "true";
  });

  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const [newBillModalOpen, setNewBillModalOpen] = useState(false);
  const [aboutModalOpen, setAboutModalOpen] = useState(false);
  const [groups, setGroups] = useState([]);

  useEffect(() => {
    api
      .get("/groups")
      .then((res) => setGroups(res.data?.data?.groups || []))
      .catch(() => {});
  }, []);

  const toggleSidebarCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("smartsplit_sidebar_collapsed", String(next));
      return next;
    });
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/expenses?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  // Display user name: first name or user name
  const displayName = user?.name ? user.name.split(" ")[0] : "Priyanshu";

  const navItems = [
    {
      name: "Home",
      to: "/",
      icon: Home,
      exact: true,
    },
    {
      name: "New Bill",
      isAction: true,
      onClick: () => setNewBillModalOpen(true),
      icon: PlusCircle,
    },
    {
      name: "My Groups",
      to: "/groups",
      icon: Users,
    },
    {
      name: "Transactions",
      to: "/settlements",
      icon: ArrowLeftRight,
    },
    {
      name: "Reports",
      to: "/trips",
      icon: BarChart3,
    },
    {
      name: "Settings",
      to: "/profile",
      icon: Settings,
    },
  ];

  return (
    <div className="min-h-screen flex bg-[#F4F6FC] font-sans text-slate-800 antialiased selection:bg-indigo-500 selection:text-white">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 bg-[#151736] text-white flex flex-col justify-between transform transition-all duration-300 ease-in-out lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } ${isCollapsed ? "lg:w-20" : "lg:w-64"} w-64`}
      >
        <div className="p-4 sm:p-5 pb-0 flex flex-col flex-1">
          {/* Logo Header & Collapse Toggle */}
          <div className="flex items-center justify-between gap-3 mb-6">
            <div className={`flex items-center gap-3 overflow-hidden ${isCollapsed ? "lg:justify-center w-full" : ""}`}>
              <div className="w-10 h-10 rounded-2xl bg-white shadow-sm flex items-center justify-center p-2 shrink-0">
                <svg viewBox="0 0 36 36" fill="none" className="w-full h-full">
                  <rect x="4" y="4" width="22" height="28" rx="4" fill="#3B82F6" />
                  <path d="M9 10h12M9 15h12M9 20h8" stroke="white" strokeWidth="2" strokeLinecap="round" />
                  <circle cx="26" cy="24" r="7" fill="#6366F1" />
                  <path d="M23 23a2 2 0 104 0 2 2 0 00-4 0zM21 28c0-1.5 2-2.5 5-2.5s5 1 5 2.5" fill="white" />
                </svg>
              </div>
              {!isCollapsed && (
                <div className="min-w-0 transition-opacity duration-200">
                  <h1 className="font-display font-bold text-base tracking-tight leading-none text-white truncate">
                    Bill Splitter
                  </h1>
                  <p className="text-[11px] font-medium text-slate-400 mt-1 truncate">Split. Track. Settle.</p>
                </div>
              )}
            </div>

            {/* Desktop Collapse Toggle Button */}
            {!isCollapsed && (
              <button
                onClick={toggleSidebarCollapse}
                title="Collapse sidebar"
                className="hidden lg:flex p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <ChevronLeft size={18} />
              </button>
            )}
          </div>

          {/* Collapsed state expand button */}
          {isCollapsed && (
            <div className="hidden lg:flex justify-center mb-4">
              <button
                onClick={toggleSidebarCollapse}
                title="Expand sidebar"
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          )}

          {/* Navigation Items */}
          <nav className="space-y-1.5 flex-1">
            {navItems.map((item) => {
              const Icon = item.icon;

              if (item.isAction) {
                return (
                  <button
                    key={item.name}
                    onClick={() => {
                      setSidebarOpen(false);
                      item.onClick();
                    }}
                    title={isCollapsed ? item.name : undefined}
                    className={`w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-2xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/5 transition-colors ${
                      isCollapsed ? "lg:justify-center lg:px-0" : ""
                    }`}
                  >
                    <Icon size={19} className="shrink-0 text-indigo-400" />
                    <span className={isCollapsed ? "lg:hidden" : ""}>{item.name}</span>
                  </button>
                );
              }

              return (
                <NavLink
                  key={item.name}
                  to={item.to}
                  end={item.exact}
                  onClick={() => setSidebarOpen(false)}
                  title={isCollapsed ? item.name : undefined}
                  className={({ isActive }) =>
                    `flex items-center gap-3.5 px-3.5 py-2.5 rounded-2xl text-xs font-semibold transition-all ${
                      isActive
                        ? "bg-[#5352ED] text-white shadow-md shadow-indigo-950/50"
                        : "text-slate-300 hover:text-white hover:bg-white/5"
                    } ${isCollapsed ? "lg:justify-center lg:px-0" : ""}`
                  }
                >
                  <Icon size={19} className="shrink-0" />
                  <span className={isCollapsed ? "lg:hidden" : ""}>{item.name}</span>
                </NavLink>
              );
            })}

            {/* About Modal Link */}
            <button
              onClick={() => {
                setSidebarOpen(false);
                setAboutModalOpen(true);
              }}
              title={isCollapsed ? "About" : undefined}
              className={`w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-2xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/5 transition-colors ${
                isCollapsed ? "lg:justify-center lg:px-0" : ""
              }`}
            >
              <Info size={19} className="shrink-0" />
              <span className={isCollapsed ? "lg:hidden" : ""}>About</span>
            </button>
          </nav>
        </div>

        {/* Sidebar Bottom Banner (Wallet Card) */}
        <div className="p-4 pt-0">
          <div
            className={`relative rounded-2xl bg-gradient-to-br from-[#2D2A68] to-[#1C1A4A] p-3 text-center overflow-hidden border border-white/5 shadow-inner ${
              isCollapsed ? "lg:p-2.5" : ""
            }`}
          >
            <div className="relative z-10 flex flex-col items-center">
              {/* Wallet Illustration with Coin */}
              <div className="w-12 h-9 relative mb-1.5">
                <div className="w-10 h-7 bg-[#5E52E8] rounded-xl shadow-md border-t border-white/20 relative mx-auto">
                  <div className="absolute top-1 left-1.5 w-6 h-1.5 bg-[#FDE047] rounded-xs opacity-80" />
                  <div className="absolute right-1 top-2.5 w-2 h-2 bg-[#4338CA] rounded-full border border-white/30" />
                </div>
                <div className="absolute -bottom-1 -right-0.5 w-4 h-4 bg-[#F59E0B] rounded-full border border-[#FEF08A] shadow flex items-center justify-center text-[9px] text-white font-black">
                  ₹
                </div>
              </div>
              {!isCollapsed && (
                <>
                  <p className="font-display font-semibold text-xs text-white tracking-wide">
                    Smart Split.
                  </p>
                  <p className="font-display text-[11px] text-indigo-200">
                    Happy Friends!
                  </p>
                </>
              )}
            </div>
            {/* Background glow */}
            <div className="absolute -bottom-6 -left-6 w-16 h-16 bg-indigo-500/20 rounded-full blur-xl pointer-events-none" />
          </div>
        </div>
      </aside>

      {/* MAIN VIEWPORT */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* TOP BAR */}
        <header className="px-6 py-4 flex items-center justify-between gap-4">
          {/* Mobile hamburger */}
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 text-slate-600 bg-white rounded-xl shadow-sm border border-gray-100"
          >
            <Menu size={20} />
          </button>

          {/* Search Pill Input */}
          <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-sm hidden sm:block">
            <Search size={16} className="absolute left-4 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search groups or bills..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white border border-gray-200/80 rounded-full pl-10 pr-4 py-2 text-xs font-medium placeholder:text-slate-400 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 shadow-sm"
            />
          </form>

          {/* Right Controls: Dark/Light Toggle + User Profile */}
          <div className="flex items-center gap-4 ml-auto">
            {/* Theme Toggle Pill */}
            <div
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="bg-white border border-gray-200/80 rounded-full p-1 flex items-center gap-1 cursor-pointer shadow-sm hover:border-gray-300 transition-colors"
            >
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center transition-all ${
                  !isDarkMode ? "bg-amber-100 text-amber-600 shadow-xs" : "text-slate-400"
                }`}
              >
                <Sun size={13} />
              </div>
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center transition-all ${
                  isDarkMode ? "bg-indigo-600 text-white shadow-xs" : "text-slate-400"
                }`}
              >
                <Moon size={13} />
              </div>
            </div>

            {/* Profile Avatar & Name */}
            <div className="relative">
              <button
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="flex items-center gap-2.5 p-1 pl-1.5 pr-2 rounded-full hover:bg-white transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 p-0.5 shadow-sm">
                  <img
                    src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&h=120&q=80"
                    alt={displayName}
                    className="w-full h-full object-cover rounded-full"
                  />
                </div>
                <span className="font-semibold text-xs text-slate-800 hidden sm:inline">
                  {displayName}
                </span>
                <ChevronDown size={14} className="text-slate-400" />
              </button>

              {/* Profile Dropdown */}
              {profileDropdownOpen && (
                <div
                  className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50 animate-in fade-in duration-100"
                  onClick={() => setProfileDropdownOpen(false)}
                >
                  <div className="px-4 py-2 border-b border-gray-100">
                    <p className="text-xs font-bold text-gray-800">{user?.name || "User"}</p>
                    <p className="text-[10px] text-gray-400 truncate">{user?.email}</p>
                  </div>
                  <NavLink
                    to="/profile"
                    className="block px-4 py-2 text-xs text-gray-700 hover:bg-slate-50 font-medium"
                  >
                    Profile Settings
                  </NavLink>
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2 text-xs text-red-600 hover:bg-red-50 font-medium flex items-center gap-1.5"
                  >
                    <LogOut size={14} /> Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <main className="flex-1 px-6 pb-8 overflow-y-auto">
          <Outlet context={{ openNewBill: () => setNewBillModalOpen(true) }} />
        </main>
      </div>

      {/* Global Modals */}
      <NewBillModal
        isOpen={newBillModalOpen}
        onClose={() => setNewBillModalOpen(false)}
        groups={groups}
        onSuccess={() => {
          window.dispatchEvent(new Event("billCreated"));
        }}
      />
      <AboutModal isOpen={aboutModalOpen} onClose={() => setAboutModalOpen(false)} />
    </div>
  );
}
