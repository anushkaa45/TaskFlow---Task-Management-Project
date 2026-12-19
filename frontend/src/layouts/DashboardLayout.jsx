
import {
  useState,
  useEffect,
  useMemo,
  useRef,
  useCallback,
} from "react";

import {
  NavLink,
  useNavigate,
  useLocation,
} from "react-router-dom";

import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  Users,
  CalendarDays,
  Activity,
  Settings,
  LogOut,
  Menu,
  Bell,
  Search,
  ChevronDown,
  X,
  Command,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

import { getUnreadCount } from "../services/notificationService";
import projectService from "../services/projectService";
import taskService from "../services/taskService";
import projectMemberService from "../services/projectMemberService";
import userService from "../services/userService";

// Main navigation
const navigation = [
  {
    name: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "My Projects",
    path: "/projects",
    icon: FolderKanban,
  },
  {
    name: "My Tasks",
    path: "/tasks",
    icon: CheckSquare,
  },
  {
    name: "Team",
    path: "/team",
    icon: Users,
  },
  {
    name: "Calendar",
    path: "/calendar",
    icon: CalendarDays,
  },
  {
    name: "Activity Log",
    path: "/activity-logs",
    icon: Activity,
  },
];

const searchCategories = [
  { id: "all", label: "All" },
  { id: "projects", label: "Projects" },
  { id: "tasks", label: "Tasks" },
  { id: "members", label: "Members" },
];

