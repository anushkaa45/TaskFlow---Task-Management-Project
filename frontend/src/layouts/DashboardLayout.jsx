import { useState, useEffect, useMemo, useRef } from "react";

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
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { getUnreadCount } from "../services/notificationService";
import projectService from "../services/projectService";
import taskService from "../services/taskService";
import projectMemberService from "../services/projectMemberService";
import userService from "../services/userService";

const navigation = [
  { name: "Dashboard", path: "/", icon: LayoutDashboard },
  { name: "My Projects", path: "/projects", icon: FolderKanban },
  { name: "My Tasks", path: "/tasks", icon: CheckSquare },
  { name: "Team", path: "/team", icon: Users },
  { name: "Calendar", path: "/calendar", icon: CalendarDays },
  { name: "Activity Log", path: "/activity-logs", icon: Activity },
];

export default function DashboardLayout({ children }) {
  const { user, setUser } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // Profile photo
  const [profilePhotoUrl, setProfilePhotoUrl] = useState(null);

  // Global search
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState("");
  const [globalSearchCategory, setGlobalSearchCategory] = useState("all");
  const [globalSearchLoading, setGlobalSearchLoading] = useState(false);
  const [globalSearchError, setGlobalSearchError] = useState("");
  const [globalProjects, setGlobalProjects] = useState([]);
  const [globalTasks, setGlobalTasks] = useState([]);
  const [globalMembers, setGlobalMembers] = useState([]);
  const globalSearchInputRef = useRef(null);

  // Fetch unread notification count
  const fetchUnreadCount = async () => {
    try {
      const count = await getUnreadCount();
      setUnreadCount(Number(count) || 0);
    } catch (error) {
      console.error(
        "Failed to fetch unread notification count:",
        error
      );
    }
  };

  // Refresh count when route changes and periodically
  useEffect(() => {
    fetchUnreadCount();

    const intervalId = setInterval(fetchUnreadCount, 30000);

    return () => clearInterval(intervalId);
  }, [location.pathname]);

  // Load authenticated user's profile photo
  useEffect(() => {
    let active = true;
    let objectUrl = null;

    const loadProfilePhoto = async () => {
      try {
        const profile = await userService.getCurrentUser();

        if (!active) return;

        // Keep the latest profile information in AuthContext
        setUser((currentUser) => ({
          ...currentUser,
          ...profile,
        }));

        // No uploaded profile photo
        if (!profile.id || !profile.profilePhotoUrl) {
          setProfilePhotoUrl(null);
          return;
        }

        // Fetch image using authenticated API
        const blob = await userService.getProfilePhoto(profile.id);

        if (!active) return;

        objectUrl = URL.createObjectURL(blob);
        setProfilePhotoUrl(objectUrl);

      } catch (error) {
        console.error("Failed to load profile photo:", error);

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
  }, [setUser, user?.id, user?.profilePhotoRevision]);

  // Load data available to the signed-in user
  const loadGlobalSearchData = async () => {
    setGlobalSearchLoading(true);
    setGlobalSearchError("");

    try {
      const projectsData = await projectService.getAllProjects();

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
        item.tasks.forEach((task) =>
          taskMap.set(String(task.id), task)
        );

        item.members.forEach((member) =>
          memberMap.set(String(member.id), member)
        );
      });

      setGlobalTasks(Array.from(taskMap.values()));
      setGlobalMembers(Array.from(memberMap.values()));

    } catch (error) {
      setGlobalSearchError(
        error.response?.data?.message ||
          "Unable to load searchable workspace data."
      );
    } finally {
      setGlobalSearchLoading(false);
    }
  };

  const openGlobalSearch = () => {
    setGlobalSearchQuery("");
    setGlobalSearchCategory("all");
    setGlobalSearchError("");
    setGlobalSearchOpen(true);
    loadGlobalSearchData();
  };

  const closeGlobalSearch = () => {
    setGlobalSearchOpen(false);
    setGlobalSearchQuery("");
    setGlobalSearchCategory("all");
  };

  // Ctrl/Cmd + K opens global search
  useEffect(() => {
    const handleGlobalSearchShortcut = (event) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        openGlobalSearch();
      }

      if (event.key === "Escape") {
        setGlobalSearchOpen(false);
      }
    };

    window.addEventListener(
      "keydown",
      handleGlobalSearchShortcut
    );

    return () =>
      window.removeEventListener(
        "keydown",
        handleGlobalSearchShortcut
      );
  }, []);

  useEffect(() => {
    if (globalSearchOpen) {
      globalSearchInputRef.current?.focus();
    }
  }, [globalSearchOpen]);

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

    return {
      projects: globalProjects
        .filter((project) =>
          [project.name, project.description]
            .filter(Boolean)
            .some((value) =>
              String(value)
                .toLowerCase()
                .includes(normalizedGlobalQuery)
            )
        )
        .slice(0, 5),

      tasks: globalTasks
        .filter((task) =>
          [
            task.title,
            task.description,
            task.projectName,
            task.assignedToUserName,
          ]
            .filter(Boolean)
            .some((value) =>
              String(value)
                .toLowerCase()
                .includes(normalizedGlobalQuery)
            )
        )
        .slice(0, 5),

      members: globalMembers
        .filter((member) =>
          [member.name, member.email, member.role]
            .filter(Boolean)
            .some((value) =>
              String(value)
                .toLowerCase()
                .includes(normalizedGlobalQuery)
            )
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

  const userName = user?.name || user?.email || "User";
  const userEmail = user?.email || "";
  const userRole = user?.role || "MEMBER";

  const firstName = user?.name
    ? user.name.trim().split(" ")[0]
    : "there";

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

  const handleNotificationsClick = () => {
    navigate("/notifications");
  };

  const handleSettingsClick = () => {
    setMobileMenuOpen(false);
    setProfileOpen(false);
    navigate("/settings");
  };

  return (
    <div className="min-h-screen bg-slate-50 md:flex">

      {/* Mobile Header */}
      <div className="flex items-center justify-between bg-slate-950 px-5 py-4 text-white md:hidden">
        <div className="flex items-center gap-2">
          <img
            src="/taskflow-logo-mark.png"
            alt="TaskFlow logo"
            className="h-9 w-9 object-contain"
          />
          <h1 className="text-2xl font-extrabold tracking-tight">
            Task<span className="text-blue-400">Flow</span>
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle menu"
        >
          <Menu size={24} />
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`${
          mobileMenuOpen ? "flex" : "hidden"
        } w-full flex-col bg-slate-950 text-white md:fixed md:inset-y-0 md:flex md:w-64`}
      >
        {/* Logo */}
        <div className="hidden items-center gap-3 px-5 py-6 md:flex">
          <img
            src="/taskflow-logo-mark.png"
            alt="TaskFlow logo"
            className="h-11 w-11 shrink-0 object-contain"
          />
          <h1 className="text-2xl font-extrabold tracking-tight">
            Task<span className="text-blue-400">Flow</span>
          </h1>
        </div>

        <div className="px-6 pb-4">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">
            Workspace
          </p>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-2 px-4">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.name}
                to={item.path}
                end={item.path === "/"}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `group flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition-all duration-200 ${
                    isActive
                      ? "bg-gradient-to-r from-blue-600 to-sky-500 font-semibold text-white shadow-lg shadow-blue-950/30"
                      : "text-slate-400 hover:bg-white/10 hover:text-white"
                  }`
                }
              >
                <Icon size={19} />
                {item.name}
              </NavLink>
            );
          })}
        </nav>

        {/* Sidebar Bottom */}
        <div className="space-y-2 border-t border-white/10 p-4">
          <button
            type="button"
            onClick={handleSettingsClick}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <Settings size={19} />
            Settings
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-400 transition hover:bg-red-500/10 hover:text-red-400"
          >
            <LogOut size={19} />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1 md:ml-64">

        {/* Top Header */}
        <header className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-200/80 bg-white/90 px-5 py-4 backdrop-blur-xl md:px-8">

          <div>
            <h2 className="text-lg font-bold text-slate-800">
              Workspace
            </h2>

            <p className="text-sm text-slate-500">
              Manage your work in one place
            </p>
          </div>

          <div className="flex items-center gap-3 md:gap-5">

            {/* Search */}
            <button
              type="button"
              onClick={openGlobalSearch}
              aria-label="Open global search"
              title="Search workspace (Ctrl + K)"
              className="rounded-xl p-2 text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-600"
            >
              <Search size={20} />
            </button>

            {/* Notifications */}
            <button
              type="button"
              onClick={handleNotificationsClick}
              aria-label={`Notifications, ${unreadCount} unread`}
              title="View notifications"
              className="relative rounded-xl p-2 text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-600"
            >
              <Bell size={22} />

              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-rose-500 px-1 text-[10px] font-bold text-white">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>

            {/* Profile */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen(!profileOpen)}
                className="flex items-center gap-2 rounded-xl p-2 transition hover:bg-slate-100"
              >
                {/* Updated Profile Avatar */}
                <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 font-bold text-white shadow-md">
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

                  <p className="text-xs font-medium text-slate-500">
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
                <div className="absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                  <div className="border-b border-slate-100 px-3 py-3">
                    <p className="font-bold text-slate-800">
                      {userName}
                    </p>

                    <p className="mt-1 truncate text-xs text-slate-500">
                      {userEmail}
                    </p>

                    <p className="mt-3 rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700">
                      Role: {userRole.replace("_", " ")}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleSettingsClick}
                    className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50"
                  >
                    <Settings size={18} />
                    Settings
                  </button>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
                  >
                    <LogOut size={18} />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Global Search Dialog */}
        {globalSearchOpen && (
          <div
            className="fixed inset-0 z-[100] flex items-start justify-center bg-slate-950/50 px-4 pt-[12vh] backdrop-blur-sm"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                closeGlobalSearch();
              }
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Global workspace search"
              className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
              onMouseDown={(event) => event.stopPropagation()}
            >
              <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
                <Search
                  size={21}
                  className="shrink-0 text-indigo-500"
                />

                <input
                  ref={globalSearchInputRef}
                  type="text"
                  value={globalSearchQuery}
                  onChange={(event) =>
                    setGlobalSearchQuery(event.target.value)
                  }
                  placeholder="Search projects, tasks, and team members..."
                  className="min-w-0 flex-1 border-0 bg-transparent text-base text-slate-800 outline-none placeholder:text-slate-400 focus:ring-0"
                />

                <kbd className="hidden rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] text-slate-500 sm:inline">
                  ESC
                </kbd>

                <button
                  type="button"
                  onClick={closeGlobalSearch}
                  aria-label="Close global search"
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                >
                  <span className="text-xl leading-none">×</span>
                </button>
              </div>

              <div className="border-b border-slate-100 px-4 py-3">
                <div
                  className="flex flex-wrap gap-2"
                  role="tablist"
                  aria-label="Search result categories"
                >
                  {[
                    { id: "all", label: "All" },
                    { id: "projects", label: "Projects" },
                    { id: "tasks", label: "Tasks" },
                    { id: "members", label: "Members" },
                  ].map((category) => (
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
                          ? "bg-indigo-600 text-white shadow-sm"
                          : "bg-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
                      }`}
                    >
                      {category.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="max-h-[65vh] overflow-y-auto p-4">
                {globalSearchLoading ? (
                  <div className="py-10 text-center text-sm text-slate-500">
                    Loading workspace data...
                  </div>
                ) : globalSearchError ? (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                    {globalSearchError}

                    <button
                      type="button"
                      onClick={loadGlobalSearchData}
                      className="ml-2 font-semibold underline"
                    >
                      Try again
                    </button>
                  </div>
                ) : globalSearchQuery.trim().length < 2 ? (
                  <div className="py-10 text-center">
                    <Search
                      size={30}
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
                  <div className="py-10 text-center">
                    <p className="text-sm font-semibold text-slate-700">
                      No results found
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Try another name, task title, or project.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-5">

                    {/* Projects */}
                    {(globalSearchCategory === "all" ||
                      globalSearchCategory === "projects") &&
                      globalSearchResults.projects.length > 0 && (
                        <div>
                          <h3 className="mb-2 px-2 text-xs font-bold uppercase tracking-wider text-slate-400">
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
                                  className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-indigo-50"
                                >
                                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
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
                          <h3 className="mb-2 px-2 text-xs font-bold uppercase tracking-wider text-slate-400">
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
                                className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-indigo-50"
                              >
                                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-600">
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

                    {/* Team Members */}
                    {(globalSearchCategory === "all" ||
                      globalSearchCategory === "members") &&
                      globalSearchResults.members.length > 0 && (
                        <div>
                          <h3 className="mb-2 px-2 text-xs font-bold uppercase tracking-wider text-slate-400">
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
                                  className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-indigo-50"
                                >
                                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-100 text-sm font-bold text-sky-700">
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
                                    size={16}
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

              <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-5 py-3">
                <p className="text-[11px] text-slate-400">
                  Search across data you can access
                </p>

                <p className="text-[11px] text-slate-400">
                  Ctrl + K to open · Esc to close
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Page Content */}
        <section
          className="p-5 md:p-8"
          onClick={() => {
            if (profileOpen) setProfileOpen(false);
          }}
        >
          {/* Welcome Banner - Dashboard Only */}
          {location.pathname === "/" && (
            <div className="relative mb-10 overflow-hidden rounded-3xl bg-gradient-to-r from-[#EAF4FF] via-[#DCEEFF] to-[#B9DEFF] p-7 text-slate-900 shadow-xl shadow-blue-100/70 md:p-10">

              <div className="pointer-events-none absolute -right-12 -top-20 h-72 w-72 rounded-full bg-white/10 blur-3xl" />

              <div className="pointer-events-none absolute -bottom-24 right-1/3 h-56 w-56 rounded-full bg-blue-300/30 blur-3xl" />

              <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
                <div>
<h1 className="text-3xl font-extrabold tracking-tight text-slate-950 md:text-4xl lg:text-5xl">
                    Welcome, {firstName}!
                  </h1>

                  <p className="mt-3 max-w-xl text-sm leading-7 text-slate-600 md:text-base">
                    Ready to make today productive? Manage your
                    projects, organize your tasks and keep your
                    team moving forward.
                  </p>
                </div>

                <div className="hidden h-28 w-28 shrink-0 items-center justify-center rounded-3xl border border-blue-200/70 bg-white/50 shadow-sm backdrop-blur-md md:flex">
                  <img
                    src="/taskflow-logo-mark.png"
                    alt=""
                    className="h-20 w-20 object-contain"
                  />
                </div>
              </div>
            </div>
          )}

          {children}
        </section>
      </main>
    </div>
  );
}