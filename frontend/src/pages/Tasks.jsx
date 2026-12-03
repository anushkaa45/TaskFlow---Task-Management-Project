
import { useEffect, useState } from "react";
import {
  ListTodo,
  Plus,
  CalendarDays,
  User,
  Flag,
  FolderKanban,
} from "lucide-react";
import taskService from "../services/taskService";

export default function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchTasks = async () => {
      try {
        const data = await taskService.getAllTasks();
        setTasks(data);
      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Unable to load tasks."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchTasks();
  }, []);

  const formatDate = (date) => {
    if (!date) return "Not specified";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const statusStyles = {
    TODO: "bg-orange-50 text-orange-700",
    IN_PROGRESS: "bg-indigo-50 text-indigo-700",
    COMPLETED: "bg-emerald-50 text-emerald-700",
  };

  const priorityStyles = {
    LOW: "bg-slate-100 text-slate-600",
    MEDIUM: "bg-amber-50 text-amber-700",
    HIGH: "bg-rose-50 text-rose-700",
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-800">
          My Tasks
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          View and manage your workspace tasks.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <ListTodo size={22} />
          </div>
          <div>
            <h2 className="font-bold text-slate-800">
              All Tasks
            </h2>
            <p className="text-sm text-slate-500">
              {tasks.length} tasks found
            </p>
          </div>
        </div>

        {loading ? (
          <p className="py-10 text-center text-slate-500">
            Loading tasks...
          </p>
        ) : error ? (
          <p className="rounded-xl bg-red-50 p-4 text-sm text-red-600">
            {error}
          </p>
        ) : tasks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 py-12 text-center">
            <ListTodo size={38} className="mx-auto text-slate-300" />
            <h3 className="mt-3 font-bold text-slate-700">
              No tasks available
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Tasks will appear here when they are created.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {tasks.map((task) => (
              <div
                key={task.id}
                className="flex flex-col gap-4 rounded-xl border border-slate-100 p-4 hover:border-indigo-200 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <ListTodo size={20} />
                  </div>

                  <div>
                    <h3 className="font-bold text-slate-800">
                      {task.title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      {task.description || "No description"}
                    </p>

                    <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-400">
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

                <div className="flex flex-wrap gap-2">
                  <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${statusStyles[task.status] || "bg-slate-100 text-slate-600"}`}>
                    {task.status?.replaceAll("_", " ")}
                  </span>
                  <span className={`flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold ${priorityStyles[task.priority] || "bg-slate-100 text-slate-600"}`}>
                    <Flag size={12} />
                    {task.priority || "NORMAL"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
