
import { useEffect, useMemo, useState } from "react";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FolderKanban,
  Loader2,
  RefreshCw,
} from "lucide-react";

import projectService from "../services/projectService";
import taskService from "../services/taskService";

const getDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const parseTaskDate = (value) => {
  if (!value) return null;

  const parts = String(value).slice(0, 10).split("-");

  if (parts.length !== 3) return null;

  const [year, month, day] = parts.map(Number);

  if (!year || !month || !day) return null;

  const date = new Date(year, month - 1, day);

  return Number.isNaN(date.getTime()) ? null : date;
};

const formatDate = (value) => {
  const date = parseTaskDate(value);

  if (!date) return "No due date";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getStatusStyle = (status) => {
  switch (String(status || "").toUpperCase()) {
    case "COMPLETED":
      return "bg-emerald-100 text-emerald-700";

    case "IN_PROGRESS":
      return "bg-blue-100 text-blue-700";

    case "TODO":
    case "TO_DO":
      return "bg-amber-100 text-amber-700";

    default:
      return "bg-slate-100 text-slate-600";
  }
};

export default function Calendar() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [currentMonth, setCurrentMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });

  const [selectedDate, setSelectedDate] = useState(
    () => getDateKey(new Date())
  );

  const fetchCalendarTasks = async () => {
    setLoading(true);
    setError("");

    try {
      const projectData = await projectService.getAllProjects();

      const projects = Array.isArray(projectData)
        ? projectData
        : [];

      const projectTaskResults = await Promise.allSettled(
        projects.map(async (project) => {
          const taskData = await taskService.getTasksByProject(
            project.id
          );

          const projectTasks = Array.isArray(taskData)
            ? taskData
            : [];

          return projectTasks.map((task) => ({
            ...task,
            projectName:
              task.projectName || project.name || "Project",
          }));
        })
      );

      const taskMap = new Map();

      projectTaskResults.forEach((result) => {
        if (result.status === "fulfilled") {
          result.value.forEach((task) => {
            taskMap.set(String(task.id), task);
          });
        } else {
          console.error(
            "Unable to load tasks for one project:",
            result.reason
          );
        }
      });

      setTasks(Array.from(taskMap.values()));
    } catch (err) {
      console.error("Calendar loading error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load calendar tasks. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCalendarTasks();
  }, []);

  const monthName = currentMonth.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const daysInMonth = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth() + 1,
    0
  ).getDate();

  const firstDayOfMonth = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth(),
    1
  ).getDay();

  const calendarCells = useMemo(() => {
    return Array.from({ length: 42 }, (_, index) => {
      const dayNumber = index - firstDayOfMonth + 1;

      return new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth(),
        dayNumber
      );
    });
  }, [currentMonth, firstDayOfMonth]);

  const tasksByDate = useMemo(() => {
    const grouped = {};

    tasks.forEach((task) => {
      const date = parseTaskDate(task.dueDate);

      if (!date) return;

      const key = getDateKey(date);

      if (!grouped[key]) {
        grouped[key] = [];
      }

      grouped[key].push(task);
    });

    return grouped;
  }, [tasks]);

  const selectedTasks = tasksByDate[selectedDate] || [];

  const previousMonth = () => {
    setCurrentMonth(
      new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth() - 1,
        1
      )
    );
  };

  const nextMonth = () => {
    setCurrentMonth(
      new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth() + 1,
        1
      )
    );
  };

  const goToToday = () => {
    const today = new Date();

    setCurrentMonth(
      new Date(today.getFullYear(), today.getMonth(), 1)
    );

    setSelectedDate(getDateKey(today));
  };

  if (loading) {
    return (
      <div className="flex min-h-[350px] items-center justify-center">
        <div className="text-center">
          <Loader2
            size={32}
            className="mx-auto animate-spin text-blue-600"
          />
          <p className="mt-3 text-sm text-slate-500">
            Loading your calendar...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-6">

      {/* Page Heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
              <CalendarDays size={25} />
            </div>

            <div>
              <h1 className="text-2xl font-extrabold text-slate-800">
                Calendar
              </h1>

              <p className="text-sm text-slate-500">
                View your tasks and upcoming deadlines.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchCalendarTasks}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-3 text-sm font-semibold text-blue-700 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between">
          <p>{error}</p>

          <button
            type="button"
            onClick={fetchCalendarTasks}
            className="font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Calendar Card */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        {/* Calendar Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              {monthName}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {tasks.length} tasks loaded
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goToToday}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Today
            </button>

            <button
              type="button"
              onClick={previousMonth}
              aria-label="Previous month"
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
            >
              <ChevronLeft size={19} />
            </button>

            <button
              type="button"
              onClick={nextMonth}
              aria-label="Next month"
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
            >
              <ChevronRight size={19} />
            </button>
          </div>
        </div>

        {/* Weekdays */}
        <div className="grid grid-cols-7 border-b border-blue-100 bg-sky-50/60">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
            (day) => (
              <div
                key={day}
                className="py-3 text-center text-xs font-bold uppercase tracking-wide text-slate-500"
              >
                {day}
              </div>
            )
          )}
        </div>

        {/* Calendar Days */}
        <div className="grid grid-cols-7">
          {calendarCells.map((date, index) => {
            const dateKey = getDateKey(date);
            const isCurrentMonth =
              date.getMonth() === currentMonth.getMonth();

            const isSelected = dateKey === selectedDate;
            const isToday =
              dateKey === getDateKey(new Date());

            const dateTasks = tasksByDate[dateKey] || [];

            return (
              <button
                key={index}
                type="button"
                onClick={() => setSelectedDate(dateKey)}
                className={`min-h-[92px] border-b border-r border-slate-100 p-2 text-left transition duration-150 hover:bg-sky-50/70 sm:min-h-[110px] ${
                  !isCurrentMonth ? "bg-slate-50/70" : "bg-white"
                } ${
                  isSelected ? "bg-blue-50 ring-2 ring-inset ring-blue-500" : ""
                }`}
              >
                <div
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                    isToday
                      ? "bg-blue-600 text-white"
                      : isCurrentMonth
                        ? "text-slate-700"
                        : "text-slate-300"
                  }`}
                >
                  {date.getDate()}
                </div>

                {dateTasks.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {dateTasks.slice(0, 2).map((task) => (
                      <div
                        key={task.id}
                        className={`truncate rounded-md px-1.5 py-1 text-[9px] font-semibold sm:text-[11px] ${getStatusStyle(task.status)}`}
                      >
                        {task.title}
                      </div>
                    ))}

                    {dateTasks.length > 2 && (
                      <p className="text-[9px] font-semibold text-slate-500 sm:text-[10px]">
                        +{dateTasks.length - 2} more
                      </p>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day Tasks */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_3px_14px_rgba(15,23,42,0.04)] sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              Tasks for selected date
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {formatDate(selectedDate)}
            </p>
          </div>

          <span className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
            {selectedTasks.length} tasks
          </span>
        </div>

        {selectedTasks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center">
            <CalendarDays
              size={32}
              className="mx-auto text-slate-300"
            />

            <p className="mt-3 text-sm font-semibold text-slate-700">
              No tasks due on this date
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Select another date to view its tasks.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {selectedTasks.map((task) => (
              <div
                key={task.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 p-4 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-blue-600 ring-1 ring-inset ring-blue-100">
                    <FolderKanban size={19} />
                  </div>

                  <div className="min-w-0">
                    <h3 className="truncate font-bold text-slate-800">
                      {task.title || "Untitled task"}
                    </h3>

                    <p className="mt-1 truncate text-xs text-slate-500">
                      {task.projectName || "Project"}
                    </p>

                    <p className="mt-2 flex items-center gap-1 text-xs text-slate-500">
                      <Clock3 size={13} />
                      Due: {formatDate(task.dueDate)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                      task.status
                    )}`}
                  >
                    {String(task.status || "UNKNOWN").replaceAll(
                      "_",
                      " "
                    )}
                  </span>

                  {task.priority && (
                    <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-600">
                      {String(task.priority).replaceAll("_", " ")}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
