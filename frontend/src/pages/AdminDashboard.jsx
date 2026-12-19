
import { useCallback, useEffect, useMemo, useState } from "react";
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
  TrendingUp,
  ClipboardList,
  CircleAlert,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import dashboardService from "../services/dashboardService";
import projectService from "../services/projectService";
import taskService from "../services/taskService";
import activityLogService from "../services/activityLogService";

// ------------------------------------------
// Helper functions
// ------------------------------------------

const getArrayPayload = (payload, keys = []) => {
  if (Array.isArray(payload)) return payload;

  if (Array.isArray(payload?.data)) return payload.data;

  if (Array.isArray(payload?.content)) return payload.content;

  for (const key of keys) {
    if (Array.isArray(payload?.[key])) return payload[key];

    if (Array.isArray(payload?.data?.[key])) {
      return payload.data[key];
    }
  }

  return [];
};

const formatDate = (date) => {
  if (!date) return "Not specified";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not specified";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatDateTime = (date) => {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatStatus = (value) => {
  if (!value) return "Unknown";

  return String(value)
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
};

const getStatusStyle = (status) => {
  const styles = {
    PLANNING: "bg-blue-50 text-blue-700",
    IN_PROGRESS: "bg-sky-50 text-sky-700",
    COMPLETED: "bg-emerald-50 text-emerald-700",
    ON_HOLD: "bg-amber-50 text-amber-700",
    TODO: "bg-amber-50 text-amber-700",
  };

  return styles[status] || "bg-slate-100 text-slate-600";
};

const getPriorityStyle = (priority) => {
  const styles = {
    LOW: "bg-slate-100 text-slate-600",
    MEDIUM: "bg-amber-50 text-amber-700",
    HIGH: "bg-rose-50 text-rose-700",
  };

  return styles[priority] || "bg-slate-100 text-slate-600";
};

const getActivityStyle = (action) => {
  const key = String(action || "").toUpperCase();

  if (key.includes("DELETE") || key.includes("REMOVE")) {
    return "bg-rose-50 text-rose-700 border-rose-100";
  }

  if (key.includes("STATUS") || key.includes("UPDATE")) {
    return "bg-amber-50 text-amber-700 border-amber-100";
  }

  if (key.includes("CREATE") || key.includes("ADD")) {
    return "bg-emerald-50 text-emerald-700 border-emerald-100";
  }

  return "bg-blue-50 text-blue-700 border-blue-100";
};

// Group activities by month and week
const groupActivitiesByMonth = (activities) => {
  const monthGroups = {};

  activities.forEach((activity) => {
    const date = new Date(activity.createdAt);

    if (Number.isNaN(date.getTime())) {
      return;
    }

    const monthKey = `${date.getFullYear()}-${date.getMonth()}`;

    const monthName = date.toLocaleDateString("en-IN", {
      month: "long",
      year: "numeric",
    });

    const weekNumber = Math.ceil(date.getDate() / 7);
    const weekKey = `Week ${weekNumber}`;

    if (!monthGroups[monthKey]) {
      monthGroups[monthKey] = {
        monthName,
        weeks: {},
      };
    }

    if (!monthGroups[monthKey].weeks[weekKey]) {
      monthGroups[monthKey].weeks[weekKey] = [];
    }

    monthGroups[monthKey].weeks[weekKey].push(activity);
  });

  return Object.values(monthGroups);
};

// ------------------------------------------
// Reusable components
// ------------------------------------------

function SectionHeader({
  title,
  description,
  action,
  icon: Icon,
}) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div>
        <div className="flex items-center gap-2">
          {Icon && (
            <Icon size={19} className="text-blue-700" />
          )}

          <h3 className="text-lg font-bold text-slate-900">
            {title}
          </h3>
        </div>

        {description && (
          <p className="mt-1 text-sm text-slate-500">
            {description}
          </p>
        )}
      </div>

      {action}
    </div>
  );
}

function LoadingState({ message = "Loading..." }) {
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
      <Loader2
        size={18}
        className="animate-spin text-blue-600"
      />
      {message}
    </div>
  );
}

function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center">
      <Icon
        size={34}
        className="mx-auto text-slate-300"
      />

      <p className="mt-3 font-semibold text-slate-700">
        {title}
      </p>

      <p className="mt-1 text-sm text-slate-500">
        {description}
      </p>
    </div>
  );
}

