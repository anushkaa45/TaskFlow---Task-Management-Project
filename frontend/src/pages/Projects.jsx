import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  FolderKanban,
  CalendarDays,
  Pencil,
  Trash2,
  X,
  RefreshCw,
  Users,
  UserPlus,
  UserMinus,
  CheckCircle2,
  Clock3,
  CirclePause,
  ClipboardList,
} from "lucide-react";

import projectService from "../services/projectService";
import projectMemberService from "../services/projectMemberService";
import userService from "../services/userService";
import { useAuth } from "../context/AuthContext";

const STATUSES = ["PLANNING", "IN_PROGRESS", "COMPLETED", "ON_HOLD"];

const EMPTY_FORM = {
  name: "",
  description: "",
  startDate: "",
  endDate: "",
  status: "PLANNING",
};

const STATUS_STYLES = {
  PLANNING: "border-blue-200 bg-blue-50 text-blue-700",
  IN_PROGRESS: "border-sky-200 bg-sky-50 text-sky-700",
  COMPLETED: "border-emerald-200 bg-emerald-50 text-emerald-700",
  ON_HOLD: "border-slate-200 bg-slate-100 text-slate-600",
};

const STATUS_LABELS = {
  PLANNING: "Planning",
  IN_PROGRESS: "In Progress",
  COMPLETED: "Completed",
  ON_HOLD: "On Hold",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100";

function getErrorMessage(error, fallback) {
  return error?.response?.data?.message || error?.message || fallback;
}

function formatDate(value) {
  if (!value) return "Not specified";

  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function getInitial(name) {
  return name?.trim()?.charAt(0)?.toUpperCase() || "U";
}

function SummaryCard({ title, count, icon: Icon, accent }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            {count}
          </p>
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${accent}`}>
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

function UserOption({ user, selected, onChange, disabled = false }) {
  return (
    <label
      className={`flex items-center gap-3 rounded-xl border p-3 transition ${
        selected
          ? "border-blue-300 bg-blue-50"
          : "border-slate-200 bg-white hover:border-blue-200 hover:bg-slate-50"
      } ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
    >
      <input
        type="checkbox"
        checked={selected}
        disabled={disabled}
        onChange={onChange}
        className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
      />
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
        {getInitial(user.name)}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-800">
          {user.name || "Unnamed user"}
        </p>
        <p className="truncate text-xs text-slate-500">{user.email}</p>
      </div>
      {user.role && (
        <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-600">
          {user.role.replaceAll("_", " ")}
        </span>
      )}
    </label>
  );
}

export default function Projects() {
  const { user } = useAuth();
  const canManage = user?.role === "ADMIN" || user?.role === "PROJECT_MANAGER";

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [members, setMembers] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [memberActionLoading, setMemberActionLoading] = useState(false);
  const [createMembersLoading, setCreateMembersLoading] = useState(false);
  const [memberError, setMemberError] = useState("");
  const [memberSuccess, setMemberSuccess] = useState("");
  const [selectedCreateMemberIds, setSelectedCreateMemberIds] = useState([]);
  const [selectedEditMemberIds, setSelectedEditMemberIds] = useState([]);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await projectService.getAllProjects();
      setProjects(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load projects. Please try again."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const filteredProjects = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return projects.filter((project) => {
      const matchesSearch =
        !normalizedSearch ||
        project.name?.toLowerCase().includes(normalizedSearch) ||
        project.description?.toLowerCase().includes(normalizedSearch);

      const matchesStatus = filter === "ALL" || project.status === filter;
      return matchesSearch && matchesStatus;
    });
  }, [projects, search, filter]);

  const summary = useMemo(
    () => ({
      total: projects.length,
      planning: projects.filter((project) => project.status === "PLANNING").length,
      inProgress: projects.filter((project) => project.status === "IN_PROGRESS").length,
      completed: projects.filter((project) => project.status === "COMPLETED").length,
    }),
    [projects]
  );

  const resetMemberState = () => {
    setMembers([]);
    setAllUsers([]);
    setSelectedCreateMemberIds([]);
    setSelectedEditMemberIds([]);
    setMemberError("");
    setMemberSuccess("");
    setMembersLoading(false);
    setCreateMembersLoading(false);
    setMemberActionLoading(false);
  };

  const openCreateModal = async () => {
    setEditingProject(null);
    setForm(EMPTY_FORM);
    resetMemberState();
    setModalOpen(true);
    setCreateMembersLoading(true);

    try {
      const data = await userService.getAllUsers();
      setAllUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      setMemberError(
        getErrorMessage(
          err,
          "Unable to load users. You can create the project and add members later."
        )
      );
    } finally {
      setCreateMembersLoading(false);
    }
  };

  const fetchProjectMembers = async (projectId) => {
    setMembersLoading(true);
    setMemberError("");

    try {
      const [memberData, userData] = await Promise.all([
        projectMemberService.getProjectMembers(projectId),
        userService.getAllUsers(),
      ]);

      setMembers(Array.isArray(memberData) ? memberData : []);
      setAllUsers(Array.isArray(userData) ? userData : []);
    } catch (err) {
      setMemberError(
        getErrorMessage(err, "Unable to load project members. Please try again.")
      );
    } finally {
      setMembersLoading(false);
    }
  };

  const openEditModal = async (project) => {
    setEditingProject(project);
    setForm({
      name: project.name || "",
      description: project.description || "",
      startDate: project.startDate || "",
      endDate: project.endDate || "",
      status: project.status || "PLANNING",
    });
    resetMemberState();
    setModalOpen(true);
    await fetchProjectMembers(project.id);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingProject(null);
    setForm(EMPTY_FORM);
    resetMemberState();
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (form.endDate && form.startDate && form.endDate < form.startDate) {
      setError("End date cannot be earlier than start date.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      if (editingProject) {
        await projectService.updateProject(editingProject.id, form);
        closeModal();
        await fetchProjects();
        return;
      }

      // Create the project first because member APIs require its generated ID.
      const createdProject = await projectService.createProject(form);
      const newProjectId = createdProject?.id;

      if (!newProjectId) {
        throw new Error(
          "Project was created, but its ID was not returned. Refresh the list and add members from Edit Project."
        );
      }

      const selectedIds = [...selectedCreateMemberIds];
      const memberResults = await Promise.allSettled(
        selectedIds.map((userId) =>
          projectMemberService.addMember(newProjectId, userId)
        )
      );
      const failedCount = memberResults.filter(
        (result) => result.status === "rejected"
      ).length;

      closeModal();
      await fetchProjects();

      if (failedCount > 0) {
        setError(
          `Project created successfully, but ${failedCount} of ${selectedIds.length} selected member(s) could not be added. Open Edit Project to add them.`
        );
      }
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Unable to save project. Please check your details and permissions."
        )
      );
    } finally {
      setSaving(false);
    }
  };

  const availableUsers = useMemo(
    () =>
      allUsers.filter(
        (availableUser) =>
          !members.some(
            (member) => Number(member.id) === Number(availableUser.id)
          )
      ),
    [allUsers, members]
  );

  const handleAddMembers = async () => {
    if (!editingProject || selectedEditMemberIds.length === 0) {
      setMemberError("Please select at least one user.");
      return;
    }

    setMemberActionLoading(true);
    setMemberError("");
    setMemberSuccess("");

    try {
      const results = await Promise.allSettled(
        selectedEditMemberIds.map((userId) =>
          projectMemberService.addMember(editingProject.id, userId)
        )
      );

      const addedCount = results.filter(
        (result) => result.status === "fulfilled"
      ).length;
      const failedCount = results.length - addedCount;

      setSelectedEditMemberIds([]);
      await fetchProjectMembers(editingProject.id);

      if (failedCount === 0) {
        setMemberSuccess(`${addedCount} member(s) added successfully.`);
      } else {
        setMemberError(
          `${addedCount} member(s) added, but ${failedCount} could not be added. Check permissions or try again.`
        );
      }
    } catch (err) {
      setMemberError(getErrorMessage(err, "Unable to add selected members."));
    } finally {
      setMemberActionLoading(false);
    }
  };

  const handleRemoveMember = async (member) => {
    const confirmed = window.confirm(
      `Are you sure you want to remove ${member.name} from this project?`
    );
    if (!confirmed) return;

    setMemberActionLoading(true);
    setMemberError("");
    setMemberSuccess("");

    try {
      await projectMemberService.removeMember(editingProject.id, member.id);
      setMemberSuccess(`${member.name} removed from the project.`);
      await fetchProjectMembers(editingProject.id);
    } catch (err) {
      setMemberError(getErrorMessage(err, "Unable to remove member. Please try again."));
    } finally {
      setMemberActionLoading(false);
    }
  };

  const handleDelete = async (project) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${project.name}"?`
    );
    if (!confirmed) return;

    setError("");
    try {
      await projectService.deleteProject(project.id);
      await fetchProjects();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to delete project."));
    }
  };

  const toggleCreateMember = (userId, checked) => {
    const id = String(userId);
    setSelectedCreateMemberIds((previous) =>
      checked
        ? previous.includes(id)
          ? previous
          : [...previous, id]
        : previous.filter((selectedId) => selectedId !== id)
    );
  };

  const toggleEditMember = (userId, checked) => {
    const id = String(userId);
    setSelectedEditMemberIds((previous) =>
      checked
        ? previous.includes(id)
          ? previous
          : [...previous, id]
        : previous.filter((selectedId) => selectedId !== id)
    );
  };

  return (
    <div className="space-y-7 pb-8">
      {/* Page heading */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
            Workspace
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Projects
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
            Organize your work, manage project members, and keep every project moving.
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-200"
          >
            <Plus size={18} />
            Create Project
          </button>
        )}
      </section>

      {/* Summary cards */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total Projects"
          count={summary.total}
          icon={FolderKanban}
          accent="bg-blue-50 text-blue-700"
        />
        <SummaryCard
          title="Planning"
          count={summary.planning}
          icon={ClipboardList}
          accent="bg-sky-50 text-sky-700"
        />
        <SummaryCard
          title="In Progress"
          count={summary.inProgress}
          icon={Clock3}
          accent="bg-amber-50 text-amber-700"
        />
        <SummaryCard
          title="Completed"
          count={summary.completed}
          icon={CheckCircle2}
          accent="bg-emerald-50 text-emerald-700"
        />
      </section>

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
              placeholder="Search by project name or description..."
              aria-label="Search projects"
              className={`${inputClass} pl-11`}
            />
          </div>

          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            aria-label="Filter projects by status"
            className={`${inputClass} lg:w-52`}
          >
            <option value="ALL">All statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={fetchProjects}
            disabled={loading}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <p className="text-xs text-slate-500">
            Showing{" "}
            <span className="font-semibold text-slate-800">
              {filteredProjects.length}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-slate-800">
              {projects.length}
            </span>{" "}
            projects
          </p>
          {(search || filter !== "ALL") && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setFilter("ALL");
              }}
              className="text-xs font-semibold text-blue-700 hover:text-blue-900"
            >
              Clear filters
            </button>
          )}
        </div>
      </section>

      {/* Page-level error */}
      {error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <p>{error}</p>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
            className="rounded-md p-1 transition hover:bg-red-100"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* Project list */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Your Projects</h2>
            <p className="mt-1 text-sm text-slate-500">
              Projects you are currently working on.
            </p>
          </div>
          <span className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
            {filteredProjects.length}{" "}
            {filteredProjects.length === 1 ? "Project" : "Projects"}
          </span>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
            <RefreshCw size={25} className="mx-auto animate-spin text-blue-600" />
            <p className="mt-3 text-sm font-medium text-slate-600">
              Loading projects...
            </p>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-blue-200 bg-blue-50/40 px-6 py-14 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-blue-600 shadow-sm">
              <FolderKanban size={27} />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">
              No projects found
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              {projects.length === 0
                ? "There are no projects available yet. Create a project to get started."
                : "No projects match your search or selected status. Try adjusting your filters."}
            </p>
            {canManage && projects.length === 0 && (
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800"
              >
                <Plus size={17} />
                Create your first project
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
            {filteredProjects.map((project) => (
              <article
                key={project.id}
                className="group flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md sm:p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-100">
                    <FolderKanban size={21} />
                  </div>
                  <span
                    className={`rounded-full border px-3 py-1 text-[11px] font-bold ${
                      STATUS_STYLES[project.status] ||
                      "border-slate-200 bg-slate-100 text-slate-600"
                    }`}
                  >
                    {STATUS_LABELS[project.status] ||
                      project.status?.replaceAll("_", " ") ||
                      "Unknown"}
                  </span>
                </div>

                <h3 className="mt-5 break-words text-lg font-bold text-slate-900 transition group-hover:text-blue-800">
                  {project.name || "Untitled project"}
                </h3>
                <p className="mt-2 min-h-[3rem] whitespace-pre-line break-words text-sm leading-6 text-slate-500">
                  {project.description || "No description provided."}
                </p>

                <div className="mt-5 space-y-3 rounded-xl bg-slate-50 p-4">
                  <div className="flex items-center gap-3 text-sm text-slate-600">
                    <CalendarDays size={16} className="shrink-0 text-blue-600" />
                    <span className="text-slate-400">Start</span>
                    <span className="ml-auto text-right font-medium text-slate-700">
                      {formatDate(project.startDate)}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-slate-600">
                    <CalendarDays size={16} className="shrink-0 text-blue-600" />
                    <span className="text-slate-400">End</span>
                    <span className="ml-auto text-right font-medium text-slate-700">
                      {formatDate(project.endDate)}
                    </span>
                  </div>
                </div>

                {canManage && (
                  <div className="mt-5 flex gap-3 border-t border-slate-100 pt-4">
                    <button
                      type="button"
                      onClick={() => openEditModal(project)}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-blue-200 px-3 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
                    >
                      <Pencil size={16} />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(project)}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                    >
                      <Trash2 size={16} />
                      Delete
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Create / edit project modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/55 p-3 backdrop-blur-[2px] sm:p-5"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) closeModal();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-modal-title"
            className="my-auto max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4 sm:px-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-600">
                  Project workspace
                </p>
                <h2
                  id="project-modal-title"
                  className="mt-1 text-xl font-bold text-slate-900"
                >
                  {editingProject ? "Edit Project" : "Create New Project"}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close modal"
                className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 px-5 py-5 sm:px-6">
              <div>
                <label
                  htmlFor="project-name"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Project Name
                </label>
                <input
                  id="project-name"
                  required
                  minLength={3}
                  maxLength={100}
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter project name"
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="project-description"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Description
                </label>
                <textarea
                  id="project-description"
                  required
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  rows={3}
                  placeholder="Describe the purpose and goals of this project"
                  className={`${inputClass} resize-y`}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="project-start-date"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Start Date
                  </label>
                  <input
                    id="project-start-date"
                    required
                    type="date"
                    name="startDate"
                    value={form.startDate}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label
                    htmlFor="project-end-date"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    End Date
                  </label>
                  <input
                    id="project-end-date"
                    required
                    type="date"
                    min={form.startDate || undefined}
                    name="endDate"
                    value={form.endDate}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="project-status"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Project Status
                </label>
                <select
                  id="project-status"
                  required
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                  className={inputClass}
                >
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {STATUS_LABELS[status]}
                    </option>
                  ))}
                </select>
              </div>

              {/* Member selection while creating a project */}
              {!editingProject && canManage && (
                <section className="rounded-2xl border border-blue-100 bg-blue-50/50 p-4 sm:p-5">
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div>
                      <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800">
                        <Users size={18} className="text-blue-700" />
                        Add Project Members
                      </h3>
                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        Select existing users to add after the project is created.
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-700">
                      {selectedCreateMemberIds.length} selected
                    </span>
                  </div>

                  {createMembersLoading ? (
                    <div className="rounded-xl bg-white p-5 text-center text-sm text-slate-500">
                      Loading available users...
                    </div>
                  ) : allUsers.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-5 text-center text-sm text-slate-500">
                      No users are currently available to add.
                    </div>
                  ) : (
                    <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                      {allUsers.map((availableUser) => {
                        const id = String(availableUser.id);
                        return (
                          <UserOption
                            key={availableUser.id}
                            user={availableUser}
                            selected={selectedCreateMemberIds.includes(id)}
                            onChange={(event) =>
                              toggleCreateMember(id, event.target.checked)
                            }
                          />
                        );
                      })}
                    </div>
                  )}

                  {selectedCreateMemberIds.length > 0 && (
                    <p className="mt-3 text-xs font-semibold text-blue-700">
                      {selectedCreateMemberIds.length} member(s) will be added after project creation.
                    </p>
                  )}
                  {memberError && (
                    <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                      {memberError}
                    </p>
                  )}
                </section>
              )}

              {/* Member management while editing a project */}
              {editingProject && canManage && (
                <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div>
                      <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800">
                        <Users size={18} className="text-blue-700" />
                        Manage Project Members
                      </h3>
                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        Add users to or remove users from this project.
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-700">
                      {members.length} members
                    </span>
                  </div>

                  {membersLoading ? (
                    <div className="rounded-xl bg-white p-5 text-center text-sm text-slate-500">
                      Loading project members...
                    </div>
                  ) : (
                    <>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-sm font-semibold text-slate-700">
                            Available Users
                          </p>
                          <span className="text-xs font-medium text-slate-500">
                            {selectedEditMemberIds.length} selected
                          </span>
                        </div>

                        {availableUsers.length === 0 ? (
                          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-center text-sm text-slate-500">
                            No available users to add.
                          </div>
                        ) : (
                          <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
                            {availableUsers.map((availableUser) => {
                              const id = String(availableUser.id);
                              return (
                                <UserOption
                                  key={availableUser.id}
                                  user={availableUser}
                                  selected={selectedEditMemberIds.includes(id)}
                                  disabled={memberActionLoading}
                                  onChange={(event) =>
                                    toggleEditMember(id, event.target.checked)
                                  }
                                />
                              );
                            })}
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={handleAddMembers}
                          disabled={
                            selectedEditMemberIds.length === 0 ||
                            memberActionLoading ||
                            membersLoading
                          }
                          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <UserPlus size={17} />
                          {memberActionLoading
                            ? "Updating Members..."
                            : `Add ${selectedEditMemberIds.length || "Selected"} Member(s)`}
                        </button>
                      </div>

                      <div className="mt-5 border-t border-slate-200 pt-5">
                        <h4 className="mb-3 text-sm font-semibold text-slate-700">
                          Current Project Members
                        </h4>
                        {members.length === 0 ? (
                          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-5 text-center">
                            <Users size={25} className="mx-auto text-slate-400" />
                            <p className="mt-2 text-sm font-semibold text-slate-600">
                              No members assigned yet
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              Select a user above to add the first member.
                            </p>
                          </div>
                        ) : (
                          <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                            {members.map((member) => (
                              <div
                                key={member.id}
                                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3"
                              >
                                <div className="flex min-w-0 items-center gap-3">
                                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                                    {getInitial(member.name)}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-slate-800">
                                      {member.name || "Unnamed user"}
                                    </p>
                                    <p className="truncate text-xs text-slate-500">
                                      {member.email}
                                    </p>
                                    {member.role && (
                                      <span className="mt-1 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                                        {member.role.replaceAll("_", " ")}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveMember(member)}
                                  disabled={memberActionLoading}
                                  title={`Remove ${member.name}`}
                                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  <UserMinus size={15} />
                                  Remove
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  {memberSuccess && (
                    <p role="status" className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
                      {memberSuccess}
                    </p>
                  )}
                  {memberError && (
                    <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                      {memberError}
                    </p>
                  )}
                </section>
              )}

              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving && <RefreshCw size={16} className="animate-spin" />}
                  {saving
                    ? "Saving..."
                    : editingProject
                      ? "Update Project"
                      : "Create Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
