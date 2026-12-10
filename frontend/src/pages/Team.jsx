import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Users,
  Search,
  ShieldCheck,
  UserRound,
  BriefcaseBusiness,
  FolderKanban,
  RefreshCw,
  Loader2,
  Mail,
  Info,
  Eye,
  X,
  CalendarDays,
  Hash,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

import userService from "../services/userService";
import projectService from "../services/projectService";
import projectMemberService from "../services/projectMemberService";

const roleStyles = {
  ADMIN: "bg-violet-100 text-violet-700",
  PROJECT_MANAGER: "bg-blue-100 text-blue-700",
  MEMBER: "bg-indigo-100 text-indigo-700",
};

const roleFilters = [
  { id: "ALL", label: "All" },
  { id: "ADMIN", label: "Admins" },
  { id: "PROJECT_MANAGER", label: "Project Managers" },
  { id: "MEMBER", label: "Members" },
];

const formatRole = (role) =>
  String(role || "MEMBER").replaceAll("_", " ");

const formatDate = (date) => {
  if (!date) return null;

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return null;
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
};

export default function Team() {
  const { user } = useAuth();

  const isAdmin = user?.role === "ADMIN";

  const [members, setMembers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");

  // Profile photo URLs for team members
  const [memberPhotoUrls, setMemberPhotoUrls] = useState({});

  // Expanded project lists
  const [expandedMembers, setExpandedMembers] = useState(
    () => new Set()
  );

  // Selected member for profile popup
  const [selectedMember, setSelectedMember] = useState(null);

  // Expand or collapse projects
  const toggleProjects = (memberId) => {
    setExpandedMembers((current) => {
      const updated = new Set(current);
      const id = String(memberId);

      if (updated.has(id)) {
        updated.delete(id);
      } else {
        updated.add(id);
      }

      return updated;
    });
  };

  // Load profile photos using authenticated API
  useEffect(() => {
    let cancelled = false;
    const generatedUrls = [];

    setMemberPhotoUrls({});

    const loadMemberPhotos = async () => {
      const membersWithPhotos = members.filter(
        (member) =>
          member.id &&
          member.profilePhotoUrl
      );

      if (membersWithPhotos.length === 0) {
        return;
      }

      // Fetch all available profile photos
      const results = await Promise.allSettled(
        membersWithPhotos.map((member) =>
          userService.getProfilePhoto(member.id)
        )
      );

      if (cancelled) return;

      const photoMap = {};

      results.forEach((result, index) => {
        if (result.status !== "fulfilled") {
          return;
        }

        try {
          const imageUrl = URL.createObjectURL(result.value);

          generatedUrls.push(imageUrl);

          const memberId = String(
            membersWithPhotos[index].id
          );

          photoMap[memberId] = imageUrl;
        } catch (error) {
          console.error(
            "Unable to display member profile photo:",
            error
          );
        }
      });

      if (!cancelled) {
        setMemberPhotoUrls(photoMap);
      }
    };

    loadMemberPhotos();

    // Clean up generated image URLs
    return () => {
      cancelled = true;

      generatedUrls.forEach((url) => {
        URL.revokeObjectURL(url);
      });
    };
  }, [members]);

  // Close popup using Escape key
  useEffect(() => {
    if (!selectedMember) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setSelectedMember(null);
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [selectedMember]);

  // Fetch team members
  const fetchTeam = useCallback(
    async (showRefresh = false) => {
      try {
        if (showRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError("");
        setWarning("");

        const projectData =
          await projectService.getAllProjects();

        const accessibleProjects = Array.isArray(projectData)
          ? projectData
          : [];

        const membershipResults = await Promise.allSettled(
          accessibleProjects.map((project) =>
            projectMemberService.getProjectMembers(project.id)
          )
        );

        const memberMap = new Map();

        let failedProjectRequests = 0;

        membershipResults.forEach((result, index) => {
          if (result.status !== "fulfilled") {
            failedProjectRequests++;
            return;
          }

          const project = accessibleProjects[index];

          const projectMembers = Array.isArray(result.value)
            ? result.value
            : [];

          projectMembers.forEach((member) => {
            const memberId = String(member.id);

            if (!memberMap.has(memberId)) {
              memberMap.set(memberId, {
                ...member,
                projects: [],
              });
            }

            const existingMember = memberMap.get(memberId);

            const alreadyAdded = existingMember.projects.some(
              (item) =>
                String(item.id) === String(project.id)
            );

            if (!alreadyAdded) {
              existingMember.projects.push({
                id: project.id,
                name: project.name,
              });
            }
          });
        });

        let finalMembers = [];

        if (isAdmin) {
          // Admin can view all registered users
          const allUsers = await userService.getAllUsers();

          const safeUsers = Array.isArray(allUsers)
            ? allUsers
            : [];

          finalMembers = safeUsers.map((member) => {
            const membership = memberMap.get(
              String(member.id)
            );

            return {
              ...member,
              projects: membership?.projects || [],
            };
          });
        } else {
          // Other roles see members of accessible projects
          finalMembers = Array.from(memberMap.values());

          // Include the currently logged-in user
          if (
            user?.id &&
            !finalMembers.some(
              (member) =>
                String(member.id) === String(user.id)
            )
          ) {
            finalMembers.push({
              ...user,
              projects: [],
            });
          }
        }

        finalMembers.sort((a, b) =>
          String(a.name || "").localeCompare(
            String(b.name || "")
          )
        );

        setMembers(finalMembers);

        if (failedProjectRequests > 0) {
          setWarning(
            `Could not load members from ${failedProjectRequests} project(s). Some team information may be missing.`
          );
        }
      } catch (err) {
        console.error("Team loading failed:", err);

        setError(
          err.response?.data?.message ||
            "Unable to load team members. Please try again."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [isAdmin, user]
  );

  useEffect(() => {
    fetchTeam();
  }, [fetchTeam]);

  // Team statistics
  const statistics = useMemo(
    () => ({
      total: members.length,

      admins: members.filter(
        (member) => member.role === "ADMIN"
      ).length,

      managers: members.filter(
        (member) => member.role === "PROJECT_MANAGER"
      ).length,

      employees: members.filter(
        (member) => member.role === "MEMBER"
      ).length,
    }),
    [members]
  );

  // Search and role filtering
  const filteredMembers = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return members.filter((member) => {
      const matchesSearch =
        !query ||
        [member.name, member.email, member.role]
          .filter(Boolean)
          .some((value) =>
            String(value).toLowerCase().includes(query)
          );

      const matchesRole =
        roleFilter === "ALL" ||
        member.role === roleFilter;

      return matchesSearch && matchesRole;
    });
  }, [members, searchTerm, roleFilter]);

  // Create initials
  const getInitials = (name) => {
    return String(name || "User")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2
          size={34}
          className="animate-spin text-indigo-600"
        />
      </div>
    );
  }

  return (
    <div className="space-y-7">

      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            Team
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Discover and manage people in your TaskFlow workspace.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchTeam(true)}
          disabled={refreshing}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
        >
          {refreshing ? (
            <Loader2
              size={18}
              className="animate-spin"
            />
          ) : (
            <RefreshCw size={18} />
          )}

          Refresh
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between">
          <p>{error}</p>

          <button
            type="button"
            onClick={() => fetchTeam(true)}
            className="font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Warning */}
      {warning && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700">
          {warning}
        </div>
      )}

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {/* Total Members */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Total Members
              </p>

              <h2 className="mt-2 text-3xl font-extrabold text-slate-800">
                {statistics.total}
              </h2>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
              <Users size={24} />
            </div>
          </div>
        </div>

        {/* Administrators */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Administrators
              </p>

              <h2 className="mt-2 text-3xl font-extrabold text-slate-800">
                {statistics.admins}
              </h2>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-100 text-violet-600">
              <ShieldCheck size={24} />
            </div>
          </div>
        </div>

        {/* Project Managers */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Project Managers
              </p>

              <h2 className="mt-2 text-3xl font-extrabold text-slate-800">
                {statistics.managers}
              </h2>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
              <BriefcaseBusiness size={24} />
            </div>
          </div>
        </div>

        {/* Members */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Team Members
              </p>

              <h2 className="mt-2 text-3xl font-extrabold text-slate-800">
                {statistics.employees}
              </h2>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-100 text-sky-600">
              <UserRound size={24} />
            </div>
          </div>
        </div>

      </div>

      {/* Search and Filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

        <div className="relative">
          <Search
            size={19}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="text"
            value={searchTerm}
            onChange={(event) =>
              setSearchTerm(event.target.value)
            }
            placeholder="Search by name or email..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        {/* Role Tabs */}
        <div className="mt-4">
          <div
            className="flex flex-wrap gap-2"
            role="tablist"
            aria-label="Filter team members by role"
          >
            {roleFilters.map((filter) => (
              <button
                key={filter.id}
                type="button"
                role="tab"
                aria-selected={roleFilter === filter.id}
                onClick={() => setRoleFilter(filter.id)}
                className={`rounded-full px-4 py-2.5 text-xs font-semibold transition ${
                  roleFilter === filter.id
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

      </div>

      {/* Members Heading */}
      <div>
        <h2 className="text-xl font-bold text-slate-800">
          Team Members
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Showing {filteredMembers.length} of {members.length} people
        </p>
      </div>

      {/* Member Cards */}
      {filteredMembers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Users
            size={42}
            className="mx-auto text-slate-300"
          />

          <h3 className="mt-4 text-lg font-bold text-slate-700">
            No team members found
          </h3>

          <p className="mt-2 text-sm text-slate-500">
            Try changing your search or selected role.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">

          {filteredMembers.map((member) => {
            const memberRole = member.role || "MEMBER";
            const allProjects = member.projects || [];

            const isExpanded = expandedMembers.has(
              String(member.id)
            );

            const visibleProjects = isExpanded
              ? allProjects
              : allProjects.slice(0, 2);

            const remainingCount = allProjects.length - 2;

            const photoUrl =
              memberPhotoUrls[String(member.id)];

            return (
              <div
                key={member.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg"
              >

                {/* Member Details */}
                <div className="flex items-center gap-4">

                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-lg font-extrabold text-white shadow-sm">

                    {photoUrl ? (
                      <img
                        src={photoUrl}
                        alt={`${member.name} profile`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      getInitials(member.name)
                    )}

                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-base font-bold text-slate-800">
                      {member.name || "Unknown User"}
                    </h3>

                    <div className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                      <Mail size={14} />

                      <span className="truncate">
                        {member.email || "No email available"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Role */}
                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Role
                  </span>

                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                      roleStyles[memberRole] ||
                      "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {formatRole(memberRole)}
                  </span>
                </div>

                {/* Associated Projects */}
                <div className="mt-4 border-t border-slate-100 pt-4">

                  <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-600">
                    <FolderKanban
                      size={17}
                      className="text-indigo-500"
                    />

                    Associated Projects

                    <span className="ml-auto rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-600">
                      {allProjects.length}
                    </span>
                  </div>

                  {allProjects.length > 0 ? (
                    <div className="flex flex-wrap gap-2">

                      {visibleProjects.map((project) => (
                        <span
                          key={project.id}
                          title={project.name}
                          className="max-w-full truncate rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600"
                        >
                          {project.name}
                        </span>
                      ))}

                      {allProjects.length > 2 && (
                        <button
                          type="button"
                          onClick={() =>
                            toggleProjects(member.id)
                          }
                          aria-expanded={isExpanded}
                          className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-600 transition hover:bg-indigo-100"
                        >
                          {isExpanded
                            ? "Show less"
                            : `+${remainingCount} more`}
                        </button>
                      )}

                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">
                      No project assigned
                    </p>
                  )}

                </div>

                {/* View Profile */}
                <div className="mt-5 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => setSelectedMember(member)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-200 px-4 py-2.5 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50"
                  >
                    <Eye size={17} />
                    View Profile
                  </button>
                </div>

              </div>
            );
          })}

        </div>
      )}

      {/* Responsive View Profile Modal */}
      {selectedMember && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-sm sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedMember(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="member-profile-title"
            className="my-auto flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >

            {/* Modal Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-slate-100 p-5 sm:p-6">
              <div>
                <h2
                  id="member-profile-title"
                  className="text-xl font-extrabold text-slate-800"
                >
                  Member Profile
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Account and project information
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedMember(null)}
                aria-label="Close profile"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={21} />
              </button>
            </div>

            {/* Scrollable Profile Content */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">

              {/* Profile Identity */}
              <div className="border-b border-slate-100 p-6 text-center">

                <div className="mx-auto flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-2xl font-extrabold text-white shadow-lg">

                  {memberPhotoUrls[
                    String(selectedMember.id)
                  ] ? (
                    <img
                      src={
                        memberPhotoUrls[
                          String(selectedMember.id)
                        ]
                      }
                      alt={`${selectedMember.name} profile`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    getInitials(selectedMember.name)
                  )}

                </div>

                <h3 className="mt-4 text-xl font-extrabold text-slate-800">
                  {selectedMember.name || "Unknown User"}
                </h3>

                <p className="mt-1 break-all text-sm text-slate-500">
                  {selectedMember.email || "No email available"}
                </p>

                <span
                  className={`mt-3 inline-flex rounded-full px-3 py-1.5 text-xs font-bold ${
                    roleStyles[selectedMember.role] ||
                    "bg-slate-100 text-slate-700"
                  }`}
                >
                  {formatRole(selectedMember.role)}
                </span>
              </div>

              {/* Profile Information */}
              <div className="space-y-4 p-5 sm:p-6">

                {/* User ID */}
                <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
                    <Hash size={19} />
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase text-slate-400">
                      User ID
                    </p>

                    <p className="mt-1 font-semibold text-slate-800">
                      #{selectedMember.id}
                    </p>
                  </div>
                </div>

                {/* Account Created */}
                {selectedMember.createdAt && (
                  <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                      <CalendarDays size={19} />
                    </div>

                    <div>
                      <p className="text-xs font-semibold uppercase text-slate-400">
                        Account Created
                      </p>

                      <p className="mt-1 font-semibold text-slate-800">
                        {formatDate(selectedMember.createdAt) ||
                          "Not available"}
                      </p>
                    </div>
                  </div>
                )}

                {/* Associated Projects */}
                <div className="rounded-xl border border-slate-200 p-4">

                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FolderKanban
                        size={18}
                        className="text-indigo-600"
                      />

                      <h4 className="font-bold text-slate-800">
                        Associated Projects
                      </h4>
                    </div>

                    <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-600">
                      {selectedMember.projects?.length || 0}
                    </span>
                  </div>

                  {selectedMember.projects?.length > 0 ? (
                    <div className="space-y-2">
                      {selectedMember.projects.map((project) => (
                        <div
                          key={project.id}
                          className="flex items-center gap-3 rounded-lg bg-slate-50 p-3"
                        >
                          <FolderKanban
                            size={17}
                            className="shrink-0 text-slate-400"
                          />

                          <span className="break-words text-sm font-medium text-slate-700">
                            {project.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400">
                      This user is not assigned to any accessible project.
                    </p>
                  )}

                </div>

              </div>
            </div>

            {/* Fixed Modal Footer */}
            <div className="shrink-0 border-t border-slate-100 bg-slate-50 p-4">
              <button
                type="button"
                onClick={() => setSelectedMember(null)}
                className="w-full rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                Close Profile
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center gap-2 rounded-xl border border-indigo-100 bg-indigo-50 p-4 text-sm text-indigo-800">
        <Info size={18} />

        {isAdmin
          ? "As an Admin, you can view all registered TaskFlow users."
          : "You can view team members from projects accessible to your account."}
      </div>

    </div>
  );
}