import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  CheckSquare,
  Clock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  {
    icon: CheckSquare,
    title: 'Complete Task Lifecycle',
    description:
      'Create, prioritize, categorize, and track tasks from Pending to In Progress and Completed with clear due-date visibility.',
  },
  {
    icon: BarChart3,
    title: 'Live Productivity Analytics',
    description:
      'Monitor total workload, completion rate, high-priority focus items, and overdue alerts from a crisp SaaS dashboard.',
  },
  {
    icon: Clock,
    title: 'Smart Filtering & Sorting',
    description:
      'Instantly search across titles and descriptions, filter by priority or status, isolate overdue tasks, and sort by due date.',
  },
  {
    icon: ShieldCheck,
    title: 'User-Scoped JWT Security',
    description:
      'Bcrypt password hashing and JWT-protected Express endpoints ensure every user’s tasks remain strictly private.',
  },
];

export default function LandingPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="border-b border-slate-100 bg-white/80 backdrop-blur-md sticky top-0 z-20">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
              <CheckSquare className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight">
              Task<span className="text-indigo-600">Flow</span>
            </span>
          </Link>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:from-indigo-700 hover:to-violet-700 transition-all"
              >
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:from-indigo-700 hover:to-violet-700 transition-all"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden bg-gradient-to-b from-indigo-50/60 via-white to-slate-50 pt-16 pb-20 sm:pt-24 sm:pb-28">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700">
              <Sparkles className="h-3.5 w-3.5" />
              Smart Task Management System
            </span>

            <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Organize priorities, hit deadlines, and{' '}
              <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
                ship with clarity.
              </span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base text-slate-600 sm:text-lg">
              TaskFlow helps individuals and engineering teams capture tasks, balance High/Medium/Low
              priorities, spot overdue work early, and measure real completion progress.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link
                to={isAuthenticated ? '/dashboard' : '/register'}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-md hover:from-indigo-700 hover:to-violet-700 transition-all"
              >
                {isAuthenticated ? 'Go to Dashboard' : 'Create Free Account'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to={isAuthenticated ? '/tasks' : '/login'}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 transition-colors"
              >
                {isAuthenticated ? 'View All Tasks' : 'Sign In to Workspace'}
              </Link>
            </div>

            <div className="mx-auto mt-14 max-w-4xl rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xl">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 text-left">
                {[
                  { label: 'Total Tasks', value: '24', tone: 'text-slate-900' },
                  { label: 'Completed', value: '18', tone: 'text-emerald-600' },
                  { label: 'In Progress', value: '4', tone: 'text-indigo-600' },
                  { label: 'Completion Rate', value: '75%', tone: 'text-violet-600' },
                ].map((item) => (
                  <div key={item.label} className="rounded-xl bg-slate-50 p-4 border border-slate-100">
                    <p className="text-xs font-medium text-slate-500">{item.label}</p>
                    <p className={`mt-1 text-2xl font-bold ${item.tone}`}>{item.value}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50/50 px-4 py-3 text-xs text-indigo-800">
                <span className="inline-flex items-center gap-2 font-medium">
                  <CheckCircle2 className="h-4 w-4 text-indigo-600" />
                  MERN Stack: React + Vite + Tailwind + Express + MongoDB
                </span>
                <span className="hidden sm:inline font-semibold text-indigo-600">JWT Secured</span>
              </div>
            </div>
          </div>
        </section>

        <section className="py-20 bg-slate-50 border-t border-slate-200/70">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                Built for focused execution
              </h2>
              <p className="mt-2 text-sm text-slate-600 sm:text-base">
                Everything you need to plan work, prevent missed deadlines, and stay organized.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
              {FEATURES.map(({ icon: Icon, title, description }) => (
                <div
                  key={title}
                  className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm hover:shadow-md transition-all"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-slate-900">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-8 text-center text-xs text-slate-500">
        TaskFlow — Smart Task Management System · Built with the MERN Stack
      </footer>
    </div>
  );
}
