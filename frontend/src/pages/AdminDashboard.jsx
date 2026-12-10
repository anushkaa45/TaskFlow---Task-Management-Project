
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
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import dashboardService from "../services/dashboardService";
import projectService from "../services/projectService";
import taskService from "../services/taskService";

export default function AdminDashboard() {
  const navigate = useNavigate();

  // Dashboard states
  const [dashboardData, setDashboardData] = useState(null);
  const [projects, setProjects] = useState([]);
  const [recentTasks, setRecentTasks] = useState([]);
  const [overdueTasks, setOverdueTasks] = useState([]);

  const [loading, setLoading] = useState(true);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [tasksLoading, setTasksLoading] = useState(true);

  const [error, setError] = useState("");
  const [projectError, setProjectError] = useState("");
  const [tasksError, setTasksError] = useState("");

  // Fetch dashboard statistics
  const fetchDashboard = async () => {
    try {
      const data = await dashboardService.getAdminDashboard();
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
      const data = await projectService.getAllProjects();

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
      const data = await taskService.getAllTasks();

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

  // Load dashboard data when component opens
  useEffect(() => {
    fetchDashboard();
    fetchProjects();
    fetchRecentTasks();
  }, []);

  // Dashboard statistics cards
  const stats = [
    {
      title: "Total Projects",
      value: dashboardData?.totalProjects,
      description: "Projects in workspace",
      icon: FolderKanban,
      color: "from-indigo-500 to-blue-600",
    },
    {
      title: "Total Tasks",
      value: dashboardData?.totalTasks,
      description: "Tasks across all projects",
      icon: CheckSquare,
      color: "from-violet-500 to-purple-600",
    },
    {
      title: "Total Users",
      value: dashboardData?.totalUsers,
      description: "Registered workspace users",
      icon: Users,
      color: "from-cyan-500 to-blue-500",
    },
    {
      title: "Pending Tasks",
      value: dashboardData?.pendingTasks,
      description: "Tasks waiting to start",
      icon: Clock,
      color: "from-orange-500 to-amber-500",
    },
    {
      title: "Completed Tasks",
      value: dashboardData?.completedTasks,
      description: "Successfully completed",
      icon: CheckCircle,
      color: "from-emerald-500 to-green-600",
    },
    {
      title: "In Progress",
      value: dashboardData?.inProgressTasks,
      description: "Currently being worked on",
      icon: Activity,
      color: "from-sky-500 to-indigo-600",
    },
    {
      title: "High Priority",
      value: dashboardData?.highPriorityTasks,
      description: "High-priority tasks",
      icon: AlertTriangle,
      color: "from-rose-500 to-pink-600",
    },
    {
      title: "Overdue Tasks",
      value: dashboardData?.overdueTasks,
      description: "Tasks past their due date",
      icon: AlertTriangle,
      color: "from-red-500 to-rose-600",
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
      color: "bg-indigo-500",
    },
  ];

  const totalTasks = dashboardData?.totalTasks || 0;

  // Project status styles
  const projectStatusStyles = {
    PLANNING: "bg-blue-50 text-blue-700",
    IN_PROGRESS: "bg-indigo-50 text-indigo-700",
    COMPLETED: "bg-emerald-50 text-emerald-700",
    ON_HOLD: "bg-orange-50 text-orange-700",
  };

  // Task status styles
  const taskStatusStyles = {
    TODO: "bg-orange-50 text-orange-700",
    IN_PROGRESS: "bg-indigo-50 text-indigo-700",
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
              className={`rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg ${
                stat.onClick
                  ? "cursor-pointer hover:border-red-300 focus:outline-none focus:ring-2 focus:ring-red-200"
                  : ""
              }`}
            >
              <div className="flex items-center justify-between">
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${stat.color} text-white shadow-md`}
                >
                  <Icon size={23} />
                </div>

                <ArrowUpRight
                  size={20}
                  className="text-slate-400"
                />
              </div>

              <p className="mt-5 text-sm font-medium text-slate-500">
                {stat.title}
              </p>

              <h3 className="mt-1 text-3xl font-extrabold text-slate-800">
                {loading
                  ? "..."
                  : error
                  ? "—"
                  : stat.value ?? 0}
              </h3>

              <p className="mt-2 text-xs text-slate-400">
                {stat.description}
              </p>
            </div>
          );
        })}
      </div>

      {/* Overdue Tasks Section */}
      <div className="rounded-2xl border border-red-200 bg-white p-6 shadow-sm">

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <AlertTriangle size={20} className="text-red-600" />

              <h3 className="text-lg font-bold text-slate-800">
                Overdue Tasks
              </h3>

              <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-700">
                {dashboardData?.overdueTasks ?? overdueTasks.length}
              </span>
            </div>

            <p className="mt-1 text-sm text-slate-500">
              Tasks that have passed their due date and are not completed
            </p>
          </div>

          <button
            onClick={() => navigate("/tasks?filter=overdue")}
            className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-100"
          >
            View All
            <ExternalLink size={15} />
          </button>
        </div>

        {tasksLoading ? (
          <p className="py-8 text-center text-sm text-slate-500">
            Loading overdue tasks...
          </p>
        ) : tasksError ? (
          <p className="rounded-xl bg-red-50 p-4 text-sm text-red-600">
            {tasksError}
          </p>
        ) : overdueTasks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 py-8 text-center">
            <CheckCircle
              size={34}
              className="mx-auto text-emerald-500"
            />

            <p className="mt-3 font-semibold text-slate-700">
              No overdue tasks
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Great work! There are no pending tasks past their due date.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {overdueTasks.map((task) => (
              <div
                key={task.id}
                className="flex flex-col gap-4 rounded-xl border border-red-100 bg-red-50/40 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
                    <AlertTriangle size={20} />
                  </div>

                  <div className="min-w-0">
                    <h4 className="font-bold text-slate-800">
                      {task.title}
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

                      <span className="flex items-center gap-1 text-red-600">
                        <CalendarDays size={13} />
                        Due: {formatDate(task.dueDate)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                      taskStatusStyles[task.status] ||
                      "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {task.status?.replaceAll("_", " ") || "UNKNOWN"}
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

      {/* Task Completion Progress */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6">
          <h3 className="text-lg font-bold text-slate-800">
            Task Completion Progress
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            Overview of task status across your workspace
          </p>
        </div>

        {loading ? (
          <p className="text-sm text-slate-500">
            Loading task progress...
          </p>
        ) : error ? (
          <p className="text-sm text-slate-500">
            Task progress is unavailable.
          </p>
        ) : (
          taskProgress.map((item) => {
            const percentage =
              totalTasks > 0
                ? (item.value / totalTasks) * 100
                : 0;

            return (
              <div
                key={item.label}
                className="mb-6 last:mb-0"
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-700">
                    {item.label}
                  </span>

                  <span className="text-sm font-bold text-slate-800">
                    {item.value} ({percentage.toFixed(1)}%)
                  </span>
                </div>

                <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${item.color} transition-all duration-700`}
                    style={{
                      width: `${Math.min(percentage, 100)}%`,
                    }}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Recent Projects */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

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
            className="flex items-center gap-2 rounded-xl bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-100"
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
              className="mt-4 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              Explore Projects
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {projects.map((project) => (
              <div
                key={project.id}
                className="flex flex-col gap-4 rounded-xl border border-slate-100 p-4 transition hover:border-indigo-200 hover:bg-indigo-50/30 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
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
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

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
            className="flex items-center gap-2 rounded-xl bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-100"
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
              className="mt-4 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              Explore Tasks
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {recentTasks.map((task) => (
              <div
                key={task.id}
                className="flex flex-col gap-4 rounded-xl border border-slate-100 p-4 transition hover:border-indigo-200 hover:bg-indigo-50/30 lg:flex-row lg:items-center lg:justify-between"
              >
                {/* Task Details */}
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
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

            <p className="mt-1 text-sm text-indigo-600">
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
                className="shrink-0 text-indigo-600"
              />
              Keep task statuses updated.
            </li>

            <li className="flex gap-3">
              <Users
                size={18}
                className="shrink-0 text-indigo-600"
              />
              Coordinate with your team.
            </li>

            <li className="flex gap-3">
              <FolderKanban
                size={18}
                className="shrink-0 text-indigo-600"
              />
              Track project progress regularly.
            </li>
          </ul>
        </div>

      </div>
    </div>
  );
}