function ErrorState({ message, onRetry }) {
  return (
    <div className="rounded-xl border border-rose-100 bg-rose-50 p-4">
      <p className="text-sm text-rose-700">{message}</p>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-2 text-sm font-semibold text-rose-700 underline"
        >
          Try again
        </button>
      )}
    </div>
  );
}

// ------------------------------------------
// Main Admin Dashboard
// ------------------------------------------

export default function AdminDashboard() {
  const navigate = useNavigate();

  // Dashboard data
  const [dashboardData, setDashboardData] = useState(null);

  const [projects, setProjects] = useState([]);
  const [recentTasks, setRecentTasks] = useState([]);
  const [overdueTasks, setOverdueTasks] = useState([]);
  const [recentActivities, setRecentActivities] = useState([]);

  // Loading states
  const [loading, setLoading] = useState(true);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [tasksLoading, setTasksLoading] = useState(true);
  const [activitiesLoading, setActivitiesLoading] = useState(true);

  const [activitiesRefreshing, setActivitiesRefreshing] =
    useState(false);

  // Error states
  const [error, setError] = useState("");
  const [projectError, setProjectError] = useState("");
  const [tasksError, setTasksError] = useState("");
  const [activitiesError, setActivitiesError] = useState("");

  // ----------------------------------------
  // Fetch dashboard statistics
  // ----------------------------------------

  const fetchDashboard = useCallback(async () => {
    setError("");

    try {
      const response =
        await dashboardService.getAdminDashboard();

      const data =
        response?.data ??
        response?.dashboard ??
        response;

      setDashboardData(data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load dashboard statistics."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // ----------------------------------------
  // Fetch recent projects
  // ----------------------------------------

  const fetchProjects = useCallback(async () => {
    setProjectError("");

    try {
      const response = await projectService.getAllProjects();

      const data = getArrayPayload(response, ["projects"]);

      const latestProjects = [...data]
        .sort(
          (a, b) =>
            new Date(b.createdAt || 0).getTime() -
            new Date(a.createdAt || 0).getTime()
        )
        .slice(0, 5);

      setProjects(latestProjects);
    } catch (err) {
      setProjectError(
        err.response?.data?.message ||
          "Unable to load recent projects."
      );
    } finally {
      setProjectsLoading(false);
    }
  }, []);

  // ----------------------------------------
  // Fetch recent and overdue tasks
  // ----------------------------------------

  const fetchTasks = useCallback(async () => {
    setTasksError("");

    try {
      const response = await taskService.getAllTasks();

      const data = getArrayPayload(response, ["tasks"]);

      const latestTasks = [...data]
        .sort(
          (a, b) =>
            new Date(b.createdAt || 0).getTime() -
            new Date(a.createdAt || 0).getTime()
        )
        .slice(0, 5);

      setRecentTasks(latestTasks);

      // Calculate today's local date
      const today = new Date();

      const todayString = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0"),
      ].join("-");

      // Find incomplete overdue tasks
      const overdue = data
        .filter((task) => {
          if (!task.dueDate) return false;

          const dueDate = String(task.dueDate).slice(0, 10);

          return (
            dueDate < todayString &&
            task.status !== "COMPLETED"
          );
        })
        .sort((a, b) =>
          String(a.dueDate).localeCompare(String(b.dueDate))
        )
        .slice(0, 5);

      setOverdueTasks(overdue);
    } catch (err) {
      setTasksError(
        err.response?.data?.message ||
          "Unable to load tasks."
      );
    } finally {
      setTasksLoading(false);
    }
  }, []);

  // ----------------------------------------
  // Fetch workspace activities
  // ----------------------------------------

  const fetchRecentActivities = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setActivitiesRefreshing(true);
      } else {
        setActivitiesLoading(true);
      }

      setActivitiesError("");

      try {
        const response =
          await activityLogService.getAllActivities();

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
    },
    []
  );

  // ----------------------------------------
  // Initial data loading
  // ----------------------------------------

  useEffect(() => {
    fetchDashboard();
    fetchProjects();
    fetchTasks();
    fetchRecentActivities();
  }, [
    fetchDashboard,
    fetchProjects,
    fetchTasks,
    fetchRecentActivities,
  ]);

  // ----------------------------------------
  // Statistics configuration
  // ----------------------------------------

  const stats = [
    {
      title: "Total Projects",
      value: dashboardData?.totalProjects,
      description: "Projects in workspace",
      icon: FolderKanban,
      iconStyle: "bg-blue-50 text-blue-700",
      path: "/projects",
    },
    {
      title: "Total Tasks",
      value: dashboardData?.totalTasks,
      description: "Across all projects",
      icon: CheckSquare,
      iconStyle: "bg-sky-50 text-sky-700",
      path: "/tasks",
    },
    {
      title: "Total Users",
      value: dashboardData?.totalUsers,
      description: "Registered users",
      icon: Users,
      iconStyle: "bg-indigo-50 text-indigo-700",
      path: "/team",
    },
    {
      title: "Pending Tasks",
      value: dashboardData?.pendingTasks,
      description: "Waiting to start",
      icon: Clock,
      iconStyle: "bg-amber-50 text-amber-700",
      path: "/tasks?status=TODO",
    },
    {
      title: "Completed Tasks",
      value: dashboardData?.completedTasks,
      description: "Successfully completed",
      icon: CheckCircle,
      iconStyle: "bg-emerald-50 text-emerald-700",
      path: "/tasks?status=COMPLETED",
    },
    {
      title: "In Progress",
      value: dashboardData?.inProgressTasks,
      description: "Currently being worked on",
      icon: Activity,
      iconStyle: "bg-cyan-50 text-cyan-700",
      path: "/tasks?status=IN_PROGRESS",
    },
    {
      title: "High Priority",
      value: dashboardData?.highPriorityTasks,
      description: "High-priority tasks",
      icon: Flag,
      iconStyle: "bg-orange-50 text-orange-700",
      path: "/tasks?priority=HIGH",
    },
    {
      title: "Overdue Tasks",
      value: dashboardData?.overdueTasks,
      description: "Past their due date",
      icon: AlertTriangle,
      iconStyle: "bg-rose-50 text-rose-700",
      path: "/tasks?filter=overdue",
    },
  ];

  // ----------------------------------------
  // Task progress
  // ----------------------------------------

  const totalTasks = Number(dashboardData?.totalTasks) || 0;

  const taskProgress = [
    {
      label: "Completed",
      value: Number(dashboardData?.completedTasks) || 0,
      color: "bg-emerald-500",
      light: "bg-emerald-50",
      text: "text-emerald-700",
    },
    {
      label: "Pending",
      value: Number(dashboardData?.pendingTasks) || 0,
      color: "bg-amber-500",
      light: "bg-amber-50",
      text: "text-amber-700",
    },
    {
      label: "In Progress",
      value: Number(dashboardData?.inProgressTasks) || 0,
      color: "bg-blue-600",
      light: "bg-blue-50",
      text: "text-blue-700",
    },
  ];

  // ----------------------------------------
  // Group activities by month and week
  // ----------------------------------------

  const activityGroups = useMemo(
    () => groupActivitiesByMonth(recentActivities),
    [recentActivities]
  );

  // ----------------------------------------
  // Render
  // ----------------------------------------

  return (
    <div className="space-y-7">

      {/* =====================================
          Dashboard heading
      ====================================== */}

      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-blue-600" />

            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">
              Administration
            </p>
          </div>

          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 md:text-3xl">
            Admin Dashboard
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Monitor your workspace and manage team performance.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            fetchDashboard();
            fetchProjects();
            fetchTasks();
            fetchRecentActivities(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
        >
          <RefreshCw size={16} />
          Refresh Dashboard
        </button>
      </section>

      {/* =====================================
          Dashboard error
      ====================================== */}

      {error && (
        <ErrorState
          message={error}
          onRetry={fetchDashboard}
        />
      )}

      {/* =====================================
          Statistics cards
      ====================================== */}

      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-800">
              Workspace Statistics
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              Overview of your organization's performance
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <button
                key={stat.title}
                type="button"
                onClick={() => navigate(stat.path)}
                className="group rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-950/5 focus:outline-none focus:ring-2 focus:ring-blue-300"
              >
                <div className="flex items-start justify-between">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.iconStyle}`}>
                    <Icon size={21} strokeWidth={2} />
                  </div>

                  <ArrowUpRight
                    size={18}
                    className="text-slate-300 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-blue-600"
                  />
                </div>

                <p className="mt-5 text-sm font-semibold text-slate-500">
                  {stat.title}
                </p>

                <h3 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
                  {loading
                    ? "..."
                    : error
                      ? "—"
                      : (Number(stat.value) || 0).toLocaleString("en-IN")}
                </h3>

                <p className="mt-2 text-xs text-slate-400">
                  {stat.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* =====================================
          Overdue tasks
      ====================================== */}

      <section className="overflow-hidden rounded-2xl border border-rose-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-rose-100 bg-rose-50/60 px-5 py-5 md:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
              <AlertTriangle size={21} />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-slate-900">
                  Overdue Tasks
                </h3>

                <span className="rounded-full bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-700">
                  {dashboardData?.overdueTasks ?? overdueTasks.length}
                </span>
              </div>

              <p className="mt-1 text-xs text-slate-500 md:text-sm">
                Incomplete tasks that have passed their due date
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate("/tasks?filter=overdue")}
            className="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-white px-4 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-100"
          >
            View All
            <ExternalLink size={14} />
          </button>
        </div>

        <div className="p-5 md:p-6">
          {tasksLoading ? (
            <LoadingState message="Loading overdue tasks..." />
          ) : tasksError ? (
            <ErrorState
              message={tasksError}
              onRetry={fetchTasks}
            />
          ) : overdueTasks.length === 0 ? (
            <EmptyState
              icon={CheckCircle}
              title="You're all caught up"
              description="There are no incomplete tasks past their due date."
            />
          ) : (
            <div className="space-y-3">
              {overdueTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 transition hover:border-rose-200 hover:bg-rose-50/30 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                      <CircleAlert size={19} />
                    </div>

                    <div className="min-w-0">
                      <h4 className="truncate font-bold text-slate-800">
                        {task.title || "Untitled task"}
                      </h4>

                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <FolderKanban size={13} />
                          {task.projectName || "No project"}
                        </span>

                        <span className="flex items-center gap-1">
                          <User size={13} />
                          {task.assignedToUserName || "Unassigned"}
                        </span>

                        <span className="flex items-center gap-1 font-medium text-rose-600">
                          <CalendarDays size={13} />
                          Due {formatDate(task.dueDate)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 pl-13 sm:pl-0">
                    <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${getStatusStyle(task.status)}`}>
                      {formatStatus(task.status)}
                    </span>

                    <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold ${getPriorityStyle(task.priority)}`}>
                      <Flag size={12} />
                      {formatStatus(task.priority)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* =====================================
          Task completion progress
      ====================================== */}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <TrendingUp size={20} className="text-blue-700" />

              <h3 className="text-lg font-bold text-slate-900">
                Task Completion Progress
              </h3>
            </div>

            <p className="mt-1 text-sm text-slate-500">
              Current status of tasks across your workspace
            </p>
          </div>

          <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-blue-600">
              Total Tasks
            </p>

            <p className="mt-0.5 text-2xl font-extrabold tabular-nums text-slate-900">
              {loading ? "..." : totalTasks}
            </p>
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading task progress..." />
        ) : error ? (
          <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
            Task progress is currently unavailable.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {taskProgress.map((item) => {
              const percentage =
                totalTasks > 0
                  ? Math.min((item.value / totalTasks) * 100, 100)
                  : 0;

              return (
                <div
                  key={item.label}
                  className="rounded-xl border border-slate-200 p-4 transition hover:border-blue-200"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                      <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />
                      {item.label}
                    </span>

                    <span className="text-xs font-bold text-slate-500">
                      {percentage.toFixed(1)}%
                    </span>
                  </div>

                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="text-3xl font-extrabold text-slate-900">
                      {item.value}
                    </span>

                    <span className="text-xs text-slate-400">
                      of {totalTasks} tasks
                    </span>
                  </div>

                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${item.color}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* =====================================
          Recent projects and tasks
      ====================================== */}

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">

        {/* Recent Projects */}
        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
          <SectionHeader
            title="Recent Projects"
            description="Latest projects created in your workspace"
            icon={FolderKanban}
            action={
              <button
                type="button"
                onClick={() => navigate("/projects")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
              >
                View All
                <ArrowUpRight size={14} />
              </button>
            }
          />

          {projectsLoading ? (
            <LoadingState message="Loading projects..." />
          ) : projectError ? (
            <ErrorState
              message={projectError}
              onRetry={fetchProjects}
            />
          ) : projects.length === 0 ? (
            <EmptyState
              icon={FolderKanban}
              title="No projects yet"
              description="Create your first project to see it here."
            />
          ) : (
            <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
              {projects.map((project) => (
                <div
                  key={project.id}
                  className="flex flex-col gap-3 rounded-xl border border-slate-100 p-4 transition hover:border-blue-200 hover:bg-blue-50/30 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                      <FolderKanban size={19} />
                    </div>

                    <div className="min-w-0">
                      <h4 className="truncate font-bold text-slate-800">
                        {project.name || "Untitled project"}
                      </h4>

                      <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">
                        {project.description || "No description provided"}
                      </p>

                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-400">
                        <span>
                          Start: {formatDate(project.startDate)}
                        </span>

                        <span>
                          End: {formatDate(project.endDate)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <span className={`w-fit shrink-0 rounded-full px-3 py-1.5 text-[10px] font-bold ${getStatusStyle(project.status)}`}>
                    {formatStatus(project.status)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Tasks */}
        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
          <SectionHeader
            title="Recent Tasks"
            description="Latest tasks created across your workspace"
            icon={ListTodo}
            action={
              <button
                type="button"
                onClick={() => navigate("/tasks")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
              >
                View All
                <ArrowUpRight size={14} />
              </button>
            }
          />

          {tasksLoading ? (
            <LoadingState message="Loading tasks..." />
          ) : tasksError ? (
            <ErrorState
              message={tasksError}
              onRetry={fetchTasks}
            />
          ) : recentTasks.length === 0 ? (
            <EmptyState
              icon={ListTodo}
              title="No tasks yet"
              description="Create a task to see it displayed here."
            />
          ) : (
            <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
              {recentTasks.map((task) => (
                <div
                  key={task.id}
                  className="rounded-xl border border-slate-100 p-4 transition hover:border-blue-200 hover:bg-blue-50/30"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                      <CheckSquare size={19} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <h4 className="break-words font-bold text-slate-800">
                        {task.title || "Untitled task"}
                      </h4>

                      <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">
                        {task.description || "No description provided"}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-[11px] text-slate-400">
                        <span className="flex items-center gap-1">
                          <FolderKanban size={12} />
                          {task.projectName || "No project"}
                        </span>

                        <span className="flex items-center gap-1">
                          <User size={12} />
                          {task.assignedToUserName || "Unassigned"}
                        </span>

                        <span className="flex items-center gap-1">
                          <CalendarDays size={12} />
                          {formatDate(task.dueDate)}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${getStatusStyle(task.status)}`}>
                          {formatStatus(task.status)}
                        </span>

                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${getPriorityStyle(task.priority)}`}>
                          <Flag size={10} />
                          {formatStatus(task.priority)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* =====================================
          Recent workspace activity
      ====================================== */}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
        <SectionHeader
          title="Recent Workspace Activity"
          description="Latest actions performed across your workspace"
          icon={Activity}
          action={
            <div className="flex items-center gap-2">
              {!activitiesLoading && !activitiesError && (
                <span className="hidden rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 sm:inline-flex">
                  {recentActivities.length} activities
                </span>
              )}

              <button
                type="button"
                onClick={() => fetchRecentActivities(true)}
                disabled={activitiesRefreshing || activitiesLoading}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-50"
              >
                {activitiesRefreshing ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <RefreshCw size={14} />
                )}

                Refresh
              </button>

              <button
                type="button"
                onClick={() => navigate("/activity-logs")}
                className="hidden items-center gap-1 rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-100 sm:inline-flex"
              >
                View All
                <ArrowUpRight size={14} />
              </button>
            </div>
          }
        />

        {activitiesLoading ? (
          <LoadingState message="Loading workspace activity..." />
        ) : activitiesError ? (
          <ErrorState
            message={activitiesError}
            onRetry={() => fetchRecentActivities(true)}
          />
        ) : recentActivities.length === 0 ? (
          <EmptyState
            icon={Activity}
            title="No workspace activity yet"
            description="Actions performed by your team will appear here."
          />
        ) : (
          <div className="space-y-7">
            {activityGroups.map((monthGroup) => (
              <div key={monthGroup.monthName}>
                {/* Month heading */}
                <div className="mb-4 flex items-center gap-3">
                  <div className="h-8 w-1 rounded-full bg-blue-600" />

                  <div>
                    <h4 className="font-bold text-slate-800">
                      {monthGroup.monthName}
                    </h4>

                    <p className="text-[10px] text-slate-400">
                      Workspace activity
                    </p>
                  </div>
                </div>

                <div className="space-y-5 pl-3">
                  {Object.entries(monthGroup.weeks).map(
                    ([weekName, activities]) => (
                      <div key={weekName}>
                        <div className="mb-3 flex items-center gap-2">
                          <span className="rounded-md bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-slate-600">
                            {weekName}
                          </span>

                          <span className="text-[10px] text-slate-400">
                            {activities.length}{" "}
                            {activities.length === 1
                              ? "activity"
                              : "activities"}
                          </span>
                        </div>

                        {/* Horizontal activity cards */}
                        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                          {activities.map((item) => {
                            const action = formatStatus(item.action);

                            return (
                              <article
                                key={item.id}
                                className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/60 p-4 transition hover:border-blue-200 hover:bg-white hover:shadow-sm"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${getActivityStyle(item.action)}`}>
                                    {action}
                                  </span>

                                  <span className="flex items-center gap-1 text-[10px] text-slate-400">
                                    <Clock size={11} />
                                    {formatDateTime(item.createdAt)}
                                  </span>
                                </div>

                                <p className="mt-3 break-words text-sm font-medium leading-6 text-slate-700">
                                  {item.description ||
                                    "An activity was recorded."}
                                </p>

                                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-3">
                                  <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                                    <User size={13} />
                                    {item.performedByName || "Unknown user"}
                                  </span>

                                  <div className="flex flex-wrap gap-2">
                                    {item.projectName && (
                                      <span className="flex items-center gap-1 text-[10px] text-slate-500">
                                        <FolderKanban size={11} />
                                        {item.projectName}
                                      </span>
                                    )}

                                    {item.taskTitle && (
                                      <span className="flex items-center gap-1 text-[10px] text-slate-500">
                                        <ListTodo size={11} />
                                        {item.taskTitle}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      </div>
                    )
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* =====================================
          Quick actions
      ====================================== */}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
        <SectionHeader
          title="Quick Actions"
          description="Quickly access the main areas of your workspace"
          icon={ClipboardList}
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              title: "Manage Projects",
              description: "View workspace projects",
              icon: FolderKanban,
              path: "/projects",
            },
            {
              title: "Manage Team",
              description: "View team members",
              icon: Users,
              path: "/team",
            },
            {
              title: "View All Tasks",
              description: "Track task progress",
              icon: CheckSquare,
              path: "/tasks",
            },
            {
              title: "Activity Logs",
              description: "Review workspace history",
              icon: Activity,
              path: "/activity-logs",
            },
          ].map((action) => {
            const Icon = action.icon;

            return (
              <button
                key={action.title}
                type="button"
                onClick={() => navigate(action.path)}
                className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 text-left transition hover:border-blue-200 hover:bg-blue-50/50"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 transition group-hover:bg-blue-100">
                    <Icon size={20} />
                  </span>

                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold text-slate-800">
                      {action.title}
                    </span>

                    <span className="mt-1 block text-[11px] text-slate-500">
                      {action.description}
                    </span>
                  </span>
                </span>

                <ArrowUpRight
                  size={17}
                  className="shrink-0 text-slate-300 transition group-hover:text-blue-600"
                />
              </button>
            );
          })}
        </div>
      </section>

      {/* =====================================
          Workspace overview
      ====================================== */}

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <div className="flex items-center gap-2">
            <FolderKanban size={20} className="text-blue-700" />

            <h3 className="text-lg font-bold text-slate-900">
              Workspace Overview
            </h3>
          </div>

          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-500">
            Welcome to your TaskFlow administration workspace.
            Manage projects, monitor tasks, coordinate team members,
            and keep your work organized from one place.
          </p>

          <div className="mt-6 rounded-xl border border-blue-100 bg-blue-50/70 p-5">
            <p className="font-bold text-blue-900">
              Keep your team moving forward
            </p>

            <p className="mt-1 text-sm leading-6 text-blue-700">
              Monitor task progress, review activity, and make sure
              your projects stay on track.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900">
            Quick Tips
          </h3>

          <ul className="mt-5 space-y-5">
            <li className="flex items-start gap-3">
              <CheckSquare
                size={18}
                className="mt-0.5 shrink-0 text-blue-700"
              />

              <span className="text-sm leading-5 text-slate-600">
                Keep task statuses updated.
              </span>
            </li>

            <li className="flex items-start gap-3">
              <Users
                size={18}
                className="mt-0.5 shrink-0 text-blue-700"
              />

              <span className="text-sm leading-5 text-slate-600">
                Coordinate regularly with your team.
              </span>
            </li>

            <li className="flex items-start gap-3">
              <FolderKanban
                size={18}
                className="mt-0.5 shrink-0 text-blue-700"
              />

              <span className="text-sm leading-5 text-slate-600">
                Track project progress regularly.
              </span>
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
}
