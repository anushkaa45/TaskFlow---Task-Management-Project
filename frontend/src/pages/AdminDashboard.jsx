
import { useEffect, useState } from "react";
import {
  FolderKanban,
  CheckSquare,
  Users,
  Clock,
  Activity,
  AlertTriangle,
  CheckCircle,
  ArrowUpRight,
  CalendarDays,
  ExternalLink,
  ListTodo,
  User,
  Flag,
  RefreshCw,
  Loader2,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import dashboardService from "../services/dashboardService";
import projectService from "../services/projectService";
import taskService from "../services/taskService";
import activityLogService from "../services/activityLogService";

// Supports both plain arrays and common paginated/wrapped API responses.
const getArrayPayload = (payload, keys = []) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.content)) return payload.content;

  for (const key of keys) {
    if (Array.isArray(payload?.[key])) return payload[key];
    if (Array.isArray(payload?.data?.[key])) return payload.data[key];
  }

  return [];
};

export default function AdminDashboard() {
  const navigate = useNavigate();

  // Dashboard states
  const [dashboardData, setDashboardData] = useState(null);
  const [projects, setProjects] = useState([]);
  const [recentTasks, setRecentTasks] = useState([]);
  const [overdueTasks, setOverdueTasks] = useState([]);
  const [recentActivities, setRecentActivities] = useState([]);
  const [activitiesLoading, setActivitiesLoading] = useState(true);
  const [activitiesRefreshing, setActivitiesRefreshing] = useState(false);
  const [activitiesError, setActivitiesError] = useState("");

  const [loading, setLoading] = useState(true);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [tasksLoading, setTasksLoading] = useState(true);

  const [error, setError] = useState("");
  const [projectError, setProjectError] = useState("");
  const [tasksError, setTasksError] = useState("");

  // Fetch dashboard statistics
  const fetchDashboard = async () => {
    try {
      const response = await dashboardService.getAdminDashboard();
      const data = response?.data ?? response?.dashboard ?? response;
      setDashboardData(data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load dashboard statistics."
      );
    } finally {
      setLoading(false);
    }
  };

  // Fetch recent projects
  const fetchProjects = async () => {
    try {
      const response = await projectService.getAllProjects();
      const data = getArrayPayload(response, ["projects"]);

      const recentProjects = [...data]
        .sort(
          (a, b) =>
            new Date(b.createdAt || 0) -
            new Date(a.createdAt || 0)
        )
        .slice(0, 5);

      setProjects(recentProjects);
    } catch (err) {
      setProjectError(
        err.response?.data?.message ||
          "Unable to load recent projects."
      );
    } finally {
      setProjectsLoading(false);
    }
  };

  // Fetch recent and overdue tasks
  const fetchRecentTasks = async () => {
    try {
      const response = await taskService.getAllTasks();
      const data = getArrayPayload(response, ["tasks"]);

      const latestTasks = [...data]
        .sort(
          (a, b) =>
            new Date(b.createdAt || 0) -
            new Date(a.createdAt || 0)
        )
        .slice(0, 5);

      setRecentTasks(latestTasks);

      // Get today's date in local YYYY-MM-DD format
      const today = new Date();
      const year = today.getFullYear();
      const month = String(today.getMonth() + 1).padStart(2, "0");
      const day = String(today.getDate()).padStart(2, "0");
      const todayString = `${year}-${month}-${day}`;

      // Filter overdue tasks
      const overdue = data
        .filter(
          (task) =>
            task.dueDate &&
            String(task.dueDate).slice(0, 10) < todayString &&
            task.status !== "COMPLETED"
        )
        .sort((a, b) =>
          String(a.dueDate).localeCompare(String(b.dueDate))
        )
        .slice(0, 5);

      setOverdueTasks(overdue);
    } catch (err) {
      setTasksError(
        err.response?.data?.message ||
          "Unable to load recent tasks."
      );
    } finally {
      setTasksLoading(false);
    }
  };

  // Fetch the latest workspace activity (ADMIN can view all activity logs)
  const fetchRecentActivities = async (isRefresh = false) => {
    if (isRefresh) setActivitiesRefreshing(true);
    else setActivitiesLoading(true);

    setActivitiesError("");

    try {
      const response = await activityLogService.getAllActivities();
      const activities = getArrayPayload(response, [
        "activities",
        "activityLogs",
        "logs",
      ]);

      const latestActivities = [...activities]
        .sort(
          (a, b) =>
            new Date(b.createdAt || 0).getTime() -
            new Date(a.createdAt || 0).getTime()
        )
        .slice(0, 10);

      setRecentActivities(latestActivities);
    } catch (err) {
      setActivitiesError(
        err.response?.data?.message ||
          "Unable to load workspace activity."
      );
    } finally {
      setActivitiesLoading(false);
      setActivitiesRefreshing(false);
    }
  };

  // Load dashboard data when component opens
  useEffect(() => {
    fetchDashboard();
    fetchProjects();
    fetchRecentTasks();
    fetchRecentActivities();
  }, []);

  // Dashboard statistics cards
  const stats = [
    {
      title: "Total Projects",
      value: dashboardData?.totalProjects,
      description: "Projects in workspace",
      icon: FolderKanban,
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
      onClick: () => navigate("/projects"),
    },
    {
      title: "Total Tasks",
      value: dashboardData?.totalTasks,
      description: "Tasks across all projects",
      icon: CheckSquare,
      iconBg: "bg-sky-50",
      iconColor: "text-sky-600",
      onClick: () => navigate("/tasks"),
    },
    {
      title: "Total Users",
      value: dashboardData?.totalUsers,
      description: "Registered workspace users",
      icon: Users,
      iconBg: "bg-cyan-50",
      iconColor: "text-cyan-700",
      onClick: () => navigate("/team"),
    },
    {
      title: "Pending Tasks",
      value: dashboardData?.pendingTasks,
      description: "Tasks waiting to start",
      icon: Clock,
      iconBg: "bg-amber-50",
      iconColor: "text-amber-600",
      onClick: () => navigate("/tasks?status=TODO"),
    },
    {
      title: "Completed Tasks",
      value: dashboardData?.completedTasks,
      description: "Successfully completed",
      icon: CheckCircle,
      iconBg: "bg-emerald-50",
      iconColor: "text-emerald-600",
      onClick: () => navigate("/tasks?status=COMPLETED"),
    },
    {
      title: "In Progress",
      value: dashboardData?.inProgressTasks,
      description: "Currently being worked on",
      icon: Activity,
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
      onClick: () => navigate("/tasks?status=IN_PROGRESS"),
    },
    {
      title: "High Priority",
      value: dashboardData?.highPriorityTasks,
      description: "High-priority tasks",
      icon: AlertTriangle,
      iconBg: "bg-orange-50",
      iconColor: "text-orange-600",
      onClick: () => navigate("/tasks?priority=HIGH"),
    },
    {
      title: "Overdue Tasks",
      value: dashboardData?.overdueTasks,
      description: "Tasks past their due date",
      icon: AlertTriangle,
      iconBg: "bg-rose-50",
      iconColor: "text-rose-600",
      onClick: () => navigate("/tasks?filter=overdue"),
    },
  ];

  // Task progress data
  const taskProgress = [
    {
      label: "Completed",
      value: dashboardData?.completedTasks || 0,
      color: "bg-emerald-500",
    },
    {
      label: "Pending",
      value: dashboardData?.pendingTasks || 0,
      color: "bg-orange-500",
    },
    {
      label: "In Progress",
      value: dashboardData?.inProgressTasks || 0,
      color: "bg-blue-500",
    },
  ];

  const totalTasks = dashboardData?.totalTasks || 0;

  // Project status styles
  const projectStatusStyles = {
    PLANNING: "bg-blue-50 text-blue-700",
    IN_PROGRESS: "bg-indigo-50 text-blue-700",
    COMPLETED: "bg-emerald-50 text-emerald-700",
    ON_HOLD: "bg-orange-50 text-orange-700",
  };

  // Task status styles
  const taskStatusStyles = {
    TODO: "bg-orange-50 text-orange-700",
    IN_PROGRESS: "bg-indigo-50 text-blue-700",
    COMPLETED: "bg-emerald-50 text-emerald-700",
  };

  // Task priority styles
  const priorityStyles = {
    LOW: "bg-slate-100 text-slate-600",
    MEDIUM: "bg-amber-50 text-amber-700",
    HIGH: "bg-rose-50 text-rose-700",
  };

  // Format dates
  const formatDate = (date) => {
    if (!date) return "Not specified";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="space-y-8">

      {/* Dashboard Heading */}
      <div>
        <h2 className="text-2xl font-extrabold text-slate-800">
          Admin Dashboard
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Here's an overview of your TaskFlow workspace.
        </p>
      </div>

      {/* Dashboard Error */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.title}
              onClick={stat.onClick}
              role={stat.onClick ? "button" : undefined}
              tabIndex={stat.onClick ? 0 : undefined}
              onKeyDown={(e) => {
                if (
                  stat.onClick &&
                  (e.key === "Enter" || e.key === " ")
                ) {
                  e.preventDefault();
                  stat.onClick();
                }
              }}
              className={`group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-900/5 sm:p-6 ${
                stat.onClick
                  ? "cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-300"
                  : ""
              }`}
            >
              <div className="flex items-start justify-between">
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-xl ${stat.iconBg} ${stat.iconColor} ring-1 ring-inset ring-black/[0.03]`}
                >
                  <Icon size={22} strokeWidth={2.1} />
                </div>

                <ArrowUpRight
                  size={19}
                  className="text-slate-300 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-blue-600"
                />
              </div>

              <p className="mt-5 text-sm font-semibold text-slate-500">
                {stat.title}
              </p>

              <h3 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
                {loading
                  ? "..."
                  : error
                  ? "—"
                  : stat.value ?? 0}
              </h3>

              <p className="mt-2 text-xs font-medium text-slate-400">
                {stat.description}
              </p>
            </div>
          );
        })}
      </div>

      {/* Overdue Tasks Section */}
      <section className="overflow-hidden rounded-2xl border border-rose-200/70 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-rose-100 bg-gradient-to-r from-rose-50/80 to-white px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
              <AlertTriangle size={21} strokeWidth={2} />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-bold tracking-tight text-slate-900">
                  Overdue Tasks
                </h3>
                <span className="inline-flex min-w-7 items-center justify-center rounded-full bg-rose-100 px-2.5 py-1 text-xs font-bold tabular-nums text-rose-700">
                  {dashboardData?.overdueTasks ?? overdueTasks.length}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-500">
                Tasks that have passed their due date and are not completed
              </p>
            </div>
          </div>

          <button
            onClick={() => navigate("/tasks?filter=overdue")}
            className="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-white px-4 py-2.5 text-sm font-semibold text-rose-700 shadow-sm transition hover:border-rose-300 hover:bg-rose-50 focus:outline-none focus:ring-2 focus:ring-rose-200"
          >
            View overdue tasks
            <ExternalLink size={15} />
          </button>
        </div>

        <div className="p-5 sm:p-6">
          {tasksLoading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
              <Loader2 size={17} className="animate-spin text-rose-500" />
              Loading overdue tasks...
            </div>
          ) : tasksError ? (
            <p className="rounded-xl border border-rose-100 bg-rose-50/70 p-4 text-sm text-rose-700">
              {tasksError}
            </p>
          ) : overdueTasks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-emerald-200 bg-emerald-50/40 px-4 py-9 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle size={25} />
              </div>
              <p className="mt-3 font-semibold text-slate-800">
                You're all caught up
              </p>
              <p className="mt-1 text-sm text-slate-500">
                There are no incomplete tasks past their due date.
              </p>
            </div>
          ) : (
            <div
              className="max-h-[330px] space-y-3 overflow-y-auto overscroll-contain pr-2"
              style={{
                scrollbarWidth: "thin",
                scrollbarColor: "rgba(148, 163, 184, 0.28) transparent",
              }}
            >
              {overdueTasks.map((task) => (
                <div
                  key={task.id}
                  className="group flex flex-col gap-4 rounded-xl border border-slate-200/80 bg-white p-4 transition hover:border-rose-200 hover:bg-rose-50/20 hover:shadow-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-100">
                      <AlertTriangle size={18} />
                    </div>

                    <div className="min-w-0">
                      <h4 className="truncate font-semibold text-slate-900">
                        {task.title}
                      </h4>

                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1.5">
                          <FolderKanban size={13} className="text-slate-400" />
                          {task.projectName || "No project"}
                        </span>

                        <span className="inline-flex items-center gap-1.5">
                          <User size={13} className="text-slate-400" />
                          {task.assignedToUserName || "Unassigned"}
                        </span>

                        <span className="inline-flex items-center gap-1.5 font-medium text-rose-600">
                          <CalendarDays size={13} />
                          Due {formatDate(task.dueDate)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 pl-[52px] sm:pl-0">
                    <span
                      className={`rounded-md px-2.5 py-1.5 text-[11px] font-bold tracking-wide ${
                        taskStatusStyles[task.status] ||
                        "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {task.status?.replaceAll("_", " ") || "UNKNOWN"}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[11px] font-bold tracking-wide ${
                        priorityStyles[task.priority] ||
                        "bg-slate-100 text-slate-600"
                      }`}
                    >
                      <Flag size={11} />
                      {task.priority || "NORMAL"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Task Completion Progress */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold tracking-tight text-slate-900">
              Task Completion Progress
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Workspace task status at a glance
            </p>
          </div>

          <div className="rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-600">
              Total tasks
            </p>
            <p className="mt-0.5 text-2xl font-bold tabular-nums text-slate-900">
              {loading ? "..." : totalTasks}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 py-5 text-sm text-slate-500">
            <Loader2 size={17} className="animate-spin text-blue-500" />
            Loading task progress...
          </div>
        ) : error ? (
          <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
            Task progress is currently unavailable.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {taskProgress.map((item) => {
              const percentage =
                totalTasks > 0
                  ? (item.value / totalTasks) * 100
                  : 0;

              const progressTone = {
                "Completed": {
                  dot: "bg-emerald-500",
                  track: "bg-emerald-500",
                  surface: "bg-emerald-50/50",
                  border: "border-emerald-100",
                },
                "Pending": {
                  dot: "bg-amber-500",
                  track: "bg-amber-500",
                  surface: "bg-amber-50/50",
                  border: "border-amber-100",
                },
                "In Progress": {
                  dot: "bg-blue-500",
                  track: "bg-blue-500",
                  surface: "bg-blue-50/50",
                  border: "border-blue-100",
                },
              }[item.label];

              return (
                <div
                  key={item.label}
                  className={`rounded-xl border ${progressTone.border} ${progressTone.surface} p-4`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700">
                      <span className={`h-2.5 w-2.5 rounded-full ${progressTone.dot}`} />
                      {item.label}
                    </span>
                    <span className="text-xs font-semibold tabular-nums text-slate-500">
                      {percentage.toFixed(1)}%
                    </span>
                  </div>

                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-2xl font-bold tracking-tight text-slate-900">
                      {item.value}
                    </span>
                    <span className="text-xs text-slate-500">
                      of {totalTasks} tasks
                    </span>
                  </div>

                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-white ring-1 ring-inset ring-slate-200/70">
                    <div
                      className={`h-full rounded-full ${progressTone.track} transition-all duration-700`}
                      style={{
                        width: `${Math.min(percentage, 100)}%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Recent workspace panels */}
      <div className="grid grid-cols-1 items-stretch gap-6 xl:grid-cols-3">
      {/* Recent Projects */}
      <div className="flex h-[680px] min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:shadow-md">

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-slate-800">
              Recent Projects
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Latest projects created in your workspace
            </p>
          </div>

          <button
            onClick={() => navigate("/projects")}
            className="flex items-center gap-2 rounded-xl bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-600 transition hover:bg-blue-100"
          >
            View All
            <ExternalLink size={15} />
          </button>
        </div>

        {projectsLoading ? (
          <p className="py-8 text-center text-sm text-slate-500">
            Loading projects...
          </p>
        ) : projectError ? (
          <p className="rounded-xl bg-red-50 p-4 text-sm text-red-600">
            {projectError}
          </p>
        ) : projects.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 py-10 text-center">
            <FolderKanban
              size={36}
              className="mx-auto text-slate-300"
            />

            <p className="mt-3 font-semibold text-slate-700">
              No projects yet
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Create your first project to see it here.
            </p>

            <button
              onClick={() => navigate("/projects")}
              className="mt-4 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              Explore Projects
            </button>
          </div>
        ) : (
          <div className="max-h-[360px] space-y-2.5 overflow-y-auto overscroll-contain pr-2" style={{ scrollbarWidth: "thin", scrollbarColor: "rgba(148, 163, 184, 0.35) transparent" }}>
            {projects.map((project) => (
              <div
                key={project.id}
                className="flex flex-col gap-4 rounded-xl border border-slate-100 p-4 transition hover:border-blue-200 hover:bg-blue-50/40 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <FolderKanban size={21} />
                  </div>

                  <div className="min-w-0">
                    <h4 className="font-bold text-slate-800">
                      {project.name}
                    </h4>

                    <p className="mt-1 line-clamp-2 text-sm text-slate-500">
                      {project.description ||
                        "No description provided"}
                    </p>

                    <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-400">
                      <span className="flex items-center gap-1">
                        <CalendarDays size={13} />
                        Start: {formatDate(project.startDate)}
                      </span>

                      <span className="flex items-center gap-1">
                        <Clock size={13} />
                        End: {formatDate(project.endDate)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center sm:justify-end">
                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                      projectStatusStyles[project.status] ||
                      "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {project.status?.replaceAll("_", " ") ||
                      "UNKNOWN"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Tasks */}
      <div className="flex h-[680px] min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:shadow-md">

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-slate-800">
              Recent Tasks
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Latest tasks created across your workspace
            </p>
          </div>

          <button
            onClick={() => navigate("/tasks")}
            className="flex items-center gap-2 rounded-xl bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-600 transition hover:bg-blue-100"
          >
            View All
            <ExternalLink size={15} />
          </button>
        </div>

        {tasksLoading ? (
          <p className="py-8 text-center text-sm text-slate-500">
            Loading recent tasks...
          </p>
        ) : tasksError ? (
          <p className="rounded-xl bg-red-50 p-4 text-sm text-red-600">
            {tasksError}
          </p>
        ) : recentTasks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 py-10 text-center">
            <ListTodo
              size={36}
              className="mx-auto text-slate-300"
            />

            <p className="mt-3 font-semibold text-slate-700">
              No tasks yet
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Create a task to see it displayed here.
            </p>

            <button
              onClick={() => navigate("/tasks")}
              className="mt-4 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              Explore Tasks
            </button>
          </div>
        ) : (
          <div className="max-h-[460px] space-y-2.5 overflow-y-auto overscroll-contain pr-2" style={{ scrollbarWidth: "thin", scrollbarColor: "rgba(148, 163, 184, 0.35) transparent" }}>
            {recentTasks.map((task) => (
              <div
                key={task.id}
                className="flex flex-col gap-4 rounded-xl border border-slate-100 p-4 transition hover:border-blue-200 hover:bg-blue-50/40 lg:flex-row lg:items-center lg:justify-between"
              >
                {/* Task Details */}
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                    <ListTodo size={21} />
                  </div>

                  <div className="min-w-0">
                    <h4 className="font-bold text-slate-800">
                      {task.title}
                    </h4>

                    <p className="mt-1 line-clamp-2 text-sm text-slate-500">
                      {task.description ||
                        "No description provided"}
                    </p>

                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-400">
                      <span className="flex items-center gap-1">
                        <FolderKanban size={13} />
                        {task.projectName || "No project"}
                      </span>

                      <span className="flex items-center gap-1">
                        <User size={13} />
                        {task.assignedToUserName || "Unassigned"}
                      </span>

                      <span className="flex items-center gap-1">
                        <CalendarDays size={13} />
                        Due: {formatDate(task.dueDate)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Task Status and Priority */}
                <div className="flex shrink-0 flex-wrap items-center gap-2 lg:justify-end">
                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                      taskStatusStyles[task.status] ||
                      "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {task.status?.replaceAll("_", " ") ||
                      "UNKNOWN"}
                  </span>

                  <span
                    className={`flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold ${
                      priorityStyles[task.priority] ||
                      "bg-slate-100 text-slate-600"
                    }`}
                  >
                    <Flag size={12} />
                    {task.priority || "NORMAL"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Workspace Activity */}
      <div className="flex h-[680px] min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:shadow-md">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Activity size={20} className="text-blue-600" />
              <h3 className="text-lg font-bold text-slate-800">
                Recent Workspace Activity
              </h3>
            </div>
            <p className="mt-1 text-sm text-slate-500">
              Latest actions performed across your workspace
            </p>
          </div>

          <div className="flex items-center gap-2">
            {!activitiesLoading && !activitiesError && (
              <span className="rounded-full bg-blue-100 px-3 py-1.5 text-xs font-semibold text-blue-700">
                {recentActivities.length} activities
              </span>
            )}
            <button
              type="button"
              onClick={() => fetchRecentActivities(true)}
              disabled={activitiesRefreshing || activitiesLoading}
              className="flex items-center gap-2 rounded-xl bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-600 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {activitiesRefreshing ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <RefreshCw size={16} />
              )}
              Refresh
            </button>
          </div>
        </div>

        {activitiesLoading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
            <Loader2 size={18} className="animate-spin text-blue-600" />
            Loading workspace activity...
          </div>
        ) : activitiesError ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
            <p>{activitiesError}</p>
            <button
              type="button"
              onClick={() => fetchRecentActivities(true)}
              className="mt-2 font-semibold underline"
            >
              Try again
            </button>
          </div>
        ) : recentActivities.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 py-10 text-center">
            <Activity size={34} className="mx-auto text-slate-300" />
            <p className="mt-3 font-semibold text-slate-700">
              No workspace activity yet
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Actions performed by your team will appear here.
            </p>
          </div>
        ) : (
          <div className="ml-3 max-h-[520px] flex-1 space-y-5 overflow-y-auto overscroll-contain border-l-2 border-blue-100 pl-6 pr-3 sm:ml-4 sm:pl-7" style={{ scrollbarWidth: "thin", scrollbarColor: "rgba(148, 163, 184, 0.35) transparent" }}>
            {recentActivities.map((item) => {
              const action = (item.action || "ACTIVITY").replaceAll("_", " ");
              const actionKey = (item.action || "").toUpperCase();
              const badgeStyle = actionKey.includes("DELETE")
                ? "bg-red-100 text-red-700"
                : actionKey.includes("STATUS")
                ? "bg-amber-100 text-amber-700"
                : actionKey.includes("CREATE") || actionKey.includes("ADD")
                ? "bg-emerald-100 text-emerald-700"
                : "bg-blue-100 text-blue-700";

              return (
                <div key={item.id} className="relative">
                  <div className="absolute -left-[39px] top-3 flex h-7 w-7 items-center justify-center rounded-full border border-blue-100 bg-white text-blue-600 shadow-sm sm:-left-[43px]">
                    <Clock size={15} />
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-blue-200 hover:shadow-sm sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                      <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${badgeStyle}`}>
                        {action}
                      </span>
                      <span className="text-xs text-slate-400">
                        {item.createdAt
                          ? new Date(item.createdAt).toLocaleString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "Date not available"}
                      </span>
                    </div>

                    <p className="mt-3 break-words text-sm leading-6 text-slate-700 sm:text-base">
                      {item.description || "An activity was recorded."}
                    </p>

                    <p className="mt-3 text-sm font-medium text-slate-500">
                      By {item.performedByName || "Unknown user"}
                    </p>

                    {(item.projectName || item.taskTitle) && (
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                        {item.projectName && (
                          <span className="flex items-center gap-1">
                            <FolderKanban size={13} />
                            {item.projectName}
                          </span>
                        )}
                        {item.taskTitle && (
                          <span className="flex items-center gap-1">
                            <ListTodo size={13} />
                            {item.taskTitle}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      </div>

      {/* Quick Actions */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5">
          <h3 className="text-lg font-bold text-slate-800">Quick Actions</h3>
          <p className="mt-1 text-sm text-slate-500">Quickly access the main areas of your workspace.</p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <button
            type="button"
            onClick={() => navigate("/projects")}
            className="group flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-blue-300 hover:bg-blue-50"
          >
            <span className="flex items-center gap-3">
              <span className="rounded-lg bg-blue-50 p-3 text-blue-600 transition group-hover:bg-blue-100">
                <FolderKanban size={20} />
              </span>
              <span>
                <span className="block font-semibold text-slate-800">Manage Projects</span>
                <span className="mt-1 block text-xs text-slate-500">View workspace projects</span>
              </span>
            </span>
            <ArrowUpRight size={18} className="shrink-0 text-slate-400 group-hover:text-blue-600" />
          </button>

          <button
            type="button"
            onClick={() => navigate("/team")}
            className="group flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-blue-300 hover:bg-blue-50"
          >
            <span className="flex items-center gap-3">
              <span className="rounded-lg bg-blue-50 p-3 text-blue-600 transition group-hover:bg-blue-100">
                <Users size={20} />
              </span>
              <span>
                <span className="block font-semibold text-slate-800">Manage Team</span>
                <span className="mt-1 block text-xs text-slate-500">View team members</span>
              </span>
            </span>
            <ArrowUpRight size={18} className="shrink-0 text-slate-400 group-hover:text-blue-600" />
          </button>

          <button
            type="button"
            onClick={() => navigate("/tasks")}
            className="group flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-blue-300 hover:bg-blue-50"
          >
            <span className="flex items-center gap-3">
              <span className="rounded-lg bg-blue-50 p-3 text-blue-600 transition group-hover:bg-blue-100">
                <CheckSquare size={20} />
              </span>
              <span>
                <span className="block font-semibold text-slate-800">View All Tasks</span>
                <span className="mt-1 block text-xs text-slate-500">Track task progress</span>
              </span>
            </span>
            <ArrowUpRight size={18} className="shrink-0 text-slate-400 group-hover:text-blue-600" />
          </button>

          <button
            type="button"
            onClick={() => navigate("/activity-logs")}
            className="group flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-blue-300 hover:bg-blue-50"
          >
            <span className="flex items-center gap-3">
              <span className="rounded-lg bg-blue-50 p-3 text-blue-600 transition group-hover:bg-blue-100">
                <Activity size={20} />
              </span>
              <span>
                <span className="block font-semibold text-slate-800">Activity Logs</span>
                <span className="mt-1 block text-xs text-slate-500">Review workspace history</span>
              </span>
            </span>
            <ArrowUpRight size={18} className="shrink-0 text-slate-400 group-hover:text-blue-600" />
          </button>
        </div>
      </div>

      {/* Workspace Overview and Quick Tips */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <h3 className="text-lg font-bold text-slate-800">
            Workspace Overview
          </h3>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Welcome to your TaskFlow admin workspace. Manage projects,
            monitor tasks, coordinate team members, and keep your work
            organized from one place.
          </p>

          <div className="mt-6 rounded-xl bg-indigo-50 p-5">
            <p className="font-semibold text-indigo-800">
              Keep your team moving forward!
            </p>

            <p className="mt-1 text-sm text-blue-600">
              Use the sidebar to manage your projects and workspace.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-bold text-slate-800">
            Quick Tips
          </h3>

          <ul className="mt-5 space-y-4 text-sm text-slate-600">
            <li className="flex gap-3">
              <CheckSquare
                size={18}
                className="shrink-0 text-blue-600"
              />
              Keep task statuses updated.
            </li>

            <li className="flex gap-3">
              <Users
                size={18}
                className="shrink-0 text-blue-600"
              />
              Coordinate with your team.
            </li>

            <li className="flex gap-3">
              <FolderKanban
                size={18}
                className="shrink-0 text-blue-600"
              />
              Track project progress regularly.
            </li>
          </ul>
        </div>

      </div>
    </div>
  );
}
