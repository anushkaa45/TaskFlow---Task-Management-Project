import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ListTodo,
  Plus,
  CalendarDays,
  UserRound,
  Flag,
  FolderKanban,
  X,
  LoaderCircle,
  ClipboardList,
  Pencil,
  Trash2,
  MoreVertical,
  Search,
  RefreshCw,
  CheckCircle2,
  Clock3,
  CircleDashed,
} from "lucide-react";

import taskService from "../services/taskService";
import projectService from "../services/projectService";
import userService from "../services/userService";
import { useAuth } from "../context/AuthContext";

const INITIAL_FORM = {
  title: "",
  description: "",
  status: "TODO",
  priority: "MEDIUM",
  dueDate: "",
  projectId: "",
  assignedToUserId: "",
};

const TASK_STATUSES = ["TODO", "IN_PROGRESS", "COMPLETED"];
const PRIORITIES = ["LOW", "MEDIUM", "HIGH"];

const STATUS_LABELS = {
  TODO: "To Do",
  IN_PROGRESS: "In Progress",
  COMPLETED: "Completed",
};

const STATUS_STYLES = {
  TODO: "border-slate-200 bg-slate-100 text-slate-700",
  IN_PROGRESS: "border-blue-200 bg-blue-50 text-blue-700",
  COMPLETED: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

const PRIORITY_STYLES = {
  LOW: "bg-slate-100 text-slate-600",
  MEDIUM: "bg-amber-50 text-amber-700",
  HIGH: "bg-rose-50 text-rose-700",
};

const INPUT_CLASS =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100";

function getLocalDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getErrorMessage(error, fallback) {
  return error?.response?.data?.message || error?.message || fallback;
}

function formatDate(value) {
  if (!value) return "Not specified";

  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function SummaryCard({ label, value, icon: Icon, iconClass }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconClass}`}>
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

function TaskBadge({ children, className = "" }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-bold ${className}`}>
      {children}
    </span>
  );
}

