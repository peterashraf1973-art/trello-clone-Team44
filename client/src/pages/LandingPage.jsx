import { Link } from "react-router-dom";

const ABOUT_FEATURES = [
  {
    title: "Workspaces & Boards",
    text: "Create personal or group workspaces and organize tasks across boards like To Do, Doing, and Done.",
  },
  {
    title: "Cards, Labels & Due Dates",
    text: "Keep work moving with task cards, color labels, due dates, and card comments.",
  },
  {
    title: "Roles, Invites & Inbox",
    text: "Work with owner, admin, and member roles, handle invite requests and approvals, read system notifications, and message shared workspace members in one-to-one chats.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#f4f5f7] text-[#172b4d]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link to="/" className="text-xl font-bold tracking-tight text-[#0c66e4]">
            Orbito
          </Link>

          <nav className="flex items-center gap-3">
            <a
              href="#about"
              className="px-3 py-2 text-sm font-medium text-[#44546f] hover:text-[#172b4d]"
            >
              About
            </a>
            <Link
              to="/login"
              className="rounded-md px-4 py-2 text-sm font-semibold text-[#172b4d] hover:bg-slate-100"
            >
              Log in
            </Link>
            <Link
              to="/register"
              className="rounded-md bg-[#0c66e4] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0055cc]"
            >
              Register
            </Link>
          </nav>
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-6 py-16 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-[#172b4d] sm:text-5xl">
            Welcome to Orbito! Your Space to get things done.
          </h1>
          <p className="text-lg leading-relaxed text-[#44546f]">
            New to the website?{" "}
            <Link to="/register" className="font-semibold text-[#0c66e4] underline">
              Register for an account
            </Link>{" "}
            to get started, or{" "}
            <Link to="/login" className="font-semibold text-[#0c66e4] underline">
              log in
            </Link>{" "}
            if you already have one.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              to="/register"
              className="rounded-md bg-[#0c66e4] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0055cc]"
            >
              Register
            </Link>
            <Link
              to="/login"
              className="rounded-md border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-[#172b4d] hover:bg-slate-50"
            >
              Log in
            </Link>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
            Board Overview
          </p>
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-lg bg-slate-100 p-2.5">
              <p className="mb-2 text-xs font-bold text-slate-600">To Do</p>
              <div className="rounded bg-white p-2 text-xs font-medium shadow-xs">Build UI</div>
            </div>
            <div className="rounded-lg bg-slate-100 p-2.5">
              <p className="mb-2 text-xs font-bold text-slate-600">Doing</p>
              <div className="rounded bg-white p-2 text-xs font-medium shadow-xs">Build Backend</div>
            </div>
            <div className="rounded-lg bg-slate-100 p-2.5">
              <p className="mb-2 text-xs font-bold text-slate-600">Done</p>
              <div className="rounded bg-white p-2 text-xs font-medium shadow-xs">Setup Database</div>
            </div>
          </div>
        </div>
      </section>

      <section id="about" className="scroll-mt-20 border-t border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="text-2xl font-bold text-[#172b4d]">About</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#44546f]">
            Orbito helps individuals and teams structure work visually across workspaces,
            boards, and cards while keeping hierarchy in mind.
          </p>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {ABOUT_FEATURES.map((item) => (
              <div key={item.title} className="rounded-lg border border-slate-200 bg-[#f8f9fa] p-5">
                <h3 className="text-base font-bold text-[#172b4d]">{item.title}</h3>
                <p className="mt-2 text-sm text-[#44546f]">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}