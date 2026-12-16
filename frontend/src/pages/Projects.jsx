
import { useEffect, useMemo, useState } from "react";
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
} from "lucide-react";

import projectService from "../services/projectService";
import projectMemberService from "../services/projectMemberService";
import userService from "../services/userService";
import { useAuth } from "../context/AuthContext";

const STATUSES = [
  "PLANNING",
  "IN_PROGRESS",
  "COMPLETED",
  "ON_HOLD",
];

const emptyForm = {
  name: "",
  description: "",
  startDate: "",
  endDate: "",
  status: "PLANNING",
};

const statusStyles = {
  PLANNING: "bg-blue-100 text-blue-700",
  IN_PROGRESS: "bg-amber-100 text-amber-700",
  COMPLETED: "bg-green-100 text-green-700",
  ON_HOLD: "bg-slate-200 text-slate-700",
};

export default function Projects() {
  const { user } = useAuth();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  // Project member management
  const [members, setMembers] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [memberActionLoading, setMemberActionLoading] = useState(false);
  const [memberError, setMemberError] = useState("");
  const [memberSuccess, setMemberSuccess] = useState("");
  const [selectedCreateMemberIds, setSelectedCreateMemberIds] = useState([]);
  const [selectedEditMemberIds, setSelectedEditMemberIds] = useState([]);
  const [createMembersLoading, setCreateMembersLoading] = useState(false);

  const role = user?.role;

  const canManage =
    role === "ADMIN" || role === "PROJECT_MANAGER";

  // Fetch projects
  const fetchProjects = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await projectService.getAllProjects();
      setProjects(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load projects. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  // Filter projects
  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const matchesSearch =
        project.name?.toLowerCase().includes(search.toLowerCase()) ||
        project.description?.toLowerCase().includes(search.toLowerCase());

      const matchesStatus =
        filter === "ALL" || project.status === filter;

      return matchesSearch && matchesStatus;
    });
  }, [projects, search, filter]);

  // Fetch project members and available users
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
        err.response?.data?.message ||
          "Unable to load project members. Please try again."
      );
    } finally {
      setMembersLoading(false);
    }
  };

  // Open create modal and load users available for the new project
  const openCreateModal = async () => {
    setEditingProject(null);
    setForm(emptyForm);

    setMembers([]);
    setAllUsers([]);
    setSelectedCreateMemberIds([]);
    setSelectedEditMemberIds([]);
    setMemberError("");
    setMemberSuccess("");

    setModalOpen(true);
    setCreateMembersLoading(true);

    try {
      const userData = await userService.getAllUsers();
      setAllUsers(Array.isArray(userData) ? userData : []);
    } catch (err) {
      setMemberError(
        err.response?.data?.message ||
          "Unable to load users. You can create the project and add members later."
      );
    } finally {
      setCreateMembersLoading(false);
    }
  };

  // Open edit modal
  const openEditModal = async (project) => {
    setEditingProject(project);

    setForm({
      name: project.name || "",
      description: project.description || "",
      startDate: project.startDate || "",
      endDate: project.endDate || "",
      status: project.status || "PLANNING",
    });

    setMembers([]);
    setAllUsers([]);
    setSelectedCreateMemberIds([]);
    setSelectedEditMemberIds([]);
    setMemberError("");
    setMemberSuccess("");

    setModalOpen(true);

    await fetchProjectMembers(project.id);
  };

  // Close modal
  const closeModal = () => {
    setModalOpen(false);
    setEditingProject(null);
    setForm(emptyForm);

    setMembers([]);
    setAllUsers([]);
    setSelectedCreateMemberIds([]);
    setSelectedEditMemberIds([]);
    setMemberError("");
    setMemberSuccess("");
  };

  // Handle form changes
  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  // Save project
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (form.endDate < form.startDate) {
      setError("End date cannot be earlier than start date.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      if (editingProject) {
        await projectService.updateProject(
          editingProject.id,
          form
        );

        closeModal();
        await fetchProjects();
      } else {
        // Create the project first because member APIs need its ID.
        const createdProject = await projectService.createProject(form);
        const newProjectId = createdProject?.id;

        if (!newProjectId) {
          throw new Error(
            "Project was created, but its ID was not returned. Please refresh the projects list and add members from Edit Project."
          );
        }

        // Add each selected user through the existing member API.
        const memberResults = await Promise.allSettled(
          selectedCreateMemberIds.map((userId) =>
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
            `Project created successfully, but ${failedCount} of ${selectedCreateMemberIds.length} selected member(s) could not be added. Open Edit Project to add them.`
          );
        }
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to save project. Please check your details and permissions."
      );
    } finally {
      setSaving(false);
    }
  };

  // Add multiple members to an existing project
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
        setMemberSuccess(`${addedCount} member(s) added successfully!`);
      } else {
        setMemberError(
          `${addedCount} member(s) added, but ${failedCount} could not be added. Please check permissions or try again.`
        );
      }
    } catch (err) {
      setMemberError(
        err.response?.data?.message ||
          "Unable to add selected members. Please try again."
      );
    } finally {
      setMemberActionLoading(false);
    }
  };

  // Remove member
  const handleRemoveMember = async (member) => {
    const confirmed = window.confirm(
      `Are you sure you want to remove ${member.name} from this project?`
    );

    if (!confirmed) return;

    setMemberActionLoading(true);
    setMemberError("");
    setMemberSuccess("");

    try {
      await projectMemberService.removeMember(
        editingProject.id,
        member.id
      );

      setMemberSuccess(
        `${member.name} removed from the project.`
      );

      await fetchProjectMembers(editingProject.id);
    } catch (err) {
      setMemberError(
        err.response?.data?.message ||
          "Unable to remove member. Please try again."
      );
    } finally {
      setMemberActionLoading(false);
    }
  };

  // Users who are not already project members
  const availableUsers = allUsers.filter(
    (availableUser) =>
      !members.some(
        (member) => Number(member.id) === Number(availableUser.id)
      )
  );

  // Delete project
  const handleDelete = async (project) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${project.name}"?`
    );

    if (!confirmed) return;

    try {
      await projectService.deleteProject(project.id);
      await fetchProjects();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to delete project."
      );
    }
  };

  return (
    <div className="space-y-6 pb-6">

      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            My Projects
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Manage and track all your projects in one place.
          </p>
        </div>

        {canManage && (
          <button
            onClick={openCreateModal}
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-medium text-white shadow-sm transition hover:bg-blue-700"
          >
            <Plus size={19} />
            Create Project
          </button>
        )}
      </div>

      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Total Projects", projects.length],
          [
            "Planning",
            projects.filter((p) => p.status === "PLANNING").length,
          ],
          [
            "In Progress",
            projects.filter((p) => p.status === "IN_PROGRESS").length,
          ],
          [
            "Completed",
            projects.filter((p) => p.status === "COMPLETED").length,
          ],
        ].map(([title, count]) => (
          <div
            key={title}
            className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_3px_14px_rgba(15,23,42,0.04)] transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"
          >
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100">
              <FolderKanban size={20} />
            </div>
            <p className="text-sm font-medium text-slate-500">{title}</p>
            <p className="mt-1 text-3xl font-bold text-slate-900">{count}</p>
          </div>
        ))}
      </div>

      {/* Search and Filter */}
      <div className="rounded-2xl border border-blue-100/80 bg-sky-50/40 p-4 shadow-[0_3px_14px_rgba(15,23,42,0.035)] sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <Search
            size={19}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-500"
          />

          <input
            type="text"
            placeholder="Search projects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
          />
        </div>

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 lg:w-52"
        >
          <option value="ALL">All Statuses</option>

          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {status.replace("_", " ")}
            </option>
          ))}
        </select>

        <button
          onClick={fetchProjects}
          disabled={loading}
          className="flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
          <p className="text-xs text-slate-500">
            Showing <span className="font-semibold text-slate-700">{filteredProjects.length}</span> of{" "}
            <span className="font-semibold text-slate-700">{projects.length}</span> projects
          </p>
          {(search || filter !== "ALL") && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setFilter("ALL");
              }}
              className="text-xs font-semibold text-blue-600 transition hover:text-blue-700"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <p>{error}</p>

          <button
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* Projects */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Your Projects</h2>
          <p className="mt-1 text-sm text-slate-500">Projects you are currently working on.</p>
        </div>
        <span className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
          {filteredProjects.length} {filteredProjects.length === 1 ? "Project" : "Projects"}
        </span>
      </div>
      {loading ? (
        <div className="rounded-2xl bg-white p-12 text-center text-slate-500">
          Loading projects...
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-blue-200 bg-sky-50/30 p-12 text-center">
          <FolderKanban
            size={42}
            className="mx-auto text-slate-400"
          />

          <h3 className="mt-4 text-lg font-semibold text-slate-800">
            No projects found
          </h3>

          <p className="mt-2 text-sm text-slate-500">
            {projects.length === 0
              ? "There are no projects available yet."
              : "Try changing your search or status filter."}
          </p>

          {canManage && projects.length === 0 && (
            <button
              onClick={openCreateModal}
              className="mt-5 rounded-xl bg-blue-600 px-5 py-3 text-sm font-medium text-white hover:bg-blue-700"
            >
              Create your first project
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredProjects.map((project) => (
            <div
              key={project.id}
              className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition duration-200 hover:border-slate-300 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100">
                  <FolderKanban size={22} />
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    statusStyles[project.status] ||
                    "bg-slate-100 text-slate-700"
                  }`}
                >
                  {project.status?.replace("_", " ")}
                </span>
              </div>

              <h2 className="mt-5 text-lg font-bold text-sky-700">
                {project.name}
              </h2>

              <p className="mt-2 min-h-12 text-sm leading-6 text-slate-500">
                {project.description}
              </p>

              <div className="mt-5 space-y-2 rounded-xl border border-slate-100 bg-slate-50/80 p-3 text-sm text-slate-500">
                <div className="flex items-center gap-2">
                  <CalendarDays size={16} />
                  Start: {project.startDate || "Not specified"}
                </div>

                <div className="flex items-center gap-2">
                  <CalendarDays size={16} />
                  End: {project.endDate || "Not specified"}
                </div>
              </div>

              {canManage && (
                <div className="mt-5 flex gap-3">
                  <button
                    onClick={() => openEditModal(project)}
                    className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-blue-200 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50"
                  >
                    <Pencil size={16} />
                    Edit
                  </button>

                  <button
                    onClick={() => handleDelete(project)}
                    className="flex items-center justify-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                  >
                    <Trash2 size={16} />
                    Delete
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">

            {/* Modal Header */}
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">
                {editingProject ? "Edit Project" : "Create New Project"}
              </h2>

              <button
                onClick={closeModal}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                aria-label="Close modal"
              >
                <X size={21} />
              </button>
            </div>

            {/* Project Form */}
            <form onSubmit={handleSubmit} className="space-y-4">

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Project Name
                </label>

                <input
                  required
                  minLength={3}
                  maxLength={100}
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter project name"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Description
                </label>

                <textarea
                  required
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  rows={3}
                  placeholder="Describe your project"
                  className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Start Date
                  </label>

                  <input
                    required
                    type="date"
                    name="startDate"
                    value={form.startDate}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-200 px-3 py-3 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    End Date
                  </label>

                  <input
                    required
                    type="date"
                    min={form.startDate || undefined}
                    name="endDate"
                    value={form.endDate}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-200 px-3 py-3 outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Project Status
                </label>

                <select
                  required
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"
                >
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status.replace("_", " ")}
                    </option>
                  ))}
                </select>
              </div>

              {/* Select Multiple Members - Create Only */}
              {!editingProject && canManage && (
                <div className="mt-6 rounded-2xl border border-blue-100 bg-sky-50/60 p-5">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <div>
                      <h3 className="flex items-center gap-2 text-base font-bold text-slate-800">
                        <Users size={19} className="text-blue-600" />
                        Add Project Members
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Select one or more existing users to add when this project is created.
                      </p>
                    </div>

                    <span className="shrink-0 rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                      {selectedCreateMemberIds.length} Selected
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
                    <div className="max-h-56 space-y-2 overflow-y-auto rounded-xl">
                      {allUsers.map((availableUser) => {
                        const isSelected = selectedCreateMemberIds.includes(
                          String(availableUser.id)
                        );

                        return (
                          <label
                            key={availableUser.id}
                            className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition ${
                              isSelected
                                ? "border-blue-300 bg-blue-50"
                                : "border-slate-200 bg-white hover:border-blue-200"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={(e) => {
                                const userId = String(availableUser.id);

                                setSelectedCreateMemberIds((previous) =>
                                  e.target.checked
                                    ? [...previous, userId]
                                    : previous.filter((id) => id !== userId)
                                );
                              }}
                              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-indigo-500"
                            />

                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                              {availableUser.name?.charAt(0)?.toUpperCase() || "U"}
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-slate-800">
                                {availableUser.name}
                              </p>
                              <p className="truncate text-xs text-slate-500">
                                {availableUser.email}
                              </p>
                            </div>

                            <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-medium text-slate-600">
                              {availableUser.role}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {selectedCreateMemberIds.length > 0 && (
                    <p className="mt-3 text-xs font-medium text-blue-700">
                      {selectedCreateMemberIds.length} member(s) will be added after project creation.
                    </p>
                  )}

                  {memberError && (
                    <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                      {memberError}
                    </div>
                  )}
                </div>
              )}

              {/* Project Member Management - Edit Only */}
              {editingProject && canManage && (
                <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5">

                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h3 className="flex items-center gap-2 text-base font-bold text-slate-800">
                        <Users size={19} className="text-blue-600" />
                        Manage Project Members
                      </h3>

                      <p className="mt-1 text-xs text-slate-500">
                        Add or remove users from this project.
                      </p>
                    </div>

                    <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                      {members.length} Members
                    </span>
                  </div>

                  {/* Select multiple members to add */}
                  {membersLoading ? (
                    <div className="rounded-xl bg-white p-4 text-center text-sm text-slate-500">
                      Loading available users...
                    </div>
                  ) : availableUsers.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-center text-sm text-slate-500">
                      No available users to add.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-semibold text-slate-700">
                          Available Users
                        </p>
                        <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                          {selectedEditMemberIds.length} Selected
                        </span>
                      </div>

                      <div className="max-h-48 space-y-2 overflow-y-auto rounded-xl">
                        {availableUsers.map((availableUser) => {
                          const userId = String(availableUser.id);
                          const isSelected = selectedEditMemberIds.includes(userId);

                          return (
                            <label
                              key={availableUser.id}
                              className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition ${
                                isSelected
                                  ? "border-blue-300 bg-blue-50"
                                  : "border-slate-200 bg-white hover:border-blue-200"
                              } ${memberActionLoading ? "cursor-not-allowed opacity-60" : ""}`}
                            >
                              <input
                                type="checkbox"
                                checked={isSelected}
                                disabled={memberActionLoading}
                                onChange={(e) => {
                                  setSelectedEditMemberIds((previous) =>
                                    e.target.checked
                                      ? [...previous, userId]
                                      : previous.filter((id) => id !== userId)
                                  );
                                }}
                                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-indigo-500"
                              />

                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                                {availableUser.name?.charAt(0)?.toUpperCase() || "U"}
                              </div>

                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-semibold text-slate-800">
                                  {availableUser.name}
                                </p>
                                <p className="truncate text-xs text-slate-500">
                                  {availableUser.email}
                                </p>
                              </div>

                              <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-medium text-slate-600">
                                {availableUser.role}
                              </span>
                            </label>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={handleAddMembers}
                        disabled={selectedEditMemberIds.length === 0 || memberActionLoading}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <UserPlus size={17} />
                        {memberActionLoading
                          ? "Adding Members..."
                          : `Add ${selectedEditMemberIds.length || "Selected"} Member(s)`}
                      </button>
                    </div>
                  )}

                  {/* Member Success */}
                  {memberSuccess && (
                    <div className="mt-3 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                      {memberSuccess}
                    </div>
                  )}

                  {/* Member Error */}
                  {memberError && (
                    <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                      {memberError}
                    </div>
                  )}

                  {/* Current Members */}
                  <div className="mt-5">
                    <h4 className="mb-3 text-sm font-semibold text-slate-700">
                      Current Project Members
                    </h4>

                    {membersLoading ? (
                      <div className="rounded-xl bg-white p-5 text-center text-sm text-slate-500">
                        Loading project members...
                      </div>
                    ) : members.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-5 text-center">
                        <Users
                          size={28}
                          className="mx-auto text-slate-400"
                        />

                        <p className="mt-2 text-sm font-medium text-slate-600">
                          No members assigned yet
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          Select a user above to add the first member.
                        </p>
                      </div>
                    ) : (
                      <div className="max-h-56 space-y-2 overflow-y-auto">
                        {members.map((member) => (
                          <div
                            key={member.id}
                            className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                                {member.name?.charAt(0)?.toUpperCase() || "U"}
                              </div>

                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-slate-800">
                                  {member.name}
                                </p>

                                <p className="truncate text-xs text-slate-500">
                                  {member.email}
                                </p>

                                <span className="mt-1 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                                  {member.role}
                                </span>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleRemoveMember(member)}
                              disabled={memberActionLoading}
                              title={`Remove ${member.name}`}
                              className="flex shrink-0 items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                            >
                              <UserMinus size={15} />
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Modal Buttons */}
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                >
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