export default function Tasks() {
  const { user } = useAuth();
  const role = user?.role;
  const currentUserId = user?.id;
  const canManageTasks = role === "ADMIN" || role === "PROJECT_MANAGER";
  const isMember = role === "MEMBER";

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [formLoading, setFormLoading] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");

  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState("create");
  const [selectedTask, setSelectedTask] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await taskService.getAllTasks();
      setTasks(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load tasks."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      document
        .querySelectorAll("details.task-menu[open]")
        .forEach((menu) => {
          if (!menu.contains(event.target)) {
            menu.removeAttribute("open");
          }
        });
    };

    document.addEventListener("click", handleOutsideClick);
    return () => document.removeEventListener("click", handleOutsideClick);
  }, []);

  const summary = useMemo(
    () => ({
      total: tasks.length,
      todo: tasks.filter((task) => task.status === "TODO").length,
      inProgress: tasks.filter((task) => task.status === "IN_PROGRESS").length,
      completed: tasks.filter((task) => task.status === "COMPLETED").length,
    }),
    [tasks]
  );

  const filteredTasks = useMemo(() => {
    const query = search.trim().toLowerCase();

    return tasks.filter((task) => {
      const matchesSearch =
        !query ||
        task.title?.toLowerCase().includes(query) ||
        task.description?.toLowerCase().includes(query) ||
        task.projectName?.toLowerCase().includes(query) ||
        task.assignedToUserName?.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "ALL" || task.status === statusFilter;
      const matchesPriority =
        priorityFilter === "ALL" || task.priority === priorityFilter;

      return matchesSearch && matchesStatus && matchesPriority;
    });
  }, [tasks, search, statusFilter, priorityFilter]);

  const canUpdateStatus = (task) =>
    isMember && String(task.assignedToUserId) === String(currentUserId);

  const openCreateModal = async () => {
    setError("");
    setSuccess("");
    setFormData(INITIAL_FORM);
    setSelectedTask(null);
    setModalMode("create");
    setShowModal(true);

    try {
      const [projectData, userData] = await Promise.all([
        projectService.getAllProjects(),
        userService.getAllUsers(),
      ]);

      setProjects(Array.isArray(projectData) ? projectData : []);
      setUsers(Array.isArray(userData) ? userData : []);
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to load projects or users.")
      );
    }
  };

  const openEditModal = (task) => {
    setError("");
    setSuccess("");
    setSelectedTask(task);
    setModalMode("edit");

    setFormData({
      title: task.title || "",
      description: task.description || "",
      status: task.status || "TODO",
      priority: task.priority || "MEDIUM",
      dueDate: task.dueDate || "",
      projectId: String(task.projectId || ""),
      assignedToUserId: String(task.assignedToUserId || ""),
    });

    setShowModal(true);
  };

  const closeModal = () => {
    if (formLoading) return;
    setShowModal(false);
    setSelectedTask(null);
    setFormData(INITIAL_FORM);
    setError("");
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!isMember && formData.dueDate && formData.dueDate < getLocalDate()) {
      setError("Due date cannot be in the past.");
      return;
    }

    if (
      modalMode === "create" &&
      (!formData.projectId || !formData.assignedToUserId)
    ) {
      setError("Please select a project and assigned user.");
      return;
    }

    const payload = {
      title: formData.title.trim(),
      description: formData.description.trim(),
      status: formData.status,
      priority: formData.priority,
      dueDate: formData.dueDate,
    };

    try {
      setFormLoading(true);

      if (modalMode === "create") {
        await taskService.createTask({
          ...payload,
          projectId: Number(formData.projectId),
          assignedToUserId: Number(formData.assignedToUserId),
        });
        setSuccess("Task created successfully.");
      } else {
        await taskService.updateTask(selectedTask.id, payload);
        setSuccess(
          isMember
            ? "Task status updated successfully."
            : "Task updated successfully."
        );
      }

      setShowModal(false);
      setSelectedTask(null);
      setFormData(INITIAL_FORM);
      await fetchTasks();
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to save task. Please check your details.")
      );
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (task) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${task.title}"? This action cannot be undone.`
    );
    if (!confirmed) return;

    setError("");
    setSuccess("");
    setDeletingId(task.id);

    try {
      await taskService.deleteTask(task.id);
      setSuccess("Task deleted successfully.");
      await fetchTasks();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to delete task."));
    } finally {
      setDeletingId(null);
    }
  };

  const closeTaskMenu = (event) => {
    event.currentTarget.closest("details")?.removeAttribute("open");
  };

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
    setPriorityFilter("ALL");
  };

  return (
    <div className="space-y-7 pb-8">
      {/* Page heading */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-blue-700">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-700" />
            Work management
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            My Tasks
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            View, organize, and track tasks across your project workspace.
          </p>
        </div>

        {canManageTasks && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-200"
          >
            <Plus size={18} />
            Create Task
          </button>
        )}
      </section>

      {/* Summary */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Total Tasks"
          value={summary.total}
          icon={ClipboardList}
          iconClass="bg-blue-50 text-blue-700"
        />
        <SummaryCard
          label="To Do"
          value={summary.todo}
          icon={CircleDashed}
          iconClass="bg-slate-100 text-slate-600"
        />
        <SummaryCard
          label="In Progress"
          value={summary.inProgress}
          icon={Clock3}
          iconClass="bg-sky-50 text-sky-700"
        />
        <SummaryCard
          label="Completed"
          value={summary.completed}
          icon={CheckCircle2}
          iconClass="bg-emerald-50 text-emerald-700"
        />
      </section>

      {/* Feedback */}
      {success && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          <CheckCircle2 size={17} />
          {success}
          <button
            type="button"
            onClick={() => setSuccess("")}
            aria-label="Dismiss success message"
            className="ml-auto rounded-md p-1 hover:bg-emerald-100"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {error && !showModal && (
        <div role="alert" className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
            className="rounded-md p-1 hover:bg-red-100"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Search and filters */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search
              size={18}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search tasks, projects, or assignees..."
              aria-label="Search tasks"
              className={`${INPUT_CLASS} pl-11`}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter by task status"
            className={`${INPUT_CLASS} lg:w-48`}
          >
            <option value="ALL">All statuses</option>
            {TASK_STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(event) => setPriorityFilter(event.target.value)}
            aria-label="Filter by task priority"
            className={`${INPUT_CLASS} lg:w-44`}
          >
            <option value="ALL">All priorities</option>
            {PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {priority.charAt(0) + priority.slice(1).toLowerCase()}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={fetchTasks}
            disabled={loading}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <p className="text-xs text-slate-500">
            Showing{" "}
            <span className="font-semibold text-slate-800">{filteredTasks.length}</span>{" "}
            of <span className="font-semibold text-slate-800">{tasks.length}</span> tasks
          </p>
          {(search || statusFilter !== "ALL" || priorityFilter !== "ALL") && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-semibold text-blue-700 transition hover:text-blue-900"
            >
              Clear filters
            </button>
          )}
        </div>
      </section>

      {/* Task list */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">All Tasks</h2>
            <p className="mt-1 text-sm text-slate-500">
              Tasks available in your workspace.
            </p>
          </div>
          <span className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
            {filteredTasks.length} {filteredTasks.length === 1 ? "Task" : "Tasks"}
          </span>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
            <LoaderCircle size={26} className="mx-auto animate-spin text-blue-600" />
            <p className="mt-3 text-sm font-medium text-slate-600">Loading tasks...</p>
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-blue-200 bg-blue-50/40 px-6 py-14 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-blue-700 shadow-sm">
              <ListTodo size={27} />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">
              {tasks.length === 0 ? "No tasks available" : "No matching tasks"}
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              {tasks.length === 0
                ? "Tasks will appear here when they are created."
                : "Try changing your search or filters to find the task you need."}
            </p>
            {canManageTasks && tasks.length === 0 && (
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800"
              >
                <Plus size={17} />
                Create your first task
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredTasks.map((task) => (
              <article
                key={task.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-200 hover:shadow-md sm:p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-100">
                      <ListTodo size={20} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="break-words text-base font-bold text-slate-900">
                          {task.title || "Untitled task"}
                        </h3>
                        <TaskBadge
                          className={
                            STATUS_STYLES[task.status] ||
                            "border-slate-200 bg-slate-100 text-slate-600"
                          }
                        >
                          {STATUS_LABELS[task.status] ||
                            task.status?.replaceAll("_", " ") ||
                            "Unknown"}
                        </TaskBadge>
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${PRIORITY_STYLES[task.priority] || "bg-slate-100 text-slate-600"}`}>
                          <Flag size={11} />
                          {task.priority || "Not set"}
                        </span>
                      </div>

                      <p className="mt-2 whitespace-pre-line break-words text-sm leading-6 text-slate-500">
                        {task.description || "No description provided."}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1.5">
                          <FolderKanban size={14} className="text-blue-600" />
                          {task.projectName || "No project"}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <UserRound size={14} className="text-blue-600" />
                          {task.assignedToUserName || "Unassigned"}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays size={14} className="text-blue-600" />
                          Due {formatDate(task.dueDate)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {(canManageTasks || canUpdateStatus(task)) && (
                    <details className="task-menu group relative shrink-0">
                      <summary
                        title="Task options"
                        aria-label={`Options for ${task.title}`}
                        className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-blue-700 [&::-webkit-details-marker]:hidden"
                      >
                        <MoreVertical size={20} />
                      </summary>

                      <div className="absolute right-0 top-11 z-30 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
                        {canManageTasks && (
                          <button
                            type="button"
                            onClick={(event) => {
                              closeTaskMenu(event);
                              openEditModal(task);
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-blue-50 hover:text-blue-700"
                          >
                            <Pencil size={15} />
                            Edit Task
                          </button>
                        )}

                        {canUpdateStatus(task) && (
                          <button
                            type="button"
                            onClick={(event) => {
                              closeTaskMenu(event);
                              openEditModal(task);
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-blue-50 hover:text-blue-700"
                          >
                            <Pencil size={15} />
                            Update Status
                          </button>
                        )}

                        {canManageTasks && (
                          <>
                            <div className="my-1 border-t border-slate-100" />
                            <button
                              type="button"
                              onClick={(event) => {
                                closeTaskMenu(event);
                                handleDelete(task);
                              }}
                              disabled={deletingId === task.id}
                              className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                            >
                              {deletingId === task.id ? (
                                <LoaderCircle size={15} className="animate-spin" />
                              ) : (
                                <Trash2 size={15} />
                              )}
                              Delete Task
                            </button>
                          </>
                        )}
                      </div>
                    </details>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Create / edit modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/55 p-3 backdrop-blur-[2px] sm:p-5"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !formLoading) closeModal();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="task-modal-title"
            className="my-auto max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                  {modalMode === "create" ? (
                    <ClipboardList size={20} />
                  ) : (
                    <Pencil size={20} />
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-700">
                    Task workspace
                  </p>
                  <h2 id="task-modal-title" className="mt-1 text-lg font-bold text-slate-900">
                    {modalMode === "create"
                      ? "Create New Task"
                      : isMember
                        ? "Update Task Status"
                        : "Edit Task"}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={closeModal}
                disabled={formLoading}
                aria-label="Close modal"
                className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 px-5 py-5 sm:px-6">
              {error && (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              {(!isMember || modalMode === "create") && (
                <>
                  <div>
                    <label htmlFor="task-title" className="mb-2 block text-sm font-semibold text-slate-700">
                      Task Title
                    </label>
                    <input
                      id="task-title"
                      type="text"
                      name="title"
                      value={formData.title}
                      onChange={handleChange}
                      required
                      minLength={3}
                      maxLength={150}
                      placeholder="Enter task title"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label htmlFor="task-description" className="mb-2 block text-sm font-semibold text-slate-700">
                      Description
                    </label>
                    <textarea
                      id="task-description"
                      name="description"
                      value={formData.description}
                      onChange={handleChange}
                      required
                      rows={3}
                      placeholder="Describe the task..."
                      className={`${INPUT_CLASS} resize-y`}
                    />
                  </div>
                </>
              )}

              {modalMode === "create" && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="task-project" className="mb-2 block text-sm font-semibold text-slate-700">
                      Project
                    </label>
                    <select
                      id="task-project"
                      name="projectId"
                      value={formData.projectId}
                      onChange={handleChange}
                      required
                      className={INPUT_CLASS}
                    >
                      <option value="">Select project</option>
                      {projects.map((project) => (
                        <option key={project.id} value={project.id}>
                          {project.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="task-assignee" className="mb-2 block text-sm font-semibold text-slate-700">
                      Assign To
                    </label>
                    <select
                      id="task-assignee"
                      name="assignedToUserId"
                      value={formData.assignedToUserId}
                      onChange={handleChange}
                      required
                      className={INPUT_CLASS}
                    >
                      <option value="">Select user</option>
                      {users.map((person) => (
                        <option key={person.id} value={person.id}>
                          {person.name} ({person.role})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className={`grid gap-4 ${isMember ? "grid-cols-1" : "sm:grid-cols-2"}`}>
                <div>
                  <label htmlFor="task-status" className="mb-2 block text-sm font-semibold text-slate-700">
                    Status
                  </label>
                  <select
                    id="task-status"
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                    required
                    className={INPUT_CLASS}
                  >
                    <option value="TODO">To Do</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="COMPLETED">Completed</option>
                  </select>
                </div>

                {!isMember && (
                  <div>
                    <label htmlFor="task-priority" className="mb-2 block text-sm font-semibold text-slate-700">
                      Priority
                    </label>
                    <select
                      id="task-priority"
                      name="priority"
                      value={formData.priority}
                      onChange={handleChange}
                      required
                      className={INPUT_CLASS}
                    >
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                    </select>
                  </div>
                )}
              </div>

              {!isMember && (
                <div>
                  <label htmlFor="task-due-date" className="mb-2 block text-sm font-semibold text-slate-700">
                    Due Date
                  </label>
                  <input
                    id="task-due-date"
                    type="date"
                    name="dueDate"
                    value={formData.dueDate}
                    onChange={handleChange}
                    min={getLocalDate()}
                    required
                    className={INPUT_CLASS}
                  />
                </div>
              )}

              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={formLoading}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    formLoading ||
                    (modalMode === "create" &&
                      (projects.length === 0 || users.length === 0))
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {formLoading && <LoaderCircle size={17} className="animate-spin" />}
                  {formLoading
                    ? "Saving..."
                    : modalMode === "create"
                      ? "Create Task"
                      : isMember
                        ? "Update Status"
                        : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
