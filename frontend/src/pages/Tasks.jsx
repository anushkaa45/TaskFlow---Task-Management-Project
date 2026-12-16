import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ListTodo,
  Plus,
  CalendarDays,
  User,
  Flag,
  FolderKanban,
  X,
  Loader2,
  ClipboardList,
  Pencil,
  Trash2,
  MoreVertical,
  MessageCircle,
  Send,
  History,
  Clock3,
  Search,
} from "lucide-react";

import taskService from "../services/taskService";
import projectService from "../services/projectService";
import projectMemberService from "../services/projectMemberService";
import commentService from "../services/commentService";
import activityLogService from "../services/activityLogService";
import { useAuth } from "../context/AuthContext";

const initialForm = {
  title: "",
  description: "",
  status: "TODO",
  priority: "MEDIUM",
  dueDate: "",
  projectId: "",
  assignedToUserId: "",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

const getLocalDate = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const formatStatusLabel = (status) => {
  const labels = {
    TODO: "To Do",
    IN_PROGRESS: "In Progress",
    COMPLETED: "Completed",
  };

  return labels[status] || status?.replaceAll("_", " ") || "Unknown";
};

const formatActivityDescription = (description) => {
  if (!description) return "";

  return description.replace(
    /from (TODO|IN_PROGRESS|COMPLETED) to (TODO|IN_PROGRESS|COMPLETED)/g,
    (_, previousStatus, newStatus) =>
      `from ${formatStatusLabel(previousStatus)} to ${formatStatusLabel(newStatus)}`
  );
};

export default function Tasks() {
  const { user } = useAuth();

  const [searchParams, setSearchParams] = useSearchParams();
  const overdueOnly = searchParams.get("filter") === "overdue";

  const role = user?.role;
  const currentUserId = user?.id;

  const canManageTasks =
    role === "ADMIN" || role === "PROJECT_MANAGER";

  const isMember = role === "MEMBER";

  const [tasks, setTasks] = useState([]);

  // Task search and filters
  const [searchTerm, setSearchTerm] = useState("");
  // URL query parameters are the single source of truth for task filters.
  // This keeps dashboard-card navigation and browser back/forward in sync.
  const statusFilter = searchParams.get("status") || "ALL";
  const priorityFilter = searchParams.get("priority") || "ALL";

  const updateTaskFilter = (key, value) => {
    const nextParams = new URLSearchParams(searchParams);
    if (!value || value === "ALL") nextParams.delete(key);
    else nextParams.set(key, value);
    setSearchParams(nextParams);
  };
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("NEWEST");
  const [projects, setProjects] = useState([]);
  const [projectMembers, setProjectMembers] = useState([]);
  const [membersLoading, setMembersLoading] = useState(false);

  const [loading, setLoading] = useState(true);
  const [formLoading, setFormLoading] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState("create");
  const [selectedTask, setSelectedTask] = useState(null);

  // Read-only task details popup for overdue tasks.
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [detailsTask, setDetailsTask] = useState(null);

  const openDetailsModal = (task) => {
    setDetailsTask(task);
    setShowDetailsModal(true);
  };

  const closeDetailsModal = () => {
    setShowDetailsModal(false);
    setDetailsTask(null);
  };

  const [formData, setFormData] = useState(initialForm);

  // Task comments
  const [expandedCommentsTaskId, setExpandedCommentsTaskId] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [commentError, setCommentError] = useState("");
  const [commentActionLoading, setCommentActionLoading] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingCommentText, setEditingCommentText] = useState("");

  // Task activity timeline
  const [expandedActivityTaskId, setExpandedActivityTaskId] = useState(null);
  const [taskActivities, setTaskActivities] = useState([]);
  const [activitiesLoading, setActivitiesLoading] = useState(false);
  const [activityError, setActivityError] = useState("");

  // Detect clicks outside the currently open comments panel.
  const commentsContainerRef = useRef(null);

  // Load only members belonging to the selected project.
  useEffect(() => {
    if (!showModal || !formData.projectId) {
      setProjectMembers([]);
      setMembersLoading(false);
      return;
    }

    let cancelled = false;

    const loadProjectMembers = async () => {
      setMembersLoading(true);
      setError("");

      try {
        const data = await projectMemberService.getProjectMembers(
          formData.projectId
        );

        if (!cancelled) {
          setProjectMembers(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (!cancelled) {
          setProjectMembers([]);
          setError(
            err.response?.data?.message ||
              "Unable to load members for this project."
          );
        }
      } finally {
        if (!cancelled) setMembersLoading(false);
      }
    };

    loadProjectMembers();

    return () => {
      cancelled = true;
    };
  }, [showModal, formData.projectId]);

  // Fetch tasks
  const fetchTasks = async () => {
    try {
      setError("");

      const data = await taskService.getAllTasks();

      setTasks(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load tasks."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  // Close the comments panel when the user clicks outside it.
  useEffect(() => {
    if (expandedCommentsTaskId === null) return;

    const handleCommentsOutsideClick = (event) => {
      if (
        commentsContainerRef.current &&
        !commentsContainerRef.current.contains(event.target)
      ) {
        setExpandedCommentsTaskId(null);
        setComments([]);
        setCommentText("");
        setCommentError("");
        setEditingCommentId(null);
        setEditingCommentText("");
      }
    };

    document.addEventListener("pointerdown", handleCommentsOutsideClick);

    return () => {
      document.removeEventListener("pointerdown", handleCommentsOutsideClick);
    };
  }, [expandedCommentsTaskId]);

  // Close any open task menu when the user clicks outside it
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

    return () => {
      document.removeEventListener("click", handleOutsideClick);
    };
  }, []);

  // Open Create Task modal
  const openCreateModal = async () => {
    setError("");
    setSuccess("");
    setFormData(initialForm);
    setSelectedTask(null);
    setModalMode("create");
    setShowModal(true);

    setProjectMembers([]);

    try {
      const projectData = await projectService.getAllProjects();
      setProjects(Array.isArray(projectData) ? projectData : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load projects."
      );
    }
  };

  // Open Edit Task modal and load the selected project's members
  const openEditModal = async (task) => {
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

    setProjectMembers([]);
    setShowModal(true);
  };

  // Close modal
  const closeModal = () => {
    if (formLoading) return;

    setShowModal(false);
    setSelectedTask(null);
    setFormData(initialForm);
    setProjectMembers([]);
    setError("");
  };

  // Handle form changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
      ...(name === "projectId" ? { assignedToUserId: "" } : {}),
    }));
  };

  // Create or update task
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (formData.dueDate < getLocalDate()) {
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

    if (
      modalMode === "edit" &&
      canManageTasks &&
      !formData.assignedToUserId
    ) {
      setError("Please select an assigned user.");
      return;
    }

    const selectedMemberBelongsToProject = projectMembers.some(
      (member) => String(member.id) === String(formData.assignedToUserId)
    );

    if (
      (modalMode === "create" || (modalMode === "edit" && canManageTasks)) &&
      !selectedMemberBelongsToProject
    ) {
      setError("Please assign this task to a member of the selected project.");
      return;
    }

    const payload = {
      title: formData.title.trim(),
      description: formData.description.trim(),
      status: formData.status,
      priority: formData.priority,
      dueDate: formData.dueDate,
    };

    if (modalMode === "edit" && canManageTasks) {
      payload.assignedToUserId = Number(formData.assignedToUserId);
    }

    try {
      setFormLoading(true);

      if (modalMode === "create") {
        await taskService.createTask({
          ...payload,
          projectId: Number(formData.projectId),
          assignedToUserId: Number(formData.assignedToUserId),
        });

        setSuccess("Task created successfully!");
      } else {
        await taskService.updateTask(
          selectedTask.id,
          payload
        );

        setSuccess(
          isMember
            ? "Task status updated successfully!"
            : "Task updated successfully!"
        );
      }

      setShowModal(false);
      setSelectedTask(null);
      setFormData(initialForm);

      await fetchTasks();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to save task. Please check your details."
      );
    } finally {
      setFormLoading(false);
    }
  };

  // Delete task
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

      setSuccess("Task deleted successfully!");

      await fetchTasks();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to delete task."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (date) => {
    if (!date) return "Not specified";

    return new Date(`${date}T00:00:00`).toLocaleDateString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }
    );
  };

  const statusStyles = {
    TODO: "bg-orange-50 text-orange-700",
    IN_PROGRESS: "bg-blue-50 text-blue-700",
    COMPLETED: "bg-emerald-50 text-emerald-700",
  };

  const priorityStyles = {
    LOW: "bg-slate-100 text-slate-600",
    MEDIUM: "bg-amber-50 text-amber-700",
    HIGH: "bg-rose-50 text-rose-700",
  };

  // Members can update only their assigned tasks
  const canUpdateStatus = (task) =>
    isMember &&
    String(task.assignedToUserId) === String(currentUserId);

  // Close the three-dot menu after selecting an action
  const closeTaskMenu = (e) => {
    e.currentTarget.closest("details")?.removeAttribute("open");
  };

  // Format activity date and time.
  const formatActivityDate = (date) => {
    if (!date) return "";

    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) return "";

    return parsedDate.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Load activity records belonging to a task.
  const loadTaskActivities = async (taskId) => {
    setActivitiesLoading(true);
    setActivityError("");

    try {
      const data = await activityLogService.getTaskActivities(taskId);
      setTaskActivities(Array.isArray(data) ? data : []);
    } catch (err) {
      setTaskActivities([]);
      setActivityError(
        err.response?.data?.message || "Unable to load task activity."
      );
    } finally {
      setActivitiesLoading(false);
    }
  };

  // Open or close the activity timeline for a task.
  const toggleTaskActivities = async (taskId) => {
    if (expandedActivityTaskId === taskId) {
      setExpandedActivityTaskId(null);
      setTaskActivities([]);
      setActivityError("");
      return;
    }

    setExpandedActivityTaskId(taskId);
    setTaskActivities([]);
    setActivityError("");
    await loadTaskActivities(taskId);
  };

  const getActivityStyle = (action) => {
    if (action?.includes("DELETED")) {
      return "bg-red-100 text-red-600";
    }
    if (action?.includes("COMPLETED")) {
      return "bg-emerald-100 text-emerald-600";
    }
    if (action?.includes("ASSIGNED")) {
      return "bg-sky-100 text-sky-600";
    }
    if (action?.includes("STATUS")) {
      return "bg-amber-100 text-amber-600";
    }
    return "bg-blue-100 text-blue-600";
  };

  // Format comment date and time.
  const formatCommentDate = (date) => {
    if (!date) return "";

    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) return "";

    return parsedDate.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Load comments belonging to a task.
  const loadTaskComments = async (taskId) => {
    setCommentsLoading(true);
    setCommentError("");

    try {
      const data = await commentService.getCommentsByTask(taskId);
      setComments(Array.isArray(data) ? data : []);
    } catch (err) {
      setComments([]);
      setCommentError(
        err.response?.data?.message || "Unable to load comments."
      );
    } finally {
      setCommentsLoading(false);
    }
  };

  // Open or close the discussion panel for a task.
  const toggleTaskComments = async (taskId) => {
    if (expandedCommentsTaskId === taskId) {
      setExpandedCommentsTaskId(null);
      setComments([]);
      setCommentText("");
      setCommentError("");
      setEditingCommentId(null);
      setEditingCommentText("");
      return;
    }

    setExpandedCommentsTaskId(taskId);
    setComments([]);
    setCommentText("");
    setCommentError("");
    setEditingCommentId(null);
    setEditingCommentText("");

    await loadTaskComments(taskId);
  };

  // Add a comment.
  const handleAddComment = async (taskId) => {
    if (!commentText.trim()) {
      setCommentError("Please enter a comment.");
      return;
    }

    setCommentActionLoading(true);
    setCommentError("");

    try {
      await commentService.addComment({
        taskId: Number(taskId),
        content: commentText.trim(),
      });

      setCommentText("");
      await loadTaskComments(taskId);
    } catch (err) {
      setCommentError(
        err.response?.data?.message || "Unable to add comment."
      );
    } finally {
      setCommentActionLoading(false);
    }
  };

  // Begin editing a comment.
  const startEditComment = (comment) => {
    setEditingCommentId(comment.id);
    setEditingCommentText(comment.content || "");
    setCommentError("");
  };

  // Cancel comment editing.
  const cancelEditComment = () => {
    setEditingCommentId(null);
    setEditingCommentText("");
    setCommentError("");
  };

  // Save an edited comment.
  const handleUpdateComment = async (commentId) => {
    if (!editingCommentText.trim()) {
      setCommentError("Comment cannot be empty.");
      return;
    }

    setCommentActionLoading(true);
    setCommentError("");

    try {
      await commentService.updateComment(
        commentId,
        editingCommentText.trim()
      );

      setEditingCommentId(null);
      setEditingCommentText("");
      await loadTaskComments(expandedCommentsTaskId);
    } catch (err) {
      setCommentError(
        err.response?.data?.message || "Unable to update comment."
      );
    } finally {
      setCommentActionLoading(false);
    }
  };

  // Delete a comment.
  const handleDeleteComment = async (commentId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this comment?"
    );

    if (!confirmed) return;

    setCommentActionLoading(true);
    setCommentError("");

    try {
      await commentService.deleteComment(commentId);
      if (editingCommentId === commentId) {
        setEditingCommentId(null);
        setEditingCommentText("");
      }
      await loadTaskComments(expandedCommentsTaskId);
    } catch (err) {
      setCommentError(
        err.response?.data?.message || "Unable to delete comment."
      );
    } finally {
      setCommentActionLoading(false);
    }
  };

  // Apply search, filters, and sorting without changing the original tasks.
  const projectOptions = [
    ...new Map(
      tasks.map((task) => [
        String(task.projectId ?? task.projectName ?? ""),
        {
          id: String(task.projectId ?? task.projectName ?? ""),
          name: task.projectName || "Unnamed project",
        },
      ])
    ).values(),
  ].filter((project) => project.id);

  const filteredTasks = tasks
    .filter((task) => {
      const search = searchTerm.trim().toLowerCase();

      const matchesSearch =
        !search ||
        [
          task.title,
          task.description,
          task.projectName,
          task.assignedToUserName,
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(search));

      const taskStatus = String(task.status || "").trim().toUpperCase();
      const taskPriority = String(task.priority || "").trim().toUpperCase();

      const matchesStatus =
        statusFilter === "ALL" || taskStatus === statusFilter;

      const matchesPriority =
        priorityFilter === "ALL" || taskPriority === priorityFilter;

      const taskProjectId = String(task.projectId ?? task.projectName ?? "");
      const matchesProject =
        projectFilter === "ALL" || taskProjectId === projectFilter;

      // Show only overdue tasks when the URL contains filter=overdue.
      const matchesOverdue =
        !overdueOnly ||
        (task.dueDate &&
          task.dueDate < getLocalDate() &&
          task.status !== "COMPLETED");

      return (
        matchesSearch &&
        matchesStatus &&
        matchesPriority &&
        matchesProject &&
        matchesOverdue
      );
    })
    .sort((a, b) => {
      if (sortBy === "DUE_DATE") {
        const dateA = a.dueDate
          ? new Date(`${a.dueDate}T00:00:00`).getTime()
          : Infinity;
        const dateB = b.dueDate
          ? new Date(`${b.dueDate}T00:00:00`).getTime()
          : Infinity;
        return dateA - dateB;
      }

      const createdA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const createdB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return createdB - createdA;
    });

  const clearTaskFilters = () => {
    setSearchTerm("");
    setProjectFilter("ALL");
    setSortBy("NEWEST");
    setSearchParams({});
  };

  return (
    <div className="space-y-6">

      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-800">
            My Tasks
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            View and manage your workspace tasks.
          </p>
        </div>

        {canManageTasks && (
          <button
            onClick={openCreateModal}
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-200 transition hover:bg-blue-700"
          >
            <Plus size={18} />
            Create Task
          </button>
        )}
      </div>

      {/* Success Message */}
      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">
          {success}
        </div>
      )}

      {/* Error Message */}
      {error && !showModal && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Tasks Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_30px_rgba(15,23,42,0.045)] sm:p-6">

        <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <ListTodo size={22} />
          </div>

          <div>
            <h2 className="font-bold text-slate-800">
              {overdueOnly ? "Overdue Tasks" : "All Tasks"}
            </h2>

            <p className="text-sm text-slate-500">
              {filteredTasks.length} of {tasks.length} tasks shown
            </p>
          </div>
        </div>

        {/* Search and advanced task filters */}
        <div className="mb-6 space-y-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 sm:p-5">
          <div className="relative">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by task title, description, project, or assignee..."
              className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <select
              value={statusFilter}
              onChange={(e) => updateTaskFilter("status", e.target.value)}
              className={inputClass}
              aria-label="Filter tasks by status"
            >
              <option value="ALL">All statuses</option>
              <option value="TODO">To Do</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => updateTaskFilter("priority", e.target.value)}
              className={inputClass}
              aria-label="Filter tasks by priority"
            >
              <option value="ALL">All priorities</option>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
            </select>

            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className={inputClass}
              aria-label="Filter tasks by project"
            >
              <option value="ALL">All projects</option>
              {projectOptions.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className={inputClass}
              aria-label="Sort tasks"
            >
              <option value="NEWEST">Newest first</option>
              <option value="DUE_DATE">Due date (earliest first)</option>
            </select>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={clearTaskFilters}
              disabled={
                !searchTerm &&
                statusFilter === "ALL" &&
                priorityFilter === "ALL" &&
                projectFilter === "ALL" &&
                sortBy === "NEWEST" &&
                !overdueOnly
              }
              className="rounded-lg px-3 py-2 text-sm font-semibold text-blue-600 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-transparent"
            >
              Clear filters
            </button>
          </div>
        </div>

        {loading ? (
          <p className="py-10 text-center text-slate-500">
            Loading tasks...
          </p>
        ) : tasks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 py-12 text-center">
            <ListTodo
              size={38}
              className="mx-auto text-slate-300"
            />

            <h3 className="mt-3 font-bold text-slate-700">
              No tasks available
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Tasks will appear here when they are created.
            </p>

            {canManageTasks && (
              <button
                onClick={openCreateModal}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <Plus size={16} />
                Create Task
              </button>
            )}
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 py-12 text-center">
            <Search size={34} className="mx-auto text-slate-300" />
            <h3 className="mt-3 font-bold text-slate-700">
              {overdueOnly ? "No overdue tasks" : "No matching tasks"}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {overdueOnly
                ? "There are currently no overdue and incomplete tasks."
                : "Try changing your search or filters."}
            </p>
            <button
              type="button"
              onClick={clearTaskFilters}
              className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="space-y-3">

            {filteredTasks.map((task) => (
              <div
                key={task.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.035)] transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-[0_10px_24px_rgba(37,99,235,0.07)] sm:p-5"
              >
                <div className="flex items-start justify-between gap-3">

                  {/* Task details */}
                  <div className="flex min-w-0 items-start gap-3">

                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100">
                      <ListTodo size={20} />
                    </div>

                    <div className="min-w-0">

                      {/* Title and badges */}
                      <div className="flex flex-wrap items-center gap-2">
                        {overdueOnly ? (
                          <button
                            type="button"
                            onClick={() => openDetailsModal(task)}
                            className="rounded text-left font-bold text-blue-700 hover:underline focus:outline-none focus:ring-2 focus:ring-blue-300"
                            aria-label={`View details for ${task.title}`}
                          >
                            {task.title}
                          </button>
                        ) : (
                          <h3 className="font-bold text-slate-800">
                            {task.title}
                          </h3>
                        )}

                        <span
                          className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                            statusStyles[task.status] ||
                            "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {formatStatusLabel(task.status)}
                        </span>

                        <span
                          className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                            priorityStyles[task.priority] ||
                            "bg-slate-100 text-slate-600"
                          }`}
                        >
                          <Flag size={11} />
                          {task.priority || "NORMAL"}
                        </span>
                      </div>

                      <p className="mt-2 text-sm text-slate-500">
                        {task.description || "No description"}
                      </p>

                      {/* Project, user and due date */}
                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-400">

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

                  {/* Three-dot actions menu */}
                  {(canManageTasks || canUpdateStatus(task)) && (
                    <details className="task-menu group relative shrink-0">
                      <summary
                        title="Task options"
                        className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-blue-600 [&::-webkit-details-marker]:hidden"
                      >
                        <MoreVertical size={20} />
                      </summary>

                      <div className="absolute right-0 top-11 z-30 w-44 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">

                        {canManageTasks && (
                          <button
                            onClick={(e) => {
                              closeTaskMenu(e);
                              openEditModal(task);
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-blue-50 hover:text-blue-600"
                          >
                            <Pencil size={15} />
                            Edit Task
                          </button>
                        )}

                        {canUpdateStatus(task) && (
                          <button
                            onClick={(e) => {
                              closeTaskMenu(e);
                              openEditModal(task);
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-blue-50 hover:text-blue-600"
                          >
                            <Pencil size={15} />
                            Update Status
                          </button>
                        )}

                        {canManageTasks && (
                          <>
                            <div className="my-1 border-t border-slate-100" />

                            <button
                              onClick={(e) => {
                                closeTaskMenu(e);
                                handleDelete(task);
                              }}
                              disabled={deletingId === task.id}
                              className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                            >
                              {deletingId === task.id ? (
                                <Loader2
                                  size={15}
                                  className="animate-spin"
                                />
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

                {/* Task Comments and Discussion */}
                <div
                  ref={
                    expandedCommentsTaskId === task.id
                      ? commentsContainerRef
                      : null
                  }
                  className="mt-4 border-t border-slate-100 pt-3"
                >
                  <button
                    type="button"
                    onClick={() => toggleTaskComments(task.id)}
                    className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-blue-600 transition hover:bg-blue-50"
                  >
                    <MessageCircle size={17} />
                    {expandedCommentsTaskId === task.id
                      ? "Hide Comments"
                      : "Comments"}
                  </button>

                  {expandedCommentsTaskId === task.id && (
                    <div className="mt-3 rounded-xl border border-slate-200/80 bg-slate-50/80 p-4">
                      <div className="mb-4 flex items-center justify-between gap-3">
                        <h4 className="font-bold text-slate-800">
                          Task Discussion
                        </h4>
                        <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-700">
                          {comments.length} {comments.length === 1 ? "comment" : "comments"}
                        </span>
                      </div>

                      {commentError && (
                        <div className="mb-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                          {commentError}
                        </div>
                      )}

                      {/* Add a new comment */}
                      <div className="mb-5">
                        <textarea
                          value={commentText}
                          onChange={(e) => setCommentText(e.target.value)}
                          placeholder="Write your comment..."
                          rows={3}
                          maxLength={2000}
                          className="w-full resize-none rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />

                        <div className="mt-2 flex items-center justify-between gap-3">
                          <span className="text-xs text-slate-400">
                            {commentText.length}/2000 characters
                          </span>

                          <button
                            type="button"
                            onClick={() => handleAddComment(task.id)}
                            disabled={commentActionLoading || !commentText.trim()}
                            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {commentActionLoading ? (
                              <Loader2 size={15} className="animate-spin" />
                            ) : (
                              <Send size={15} />
                            )}
                            Send
                          </button>
                        </div>
                      </div>

                      <div className="border-t border-slate-200 pt-4">
                        <h5 className="mb-3 text-sm font-bold text-slate-700">
                          Previous Comments
                        </h5>

                        {commentsLoading ? (
                          <div className="flex items-center justify-center gap-2 py-6 text-sm text-slate-500">
                            <Loader2 size={17} className="animate-spin" />
                            Loading comments...
                          </div>
                        ) : comments.length === 0 ? (
                          <div className="rounded-lg border border-dashed border-slate-200 bg-white py-7 text-center">
                            <MessageCircle size={25} className="mx-auto text-slate-300" />
                            <p className="mt-2 text-sm text-slate-500">
                              No comments yet.
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              Start the discussion for this task.
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {comments.map((comment) => (
                              <div
                                key={comment.id}
                                className="rounded-xl border border-slate-200 bg-white p-4"
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex min-w-0 items-center gap-2">
                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                                      {comment.userName?.trim()?.charAt(0)?.toUpperCase() || "U"}
                                    </div>

                                    <div className="min-w-0">
                                      <p className="truncate text-sm font-bold text-slate-800">
                                        {comment.userName || "Unknown User"}
                                      </p>
                                      <p className="text-xs text-slate-400">
                                        {formatCommentDate(comment.createdAt)}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="flex shrink-0 items-center gap-1">
                                    <button
                                      type="button"
                                      title="Edit comment"
                                      onClick={() => startEditComment(comment)}
                                      disabled={commentActionLoading}
                                      className="rounded-lg p-2 text-slate-400 transition hover:bg-blue-50 hover:text-blue-600 disabled:opacity-40"
                                    >
                                      <Pencil size={15} />
                                    </button>

                                    <button
                                      type="button"
                                      title="Delete comment"
                                      onClick={() => handleDeleteComment(comment.id)}
                                      disabled={commentActionLoading}
                                      className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                                    >
                                      <Trash2 size={15} />
                                    </button>
                                  </div>
                                </div>

                                {editingCommentId === comment.id ? (
                                  <div className="mt-3">
                                    <textarea
                                      value={editingCommentText}
                                      onChange={(e) => setEditingCommentText(e.target.value)}
                                      maxLength={2000}
                                      rows={3}
                                      className="w-full resize-none rounded-lg border border-slate-200 p-3 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                    />

                                    <div className="mt-2 flex justify-end gap-2">
                                      <button
                                        type="button"
                                        onClick={cancelEditComment}
                                        disabled={commentActionLoading}
                                        className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                                      >
                                        Cancel
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() => handleUpdateComment(comment.id)}
                                        disabled={commentActionLoading || !editingCommentText.trim()}
                                        className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
                                      >
                                        {commentActionLoading ? "Saving..." : "Save Changes"}
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">
                                    {comment.content}
                                  </p>
                                )}

                                {comment.updatedAt &&
                                  comment.createdAt &&
                                  new Date(comment.updatedAt).getTime() >
                                    new Date(comment.createdAt).getTime() && (
                                    <p className="mt-2 text-[11px] italic text-slate-400">
                                      Edited
                                    </p>
                                  )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Task Activity Timeline */}
                <div className="mt-3 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => toggleTaskActivities(task.id)}
                    className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-blue-50 hover:text-blue-600"
                  >
                    <History size={17} />
                    {expandedActivityTaskId === task.id
                      ? "Hide Activity"
                      : "Activity Timeline"}
                  </button>

                  {expandedActivityTaskId === task.id && (
                    <div className="mt-3 rounded-xl border border-slate-200/80 bg-slate-50/80 p-4">
                      <div className="mb-4 flex items-center justify-between gap-3">
                        <div>
                          <h4 className="font-bold text-slate-800">
                            Task Activity
                          </h4>
                          <p className="mt-1 text-xs text-slate-500">
                            Recent changes and actions for this task
                          </p>
                        </div>
                        <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-700">
                          {taskActivities.length}{" "}
                          {taskActivities.length === 1 ? "activity" : "activities"}
                        </span>
                      </div>

                      {activityError && (
                        <div className="mb-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                          {activityError}
                        </div>
                      )}

                      {activitiesLoading ? (
                        <div className="flex items-center justify-center gap-2 py-7 text-sm text-slate-500">
                          <Loader2 size={17} className="animate-spin" />
                          Loading activity...
                        </div>
                      ) : taskActivities.length === 0 ? (
                        <div className="rounded-lg border border-dashed border-slate-200 bg-white py-7 text-center">
                          <History size={25} className="mx-auto text-slate-300" />
                          <p className="mt-2 text-sm text-slate-500">
                            No activity recorded yet.
                          </p>
                        </div>
                      ) : (
                        <div className="relative ml-2 space-y-4 border-l-2 border-blue-100 pl-5">
                          {taskActivities.map((activity) => (
                            <div key={activity.id} className="relative">
                              <span className="absolute -left-[1.72rem] top-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-blue-100 text-blue-600 shadow-sm">
                                <Clock3 size={12} />
                              </span>

                              <div className="rounded-xl border border-slate-200 bg-white p-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span
                                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold tracking-wide ${getActivityStyle(activity.action)}`}
                                  >
                                    {activity.action?.replaceAll("_", " ") || "ACTIVITY"}
                                  </span>
                                  <span className="text-[11px] text-slate-400">
                                    {formatActivityDate(activity.createdAt)}
                                  </span>
                                </div>

                                <p className="mt-2 text-sm leading-6 text-slate-700">
                                  {formatActivityDescription(activity.description)}
                                </p>

                                <p className="mt-2 text-xs font-semibold text-slate-500">
                                  By {activity.performedByName || "Unknown user"}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}

          </div>
        )}
      </div>

      {/* Read-only Task Details Modal */}
      {showDetailsModal && detailsTask && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={closeDetailsModal}
        >
          <div
            className="my-auto w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600">
                  <ClipboardList size={22} />
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-slate-800">
                    Task Details
                  </h2>
                  <p className="text-xs text-slate-500">
                    View complete task information
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeDetailsModal}
                aria-label="Close task details"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5 p-6">
              <div>
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-red-100 px-3 py-1.5 text-xs font-bold text-red-700">
                    <span className="mr-1">●</span>
                    OVERDUE
                  </span>

                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                      statusStyles[detailsTask.status] ||
                      "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {formatStatusLabel(detailsTask.status)}
                  </span>

                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                      priorityStyles[detailsTask.priority] ||
                      "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {detailsTask.priority || "NORMAL"} PRIORITY
                  </span>
                </div>

                <h3 className="break-words text-xl font-extrabold text-slate-800">
                  {detailsTask.title || "Untitled Task"}
                </h3>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-400">
                  Description
                </p>
                <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">
                  {detailsTask.description || "No description provided."}
                </p>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-slate-100 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <FolderKanban size={19} />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-400">Project</p>
                  <p className="mt-1 text-sm font-bold text-slate-800">
                    {detailsTask.projectName || "No project assigned"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-slate-100 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                  <User size={19} />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-400">Assigned To</p>
                  <p className="mt-1 text-sm font-bold text-slate-800">
                    {detailsTask.assignedToUserName || "Unassigned"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-red-100 bg-red-50/50 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-100 text-red-600">
                  <CalendarDays size={19} />
                </div>
                <div>
                  <p className="text-xs font-semibold text-red-500">Due Date</p>
                  <p className="mt-1 text-sm font-bold text-red-700">
                    {formatDate(detailsTask.dueDate)}
                  </p>
                  <p className="mt-1 text-xs text-red-500">
                    This task has passed its due date.
                  </p>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={closeDetailsModal}
                  className="w-full rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-700"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm sm:items-center sm:p-4">

          <div className="my-auto flex max-h-[calc(100dvh-1.5rem)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl sm:max-h-[calc(100dvh-2rem)]">

            {/* Modal Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-4 py-4 sm:px-6 sm:py-5">

              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  {modalMode === "create" ? (
                    <ClipboardList size={22} />
                  ) : (
                    <Pencil size={22} />
                  )}
                </div>

                <div>
                  <h2 className="text-lg font-extrabold text-slate-800">
                    {modalMode === "create"
                      ? "Create New Task"
                      : isMember
                        ? "Update Task Status"
                        : "Edit Task"}
                  </h2>

                  <p className="text-xs text-slate-500">
                    {modalMode === "create"
                      ? "Add a task to your project workspace."
                      : "Update the task details below."}
                  </p>
                </div>
              </div>

              <button
                onClick={closeModal}
                disabled={formLoading}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} />
              </button>

            </div>

            {/* Modal Form */}
            <form
              onSubmit={handleSubmit}
              className="min-h-0 space-y-5 overflow-y-auto overscroll-contain p-4 sm:p-6"
            >

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                  {error}
                </div>
              )}

              {/* Task Title */}
              {(!isMember || modalMode === "create") && (
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Task Title *
                  </label>

                  <input
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    required
                    minLength={3}
                    maxLength={150}
                    disabled={isMember && modalMode === "edit"}
                    placeholder="Enter task title"
                    className={inputClass}
                  />
                </div>
              )}

              {/* Description */}
              {(!isMember || modalMode === "create") && (
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Description *
                  </label>

                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    required
                    rows={3}
                    disabled={isMember && modalMode === "edit"}
                    placeholder="Describe the task..."
                    className={inputClass}
                  />
                </div>
              )}

              {/* Project and User: Create only */}
              {modalMode === "create" && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Project *
                    </label>

                    <select
                      name="projectId"
                      value={formData.projectId}
                      onChange={handleChange}
                      required
                      className={inputClass}
                    >
                      <option value="">Select project</option>

                      {projects.map((project) => (
                        <option
                          key={project.id}
                          value={project.id}
                        >
                          {project.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Assign To *
                    </label>

                    <select
                      name="assignedToUserId"
                      value={formData.assignedToUserId}
                      onChange={handleChange}
                      required
                      disabled={membersLoading || !formData.projectId || projectMembers.length === 0}
                      className={inputClass}
                    >
                      <option value="">
                        {membersLoading
                          ? "Loading project members..."
                          : !formData.projectId
                            ? "Select a project first"
                            : projectMembers.length === 0
                              ? "No members in this project"
                              : "Select project member"}
                      </option>

                      {projectMembers.map((person) => (
                        <option key={person.id} value={person.id}>
                          {person.name} ({person.role})
                        </option>
                      ))}
                    </select>
                  </div>

                </div>
              )}

              {/* Reassign Task: Admin and Project Manager only */}
              {modalMode === "edit" && canManageTasks && (
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Assign To *
                  </label>

                  <select
                    name="assignedToUserId"
                    value={formData.assignedToUserId}
                    onChange={handleChange}
                    required
                    disabled={membersLoading || projectMembers.length === 0}
                    className={inputClass}
                  >
                    <option value="">
                      {membersLoading
                        ? "Loading project members..."
                        : projectMembers.length === 0
                          ? "No members in this project"
                          : "Select project member"}
                    </option>

                    {projectMembers.map((person) => (
                      <option key={person.id} value={person.id}>
                        {person.name} ({person.role})
                      </option>
                    ))}
                  </select>

                  <p className="mt-2 text-xs text-slate-400">
                    Only members of this task's project are available for assignment.
                  </p>
                </div>
              )}

              {/* Status and Priority */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Status *
                  </label>

                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                    required
                    className={inputClass}
                  >
                    <option value="TODO">To Do</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="COMPLETED">Completed</option>
                  </select>
                </div>

                {!isMember && (
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Priority *
                    </label>

                    <select
                      name="priority"
                      value={formData.priority}
                      onChange={handleChange}
                      required
                      className={inputClass}
                    >
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                    </select>
                  </div>
                )}

              </div>

              {/* Due Date */}
              {!isMember && (
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Due Date *
                  </label>

                  <input
                    type="date"
                    name="dueDate"
                    value={formData.dueDate}
                    onChange={handleChange}
                    min={getLocalDate()}
                    required
                    className={inputClass}
                  />
                </div>
              )}

              {/* Buttons */}
              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={formLoading}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    formLoading ||
                    membersLoading ||
                    (modalMode === "create" && projects.length === 0)
                  }
                  className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-md shadow-blue-200 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {formLoading ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Plus size={17} />
                      {modalMode === "create"
                        ? "Create Task"
                        : isMember
                          ? "Update Status"
                          : "Save Changes"}
                    </>
                  )}
                </button>

              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}