
export default function ManagerDashboard() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">
          Project Manager Dashboard
        </h1>
        <p className="mt-2 text-slate-500">
          Manage your projects, team members and deadlines.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[
          ["My Projects", "Track and manage assigned projects."],
          ["Team Members", "View and coordinate your project team."],
          ["Project Deadlines", "Monitor upcoming tasks and deadlines."]
        ].map(([title, description]) => (
          <div key={title} className="rounded-2xl border bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold">{title}</h2>
            <p className="mt-2 text-sm text-slate-500">{description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

