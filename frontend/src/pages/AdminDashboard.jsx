
export default function AdminDashboard() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">
          Admin Dashboard
        </h1>
        <p className="mt-2 text-slate-500">
          Manage users, projects and overall workspace activity.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[
          ["User Management", "Manage registered users and their roles."],
          ["Project Management", "Monitor and manage all projects."],
          ["Workspace Overview", "View overall TaskFlow activity."]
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
