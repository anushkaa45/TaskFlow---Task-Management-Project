
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  LayoutDashboard,
  Users,
  CalendarDays,
  ShieldCheck,
  Zap,
  FolderKanban,
  CheckSquare,
} from "lucide-react";

const features = [
  {
    icon: FolderKanban,
    title: "Project Management",
    description:
      "Create projects, organize work, assign members, and monitor project progress.",
  },
  {
    icon: CheckSquare,
    title: "Task Management",
    description:
      "Create tasks, set priorities, track deadlines, and manage task status.",
  },
  {
    icon: Users,
    title: "Team Collaboration",
    description:
      "Manage team members, assign responsibilities, and work together efficiently.",
  },
  {
    icon: CalendarDays,
    title: "Schedule Management",
    description:
      "Keep track of project timelines, upcoming deadlines, and important activities.",
  },
  {
    icon: LayoutDashboard,
    title: "Role-Based Dashboards",
    description:
      "Dedicated dashboards for Admins, Project Managers, and Members.",
  },
  {
    icon: ShieldCheck,
    title: "Secure Authentication",
    description:
      "Access your workspace through secure login and Google authentication.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">

      {/* Navigation */}
      <nav className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">

          <Link to="/" className="flex items-center gap-3">
            <img
              src="/taskflow-logo-mark.png"
              alt="TaskFlow logo"
              className="h-10 w-10 object-contain"
            />

            <span className="text-2xl font-extrabold tracking-tight">
              Task<span className="text-sky-700">Flow</span>
            </span>
          </Link>

          <div className="hidden items-center gap-8 md:flex">
            <a
              href="#features"
              className="text-sm font-medium text-slate-600 hover:text-sky-700"
            >
              Features
            </a>

            <a
              href="#about"
              className="text-sm font-medium text-slate-600 hover:text-sky-700"
            >
              About
            </a>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/login"
              className="rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-sky-700 sm:px-4"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 sm:px-5"
            >
              Get Started
              <ArrowRight size={17} />
            </Link>
          </div>

        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-50">

        {/* Reduced vertical spacing */}
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-12 md:grid-cols-2 md:py-16">

          {/* Hero Content */}
          <div>

            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-sky-200 bg-white px-4 py-2 text-sm font-semibold text-sky-800">
              <Zap size={16} />
              Simplify the way your team works
            </div>

            <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">
              Plan better.
              <br />
              Work smarter.
              <br />
              <span className="text-sky-700">
                Achieve more.
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
              TaskFlow brings projects, tasks, team collaboration, and
              progress tracking together in one organized workspace.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">

              <Link
                to="/register"
                className="flex items-center gap-2 rounded-xl bg-sky-600 px-7 py-4 font-semibold text-white shadow-md shadow-sky-100 transition hover:-translate-y-0.5 hover:bg-sky-700"
              >
                Create Account
                <ArrowRight size={19} />
              </Link>

              <a
                href="#features"
                className="rounded-xl border border-slate-300 bg-white px-7 py-4 font-semibold text-slate-700 transition hover:border-sky-300 hover:text-sky-700"
              >
                Explore Features
              </a>

            </div>

            <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-600">

              <span className="flex items-center gap-2">
                <CheckCircle2 size={17} className="text-sky-700" />
                Organized Workflows
              </span>

              <span className="flex items-center gap-2">
                <CheckCircle2 size={17} className="text-sky-700" />
                Team Collaboration
              </span>

            </div>

          </div>

          {/* Dashboard Preview */}
          <div className="relative">

            <div className="absolute -inset-5 rounded-[2rem] bg-sky-100/60 blur-3xl" />

            <div className="relative rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl shadow-slate-900/5 sm:p-7">

              <div className="flex items-center justify-between border-b border-slate-100 pb-5">

                <div>
                  <p className="text-sm text-slate-500">
                    Workspace Overview
                  </p>

                  <h2 className="mt-1 text-xl font-bold">
                    Project Dashboard
                  </h2>
                </div>

                <div className="rounded-xl bg-sky-50 p-3 text-sky-700">
                  <LayoutDashboard size={24} />
                </div>

              </div>

              <div className="mt-6 grid grid-cols-2 gap-4">

                {[
                  ["Total Projects", "12"],
                  ["Active Tasks", "28"],
                  ["Team Members", "08"],
                  ["Completed", "18"],
                ].map(([label, value]) => (

                  <div
                    key={label}
                    className="rounded-xl border border-slate-100 bg-slate-50 p-4"
                  >
                    <p className="text-sm text-slate-500">
                      {label}
                    </p>

                    <p className="mt-2 text-3xl font-bold text-slate-900">
                      {value}
                    </p>
                  </div>

                ))}

              </div>

              <div className="mt-6 rounded-xl border border-slate-100 p-5">

                <div className="mb-4 flex items-center justify-between">

                  <h3 className="font-semibold">
                    Project Progress
                  </h3>

                  <span className="text-sm font-semibold text-sky-700">
                    75%
                  </span>

                </div>

                <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full w-3/4 rounded-full bg-sky-600" />
                </div>

                <p className="mt-3 text-xs text-slate-500">
                  Sample dashboard preview
                </p>

              </div>

            </div>

          </div>

        </div>
      </section>

      {/* Features Section */}
      <section
        id="features"
        className="scroll-mt-20 px-6 py-24"
      >
        <div className="mx-auto max-w-7xl">

          <div className="mx-auto max-w-2xl text-center">

            <p className="font-semibold uppercase tracking-widest text-sky-700">
              Features
            </p>

            <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Everything your team needs
            </h2>

            <p className="mt-4 leading-7 text-slate-500">
              Manage your complete project workflow through one simple and
              organized platform.
            </p>

          </div>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">

            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <div
                  key={feature.title}
                  className="rounded-2xl border border-slate-200 bg-white p-7 transition hover:-translate-y-1 hover:border-sky-200 hover:shadow-xl hover:shadow-sky-100/60"
                >

                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                    <Icon size={24} />
                  </div>

                  <h3 className="mt-5 text-lg font-bold">
                    {feature.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-slate-500">
                    {feature.description}
                  </p>

                </div>
              );
            })}

          </div>

        </div>
      </section>

      {/* About Section */}
      <section
        id="about"
        className="bg-slate-50 px-6 py-20"
      >
        <div className="mx-auto grid max-w-7xl items-center gap-10 md:grid-cols-2">

          <div>

            <p className="font-semibold uppercase tracking-widest text-sky-700">
              About TaskFlow
            </p>

            <h2 className="mt-3 text-3xl font-extrabold">
              One workspace. Better teamwork.
            </h2>

            <p className="mt-5 leading-8 text-slate-600">
              TaskFlow is a role-based project and task management platform
              designed to help teams organize their work, manage
              responsibilities, and monitor progress.
            </p>

          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">

            <h3 className="text-xl font-bold">
              Built for different roles
            </h3>

            <div className="mt-6 space-y-5">

              {[
                ["Admin", "Manage users and oversee the workspace."],
                ["Project Manager", "Organize projects and coordinate teams."],
                ["Member", "View assigned work and update task progress."],
              ].map(([role, description]) => (

                <div key={role} className="flex gap-3">

                  <CheckCircle2
                    className="mt-1 shrink-0 text-sky-700"
                    size={20}
                  />

                  <div>
                    <p className="font-semibold">
                      {role}
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                      {description}
                    </p>
                  </div>

                </div>

              ))}

            </div>

          </div>

        </div>
      </section>

      {/* Call To Action */}
      <section className="bg-sky-700 px-6 py-20 text-center text-white">

        <h2 className="text-3xl font-extrabold sm:text-4xl">
          Ready to organize your workflow?
        </h2>

        <p className="mx-auto mt-4 max-w-xl leading-7 text-sky-100">
          Sign in to your TaskFlow workspace and manage your projects
          more efficiently.
        </p>

        <Link
          to="/register"
          className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-7 py-4 font-bold text-sky-800 transition hover:bg-sky-50"
        >
          Create Your Account
          <ArrowRight size={18} />
        </Link>

      </section>

      {/* Footer */}
      <footer className="bg-slate-950 px-6 py-8 text-center text-sm text-slate-400">

        <p>
          © {new Date().getFullYear()} TaskFlow. All rights reserved.
        </p>

        <p className="mt-2">
          Plan better. Work smarter. Achieve more.
        </p>

      </footer>

    </div>
  );
}
