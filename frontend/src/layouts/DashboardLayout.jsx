
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  Users,
  CalendarDays,
  Settings,
  LogOut,
  Menu,
  Bell,
  Search,
  ChevronDown,
  UserCircle,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

const navigation = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "My Projects", icon: FolderKanban },
  { name: "My Tasks", icon: CheckSquare },
  { name: "Team", icon: Users },
  { name: "Calendar", icon: CalendarDays },
];

export default function DashboardLayout({ children }) {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();

  const [profileOpen, setProfileOpen] = useState(false);

  const userName = user?.name || user?.email || "User";
  const userEmail = user?.email || "";
  const userRole = user?.role || "MEMBER";

  const initials = userName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();

  const handleLogout = () => {
    localStorage.removeItem("taskflow_token");
    setUser(null);
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-surface md:flex">

      {/* Sidebar */}
      <aside className="flex w-full flex-col bg-sidebar text-white md:fixed md:inset-y-0 md:w-64">

        <div className="flex items-center justify-between px-6 py-6">
          <h1 className="text-2xl font-bold tracking-tight">
            Task<span className="text-indigo-400">Flow</span>
          </h1>

          <button className="md:hidden" aria-label="Open menu">
            <Menu size={22} />
          </button>
        </div>

        <p className="px-6 pb-3 text-xs font-semibold uppercase tracking-widest text-slate-400">
          Workspace
        </p>

        <nav className="flex-1 space-y-2 px-4">
          {navigation.map((item, index) => {
            const Icon = item.icon;

            return (
              <a
                key={item.name}
                href="#"
                onClick={(e) => e.preventDefault()}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
                  index === 0
                    ? "bg-indigo-600 font-semibold text-white"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon size={19} />
                {item.name}
              </a>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-white/10 p-4">

          <button
            type="button"
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-300 hover:bg-white/10"
          >
            <Settings size={19} />
            Settings
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-300 hover:bg-white/10"
          >
            <LogOut size={19} />
            Logout
          </button>

        </div>
      </aside>

      {/* Main content */}
      <main className="min-w-0 flex-1 md:ml-64">

        {/* Header */}
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 md:px-8">

          <div>
            <h2 className="text-lg font-semibold text-slate-800">
              Workspace
            </h2>

            <p className="text-sm text-slate-500">
              Manage your work in one place
            </p>
          </div>

          <div className="flex items-center gap-4">

            <button
              type="button"
              className="text-slate-500 hover:text-indigo-600"
              aria-label="Search"
            >
              <Search size={20} />
            </button>

            <button
              type="button"
              className="relative text-slate-500 hover:text-indigo-600"
              aria-label="Notifications"
            >
              <Bell size={20} />
              <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-red-500" />
            </button>

            {/* User Profile */}
            <div className="relative">

              <button
                type="button"
                onClick={() => setProfileOpen(!profileOpen)}
                className="flex items-center gap-2 rounded-xl p-2 transition hover:bg-slate-100"
              >

                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 font-semibold text-indigo-700">
                  {initials}
                </div>

                <div className="hidden text-left sm:block">
                  <p className="max-w-36 truncate text-sm font-semibold text-slate-800">
                    {userName}
                  </p>

                  <p className="text-xs text-slate-500">
                    {userRole.replace("_", " ")}
                  </p>
                </div>

                <ChevronDown
                  size={16}
                  className="text-slate-500"
                />

              </button>

              {/* Profile Dropdown */}
              {profileOpen && (
                <div className="absolute right-0 z-50 mt-3 w-64 rounded-xl border border-slate-200 bg-white p-3 shadow-xl">

                  <div className="border-b border-slate-100 px-3 py-3">

                    <div className="flex items-center gap-3">

                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-100 font-semibold text-indigo-700">
                        {initials}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800">
                          {userName}
                        </p>

                        <p className="truncate text-xs text-slate-500">
                          {userEmail}
                        </p>
                      </div>

                    </div>

                    <p className="mt-3 rounded-lg bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-700">
                      Role: {userRole.replace("_", " ")}
                    </p>

                  </div>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-2 flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-red-600 hover:bg-red-50"
                  >
                    <LogOut size={18} />
                    Logout
                  </button>

                </div>
              )}

            </div>

          </div>
        </header>

        {/* Page Content */}
        <section
          className="p-5 md:p-8"
          onClick={() => profileOpen && setProfileOpen(false)}
        >
          {children}
        </section>

      </main>
    </div>
  );
}
