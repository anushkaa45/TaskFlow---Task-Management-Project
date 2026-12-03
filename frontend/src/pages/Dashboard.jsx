
import {
  FolderKanban,
  CheckCircle2,
  Clock3,
  Users,
  ArrowUpRight,
  MoreHorizontal,
} from "lucide-react";

const stats = [
  {
    title: "Total Projects",
    value: "12",
    change: "+2 this month",
    icon: FolderKanban,
    color: "bg-indigo-100 text-indigo-600",
  },
  {
    title: "Completed Tasks",
    value: "48",
    change: "+12% this week",
    icon: CheckCircle2,
    color: "bg-emerald-100 text-emerald-600",
  },
  {
    title: "Pending Tasks",
    value: "16",
    change: "5 due soon",
    icon: Clock3,
    color: "bg-amber-100 text-amber-600",
  },
  {
    title: "Team Members",
    value: "08",
    change: "Across all projects",
    icon: Users,
    color: "bg-sky-100 text-sky-600",
  },
];

const projects = [
  {
    name: "Website Redesign",
    category: "Design",
    progress: 75,
    color: "bg-indigo-500",
  },
  {
    name: "Mobile Application",
    category: "Development",
    progress: 55,
    color: "bg-sky-500",
  },
  {
    name: "Marketing Campaign",
    category: "Marketing",
    progress: 90,
    color: "bg-emerald-500",
  },
];

const tasks = [
  {
    name: "Design homepage",
    project: "Website Redesign",
    date: "Today",
    status: "In Progress",
  },
  {
    name: "API integration",
    project: "Mobile Application",
    date: "Tomorrow",
    status: "Pending",
  },
  {
    name: "Review campaign",
    project: "Marketing Campaign",
    date: "Nov 30",
    status: "Completed",
  },
];

export default function Dashboard() {
  return (
    <div className="space-y-8">

      {/* Statistics */}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div className={`rounded-xl p-3 ${stat.color}`}>
                  <Icon size={22} />
                </div>

                <button
                  aria-label={`More options for ${stat.title}`}
                  className="text-slate-400"
                >
                  <MoreHorizontal size={20} />
                </button>
              </div>

              <p className="mt-5 text-sm text-slate-500">
                {stat.title}
              </p>

              <h2 className="mt-1 text-3xl font-bold text-slate-800">
                {stat.value}
              </h2>

              <p className="mt-2 text-xs font-medium text-emerald-600">
                {stat.change}
              </p>
            </div>
          );
        })}
      </div>

      {/* Projects and Deadlines */}
      <div className="grid gap-6 xl:grid-cols-3">

        {/* Project Progress */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 xl:col-span-2">

          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-slate-800">
                Project Progress
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Track your ongoing projects
              </p>
            </div>

            <button className="flex items-center gap-1 text-sm font-semibold text-indigo-600">
              View all <ArrowUpRight size={16} />
            </button>
          </div>

          <div className="space-y-7">
            {projects.map((project) => (
              <div key={project.name}>

                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-800">
                      {project.name}
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                      {project.category}
                    </p>
                  </div>

                  <span className="text-sm font-bold text-slate-700">
                    {project.progress}%
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${project.color}`}
                    style={{ width: `${project.progress}%` }}
                  />
                </div>

              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Deadlines */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6">

          <h2 className="font-bold text-slate-800">
            Upcoming Deadlines
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Your next important dates
          </p>

          <div className="mt-6 space-y-5">
            {tasks.slice(0, 2).map((task) => (
              <div key={task.name} className="flex gap-3">

                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Clock3 size={20} />
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-slate-800">
                    {task.name}
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    {task.project}
                  </p>

                  <p className="mt-1 text-xs font-semibold text-indigo-600">
                    {task.date}
                  </p>
                </div>

              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Tasks */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">

        <div className="flex items-center justify-between p-6">
          <div>
            <h2 className="font-bold text-slate-800">
              Recent Tasks
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Your latest task updates
            </p>
          </div>

          <button className="text-sm font-semibold text-indigo-600">
            View all
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">

            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-6 py-4 font-semibold">Task</th>
                <th className="px-6 py-4 font-semibold">Project</th>
                <th className="px-6 py-4 font-semibold">Due Date</th>
                <th className="px-6 py-4 font-semibold">Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {tasks.map((task) => (
                <tr key={task.name}>

                  <td className="px-6 py-4 font-semibold text-slate-700">
                    {task.name}
                  </td>

                  <td className="px-6 py-4 text-slate-500">
                    {task.project}
                  </td>

                  <td className="px-6 py-4 text-slate-500">
                    {task.date}
                  </td>

                  <td className="px-6 py-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        task.status === "Completed"
                          ? "bg-emerald-50 text-emerald-700"
                          : task.status === "In Progress"
                          ? "bg-indigo-50 text-indigo-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {task.status}
                    </span>
                  </td>

                </tr>
              ))}
            </tbody>

          </table>
        </div>
      </div>

    </div>
  );
}