export default function DashboardLayout({ children }) {
  const { user, setUser } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  // UI state
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // Profile photo
  const [profilePhotoUrl, setProfilePhotoUrl] = useState(null);

  // Global search state
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState("");
  const [globalSearchCategory, setGlobalSearchCategory] =
    useState("all");

  const [globalSearchLoading, setGlobalSearchLoading] =
    useState(false);

  const [globalSearchError, setGlobalSearchError] = useState("");

  const [globalProjects, setGlobalProjects] = useState([]);
  const [globalTasks, setGlobalTasks] = useState([]);
  const [globalMembers, setGlobalMembers] = useState([]);

  const globalSearchInputRef = useRef(null);

  // User information
  const userName = user?.name || user?.email || "User";
  const userEmail = user?.email || "";
  const userRole = user?.role || "MEMBER";

  const firstName = user?.name
    ? user.name.trim().split(/\s+/)[0]
    : "there";

  const initials = userName
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  // -----------------------------------------
  // Notifications
  // -----------------------------------------

  const fetchUnreadCount = useCallback(async () => {
    try {
      const response = await getUnreadCount();

      const count =
        typeof response === "number"
          ? response
          : Number(
              response?.count ??
              response?.unreadCount ??
              response?.data?.count ??
              0
            );

      setUnreadCount(
        Number.isFinite(count) ? Math.max(0, count) : 0
      );
    } catch (error) {
      console.error(
        "Failed to fetch unread notification count:",
        error
      );
    }
  }, []);

  useEffect(() => {
    fetchUnreadCount();

    const intervalId = window.setInterval(
      fetchUnreadCount,
      30000
    );

    return () => window.clearInterval(intervalId);
  }, [fetchUnreadCount, location.pathname]);

  // -----------------------------------------
  // Profile photo
  // -----------------------------------------

  useEffect(() => {
    let active = true;
    let objectUrl = null;

    const loadProfilePhoto = async () => {
      try {
        if (!user?.id) {
          setProfilePhotoUrl(null);
          return;
        }

        const profile = await userService.getCurrentUser();

        if (!active) return;

        setUser((currentUser) => {
          if (!currentUser) return profile;

          return {
            ...currentUser,
            ...profile,
          };
        });

        if (!profile?.id || !profile?.profilePhotoUrl) {
          setProfilePhotoUrl(null);
          return;
        }

        const blob = await userService.getProfilePhoto(
          profile.id
        );

        if (!active) return;

        objectUrl = URL.createObjectURL(blob);
        setProfilePhotoUrl(objectUrl);
      } catch (error) {
        console.error(
          "Failed to load profile photo:",
          error
        );

        if (active) {
          setProfilePhotoUrl(null);
        }
      }
    };

    loadProfilePhoto();

    return () => {
      active = false;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [
    user?.id,
    user?.profilePhotoRevision,
    setUser,
  ]);

  // -----------------------------------------
  // Global search data
  // -----------------------------------------

  const loadGlobalSearchData = useCallback(async () => {
    setGlobalSearchLoading(true);
    setGlobalSearchError("");

    try {
      const projectsData =
        await projectService.getAllProjects();

      const accessibleProjects = Array.isArray(projectsData)
        ? projectsData
        : [];

      setGlobalProjects(accessibleProjects);

      const relatedData = await Promise.all(
        accessibleProjects.map(async (project) => {
          const [projectTasks, projectMembers] =
            await Promise.allSettled([
              taskService.getTasksByProject(project.id),
              projectMemberService.getProjectMembers(project.id),
            ]);

          return {
            tasks:
              projectTasks.status === "fulfilled" &&
              Array.isArray(projectTasks.value)
                ? projectTasks.value
                : [],

            members:
              projectMembers.status === "fulfilled" &&
              Array.isArray(projectMembers.value)
                ? projectMembers.value
                : [],
          };
        })
      );

      const taskMap = new Map();
      const memberMap = new Map();

      relatedData.forEach((item) => {
        item.tasks.forEach((task) => {
          taskMap.set(String(task.id), task);
        });

        item.members.forEach((member) => {
          memberMap.set(String(member.id), member);
        });
      });

      setGlobalTasks(Array.from(taskMap.values()));
      setGlobalMembers(Array.from(memberMap.values()));
    } catch (error) {
      console.error("Global search error:", error);

      setGlobalSearchError(
        error.response?.data?.message ||
          "Unable to load workspace data. Please try again."
      );
    } finally {
      setGlobalSearchLoading(false);
    }
  }, []);

  const openGlobalSearch = useCallback(() => {
    setGlobalSearchQuery("");
    setGlobalSearchCategory("all");
    setGlobalSearchError("");
    setGlobalSearchOpen(true);

    loadGlobalSearchData();
  }, [loadGlobalSearchData]);

  const closeGlobalSearch = useCallback(() => {
    setGlobalSearchOpen(false);
    setGlobalSearchQuery("");
    setGlobalSearchCategory("all");
  }, []);

  // -----------------------------------------
  // Keyboard shortcuts
  // -----------------------------------------

  useEffect(() => {
    const handleKeyboardShortcut = (event) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        openGlobalSearch();
      }

      if (event.key === "Escape") {
        closeGlobalSearch();
        setProfileOpen(false);
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener(
      "keydown",
      handleKeyboardShortcut
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyboardShortcut
      );
    };
  }, [openGlobalSearch, closeGlobalSearch]);

  // Focus search input when opened
  useEffect(() => {
    if (globalSearchOpen) {
      globalSearchInputRef.current?.focus();
    }
  }, [globalSearchOpen]);

  // Close menus when route changes
  useEffect(() => {
    setMobileMenuOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  // -----------------------------------------
  // Search results
  // -----------------------------------------

  const normalizedGlobalQuery =
    globalSearchQuery.trim().toLowerCase();

  const globalSearchResults = useMemo(() => {
    if (normalizedGlobalQuery.length < 2) {
      return {
        projects: [],
        tasks: [],
        members: [],
      };
    }

    const matchesQuery = (values) =>
      values
        .filter(Boolean)
        .some((value) =>
          String(value)
            .toLowerCase()
            .includes(normalizedGlobalQuery)
        );

    return {
      projects: globalProjects
        .filter((project) =>
          matchesQuery([
            project.name,
            project.description,
          ])
        )
        .slice(0, 5),

      tasks: globalTasks
        .filter((task) =>
          matchesQuery([
            task.title,
            task.description,
            task.projectName,
            task.assignedToUserName,
          ])
        )
        .slice(0, 5),

      members: globalMembers
        .filter((member) =>
          matchesQuery([
            member.name,
            member.email,
            member.role,
          ])
        )
        .slice(0, 5),
    };
  }, [
    normalizedGlobalQuery,
    globalProjects,
    globalTasks,
    globalMembers,
  ]);

  const visibleGlobalSearchResults =
    globalSearchCategory === "projects"
      ? globalSearchResults.projects.length > 0
      : globalSearchCategory === "tasks"
        ? globalSearchResults.tasks.length > 0
        : globalSearchCategory === "members"
          ? globalSearchResults.members.length > 0
          : globalSearchResults.projects.length > 0 ||
            globalSearchResults.tasks.length > 0 ||
            globalSearchResults.members.length > 0;

  const openGlobalSearchResult = (path) => {
    closeGlobalSearch();
    navigate(path);
  };

  // -----------------------------------------
  // Navigation actions
  // -----------------------------------------

  const handleLogout = () => {
    localStorage.removeItem("taskflow_token");

    setUser(null);

    setProfileOpen(false);
    setMobileMenuOpen(false);

    navigate("/login", { replace: true });
  };

  const handleNotificationsClick = () => {
    navigate("/notifications");
  };

  const handleSettingsClick = () => {
    setMobileMenuOpen(false);
    setProfileOpen(false);

    navigate("/settings");
  };

  return (
    <div className="min-h-screen bg-slate-50">

      {/* =====================================
          Mobile Header
      ====================================== */}

      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-200 bg-[#172554] px-4 py-3 text-white md:hidden">
        <div className="flex items-center gap-2">
          <img
            src="/taskflow-logo-mark.png"
            alt="TaskFlow"
            className="h-10 w-10 object-contain"
          />

          <h1 className="text-xl font-extrabold tracking-tight text-white">
            Task<span className="text-blue-400">Flow</span>
          </h1>
        </div>

        <button
          type="button"
          onClick={() =>
            setMobileMenuOpen((previous) => !previous)
          }
          aria-label={
            mobileMenuOpen ? "Close menu" : "Open menu"
          }
          className="rounded-lg p-2 transition hover:bg-white/10"
        >
          {mobileMenuOpen ? (
            <X size={23} />
          ) : (
            <Menu size={23} />
          )}
        </button>
      </header>

      {/* =====================================
          Mobile Sidebar Overlay
      ====================================== */}

      {mobileMenuOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/50 md:hidden"
        />
      )}

      {/* =====================================
          Sidebar
      ====================================== */}

      <aside
        className={`
          fixed inset-y-0 left-0 z-50
          flex w-64 flex-col
          bg-[#172554] text-white
          shadow-xl shadow-slate-950/10
          transition-transform duration-300
          md:translate-x-0
          ${
            mobileMenuOpen
              ? "translate-x-0"
              : "-translate-x-full"
          }
        `}
      >
        {/* Logo */}
        <div className="flex h-24 items-center justify-between border-b border-white/10 px-5">
          <div className="flex items-center gap-2">
            <img
              src="/taskflow-logo-mark.png"
              alt="TaskFlow Logo"
              className="h-14 w-14 object-contain"
            />

            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-white">
                Task<span className="text-blue-400">Flow</span>
              </h1>

              <p className="text-[10px] font-semibold tracking-[0.2em] text-slate-400">
                WORKSPACE
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close sidebar"
            className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white md:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {/* Workspace label */}
        <div className="px-6 pb-3 pt-7">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
            Workspace Menu
          </p>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1.5 overflow-y-auto px-4 pb-4">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `group flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? "bg-blue-600 text-white shadow-lg shadow-blue-950/30"
                      : "text-slate-300 hover:bg-white/10 hover:text-white"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      size={19}
                      className={
                        isActive
                          ? "text-white"
                          : "text-slate-400 group-hover:text-blue-300"
                      }
                    />

                    <span>{item.name}</span>

                    {item.path === "/dashboard" && (
                      <span className="ml-auto h-1.5 w-1.5 rounded-full bg-blue-300" />
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Sidebar bottom */}
        <div className="space-y-2 border-t border-white/10 p-4">
          <button
            type="button"
            onClick={handleSettingsClick}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <Settings size={19} />
            Settings
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-300 transition hover:bg-rose-500/10 hover:text-rose-300"
          >
            <LogOut size={19} />
            Logout
          </button>
        </div>
      </aside>

      {/* =====================================
          Main Workspace
      ====================================== */}

      <div className="min-h-screen md:ml-64">

        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-xl md:px-8">

          {/* Left side */}
          <div className="flex items-center gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-800 md:text-lg">
                Workspace
              </h2>

              <p className="hidden text-xs text-slate-500 sm:block">
                Manage your work in one place
              </p>
            </div>
          </div>

          {/* Right side */}
          <div className="flex items-center gap-2 sm:gap-4">

            {/* Search */}
            <button
              type="button"
              onClick={openGlobalSearch}
              title="Search workspace (Ctrl + K)"
              aria-label="Open global search"
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600 sm:px-3"
            >
              <Search size={18} />

              <span className="hidden text-xs font-medium sm:inline">
                Search
              </span>

              <kbd className="hidden items-center gap-1 rounded-md border border-slate-200 bg-white px-1.5 py-1 text-[10px] text-slate-400 lg:flex">
                <Command size={10} />
                K
              </kbd>
            </button>

            {/* Notifications */}
            <button
              type="button"
              onClick={handleNotificationsClick}
              aria-label={`${unreadCount} unread notifications`}
              title="Notifications"
              className="relative rounded-xl p-2.5 text-slate-500 transition hover:bg-blue-50 hover:text-blue-600"
            >
              <Bell size={21} />

              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-rose-500 px-1 text-[10px] font-bold text-white">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>

            {/* Profile dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() =>
                  setProfileOpen((previous) => !previous)
                }
                aria-expanded={profileOpen}
                aria-label="Open profile menu"
                className="flex items-center gap-2 rounded-xl p-1.5 transition hover:bg-slate-100 sm:gap-3 sm:px-2"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-blue-500 to-blue-700 text-sm font-bold text-white shadow-sm">
                  {profilePhotoUrl ? (
                    <img
                      src={profilePhotoUrl}
                      alt={`${userName} profile`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    initials
                  )}
                </div>

                <div className="hidden text-left sm:block">
                  <p className="max-w-36 truncate text-sm font-bold text-slate-800">
                    {userName}
                  </p>

                  <p className="text-[11px] font-medium text-slate-500">
                    {userRole.replaceAll("_", " ")}
                  </p>
                </div>

                <ChevronDown
                  size={16}
                  className={`hidden text-slate-400 transition-transform sm:block ${
                    profileOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {/* Dropdown */}
              {profileOpen && (
                <div className="absolute right-0 top-full z-50 mt-3 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10">

                  <div className="border-b border-slate-100 p-4">
                    <p className="truncate text-sm font-bold text-slate-800">
                      {userName}
                    </p>

                    <p className="mt-1 truncate text-xs text-slate-500">
                      {userEmail}
                    </p>

                    <div className="mt-3 inline-flex rounded-lg bg-blue-50 px-3 py-1.5 text-[11px] font-semibold text-blue-700">
                      {userRole.replaceAll("_", " ")}
                    </div>
                  </div>

                  <div className="p-2">
                    <button
                      type="button"
                      onClick={handleSettingsClick}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-700 transition hover:bg-blue-50 hover:text-blue-700"
                    >
                      <Settings size={17} />
                      Account Settings
                    </button>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-rose-600 transition hover:bg-rose-50"
                    >
                      <LogOut size={17} />
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* =====================================
            Page Content
        ====================================== */}

        <main className="min-h-[calc(100vh-76px)] p-4 md:p-7 lg:p-8">

          {/* Welcome banner */}
          {location.pathname === "/dashboard" && (
            <section className="relative mb-7 overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-r from-[#EAF2FF] via-[#E2EDFF] to-[#D5E5FF] p-6 shadow-sm md:p-9">

              {/* Background decoration */}
              <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-white/50 blur-3xl" />

              <div className="pointer-events-none absolute -bottom-24 right-1/3 h-48 w-48 rounded-full bg-blue-300/20 blur-3xl" />

              <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">

                <div>
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-blue-700">
                    Your workspace
                  </p>

                  <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 md:text-4xl">
                    Welcome, {firstName}!
                  </h1>

                  <p className="mt-3 max-w-xl text-sm leading-7 text-slate-600 md:text-base">
                    Ready to make today productive? Manage your
                    projects, organize your tasks, and keep your
                    team moving forward.
                  </p>
                </div>

                <div className="hidden h-24 w-24 shrink-0 items-center justify-center rounded-2xl border border-blue-200 bg-white/70 text-blue-600 shadow-sm md:flex">
                  <LayoutDashboard size={45} strokeWidth={1.5} />
                </div>
              </div>
            </section>
          )}

          {children}
        </main>

        {/* =====================================
            Global Search Modal
        ====================================== */}

        {globalSearchOpen && (
          <div
            className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-slate-950/50 px-4 pb-8 pt-[10vh] backdrop-blur-sm"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                closeGlobalSearch();
              }
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-label="Global workspace search"
              className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
              onMouseDown={(event) => event.stopPropagation()}
            >

              {/* Search input */}
              <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-4 md:px-5">
                <Search
                  size={21}
                  className="shrink-0 text-blue-600"
                />

                <input
                  ref={globalSearchInputRef}
                  type="text"
                  value={globalSearchQuery}
                  onChange={(event) =>
                    setGlobalSearchQuery(event.target.value)
                  }
                  placeholder="Search projects, tasks, and members..."
                  className="min-w-0 flex-1 border-0 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:ring-0 md:text-base"
                />

                <kbd className="hidden rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] text-slate-500 sm:inline">
                  ESC
                </kbd>

                <button
                  type="button"
                  onClick={closeGlobalSearch}
                  aria-label="Close search"
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                >
                  <X size={19} />
                </button>
              </div>

              {/* Search categories */}
              <div className="border-b border-slate-100 px-4 py-3">
                <div className="flex flex-wrap gap-2" role="tablist">
                  {searchCategories.map((category) => (
                    <button
                      key={category.id}
                      type="button"
                      role="tab"
                      aria-selected={
                        globalSearchCategory === category.id
                      }
                      onClick={() =>
                        setGlobalSearchCategory(category.id)
                      }
                      className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                        globalSearchCategory === category.id
                          ? "bg-blue-600 text-white shadow-sm"
                          : "bg-slate-100 text-slate-600 hover:bg-blue-50 hover:text-blue-700"
                      }`}
                    >
                      {category.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Results */}
              <div className="max-h-[60vh] overflow-y-auto p-4">

                {globalSearchLoading ? (
                  <div className="flex flex-col items-center py-12">
                    <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />

                    <p className="mt-4 text-sm text-slate-500">
                      Loading workspace data...
                    </p>
                  </div>
                ) : globalSearchError ? (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                    <p>{globalSearchError}</p>

                    <button
                      type="button"
                      onClick={loadGlobalSearchData}
                      className="mt-2 font-semibold underline"
                    >
                      Try again
                    </button>
                  </div>
                ) : globalSearchQuery.trim().length < 2 ? (
                  <div className="py-12 text-center">
                    <Search
                      size={32}
                      className="mx-auto text-slate-300"
                    />

                    <p className="mt-3 text-sm font-semibold text-slate-700">
                      Search your workspace
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Enter at least 2 characters to find projects,
                      tasks, or team members.
                    </p>
                  </div>
                ) : !visibleGlobalSearchResults ? (
                  <div className="py-12 text-center">
                    <Search
                      size={30}
                      className="mx-auto text-slate-300"
                    />

                    <p className="mt-3 text-sm font-semibold text-slate-700">
                      No results found
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Try another project name, task title, or member.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-6">

                    {/* Projects */}
                    {(globalSearchCategory === "all" ||
                      globalSearchCategory === "projects") &&
                      globalSearchResults.projects.length > 0 && (
                        <div>
                          <h3 className="mb-2 px-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Projects
                          </h3>

                          <div className="space-y-1">
                            {globalSearchResults.projects.map(
                              (project) => (
                                <button
                                  key={project.id}
                                  type="button"
                                  onClick={() =>
                                    openGlobalSearchResult("/projects")
                                  }
                                  className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-blue-50"
                                >
                                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                                    <FolderKanban size={19} />
                                  </span>

                                  <span className="min-w-0 flex-1">
                                    <span className="block truncate text-sm font-semibold text-slate-800">
                                      {project.name}
                                    </span>

                                    <span className="block truncate text-xs text-slate-500">
                                      Project
                                      {project.status
                                        ? ` · ${String(
                                            project.status
                                          ).replaceAll("_", " ")}`
                                        : ""}
                                    </span>
                                  </span>
                                </button>
                              )
                            )}
                          </div>
                        </div>
                      )}

                    {/* Tasks */}
                    {(globalSearchCategory === "all" ||
                      globalSearchCategory === "tasks") &&
                      globalSearchResults.tasks.length > 0 && (
                        <div>
                          <h3 className="mb-2 px-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Tasks
                          </h3>

                          <div className="space-y-1">
                            {globalSearchResults.tasks.map((task) => (
                              <button
                                key={task.id}
                                type="button"
                                onClick={() =>
                                  openGlobalSearchResult("/tasks")
                                }
                                className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-blue-50"
                              >
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                                  <CheckSquare size={19} />
                                </span>

                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-sm font-semibold text-slate-800">
                                    {task.title}
                                  </span>

                                  <span className="block truncate text-xs text-slate-500">
                                    Task
                                    {task.projectName
                                      ? ` · ${task.projectName}`
                                      : ""}
                                  </span>
                                </span>

                                {task.status && (
                                  <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-600">
                                    {String(task.status).replaceAll(
                                      "_",
                                      " "
                                    )}
                                  </span>
                                )}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                    {/* Members */}
                    {(globalSearchCategory === "all" ||
                      globalSearchCategory === "members") &&
                      globalSearchResults.members.length > 0 && (
                        <div>
                          <h3 className="mb-2 px-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Team Members
                          </h3>

                          <div className="space-y-1">
                            {globalSearchResults.members.map(
                              (member) => (
                                <button
                                  key={member.id}
                                  type="button"
                                  onClick={() =>
                                    openGlobalSearchResult("/team")
                                  }
                                  className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-blue-50"
                                >
                                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                                    {member.name
                                      ?.trim()
                                      ?.charAt(0)
                                      ?.toUpperCase() || "U"}
                                  </span>

                                  <span className="min-w-0 flex-1">
                                    <span className="block truncate text-sm font-semibold text-slate-800">
                                      {member.name || "Unknown user"}
                                    </span>

                                    <span className="block truncate text-xs text-slate-500">
                                      {member.email ||
                                        member.role ||
                                        "Team member"}
                                    </span>
                                  </span>

                                  <Users
                                    size={17}
                                    className="text-slate-400"
                                  />
                                </button>
                              )
                            )}
                          </div>
                        </div>
                      )}
                  </div>
                )}
              </div>

              {/* Search footer */}
              <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-5 py-3">
                <p className="text-[10px] text-slate-400">
                  Search across accessible workspace data
                </p>

                <p className="hidden text-[10px] text-slate-400 sm:block">
                  Ctrl + K to open · Esc to close
                </p>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
