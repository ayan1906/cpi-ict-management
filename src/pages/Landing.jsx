import { useEffect } from "react";
import {
  ArrowRight,
  CalendarDays,
  Code2,
  Cpu,
  History,
  LayoutDashboard,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Moon,
  Palette,
  ShieldCheck,
  Sun,
  Terminal,
  Users,
  Wallet,
} from "lucide-react";
import { motion } from "motion/react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import {
  EASE_SMOOTH,
  fadeUpItem,
  staggerContainer,
} from "../lib/motionVariants";
import { isSupabaseConfigured } from "../lib/supabaseClient";
import {
  selectAuthUser,
  selectHasDashboardAccess,
  selectUserProfile,
  signOutUser,
} from "../store/slices/authSlice";
import { fetchSettings, selectClubSettings } from "../store/slices/settingsSlice";
import { selectTheme, toggleTheme } from "../store/slices/uiSlice";

const programs = [
  {
    icon: Code2,
    color: "text-sky-600 dark:text-sky-400",
    bg: "bg-sky-50 dark:bg-sky-500/10",
    title: "Web & Software Engineering",
    description:
      "Hands-on bootcamps covering React, backend APIs, databases, and collaborative Git workflows.",
  },
  {
    icon: Terminal,
    color: "text-emerald-600 dark:text-emerald-400",
    bg: "bg-emerald-50 dark:bg-emerald-500/10",
    title: "Competitive Programming",
    description:
      "Weekly problem-solving sessions, algorithms, and inter-polytechnic coding contests.",
  },
  {
    icon: Palette,
    color: "text-violet-600 dark:text-violet-400",
    bg: "bg-violet-50 dark:bg-violet-500/10",
    title: "UI/UX & Creative Tech",
    description:
      "Modern interface design, prototyping, and event media production for campus initiatives.",
  },
  {
    icon: Cpu,
    color: "text-amber-600 dark:text-amber-400",
    bg: "bg-amber-50 dark:bg-amber-500/10",
    title: "Networking & IT Support",
    description:
      "Practical lab workshops on systems administration, cybersecurity basics, and hardware.",
  },
];

const managementHighlights = [
  {
    icon: LayoutDashboard,
    title: "Main President Dashboard",
    description:
      "A unified command center for tracking members, activities, tasks, donations, and club finances in real time.",
  },
  {
    icon: ShieldCheck,
    title: "Main Admin Access Control",
    description:
      "The Main Admin manages who is an Admin, sees who logged in with email, and controls dashboard access.",
  },
  {
    icon: History,
    title: "Full Change History",
    description:
      "Every email login, create, edit, delete, and permission change made by any user is recorded in the History log.",
  },
  {
    icon: Wallet,
    title: "Transparent Ledger & Fees",
    description:
      "Monthly donations, course fees, and club expenses stay linked and exportable as CSV reports.",
  },
];

const portalFeatures = [
  {
    icon: Users,
    iconColor: "text-sky-600 dark:text-sky-400",
    title: "Members & Panel",
    subtitle: "Committee & student directory",
  },
  {
    icon: CalendarDays,
    iconColor: "text-emerald-600 dark:text-emerald-400",
    title: "Events & Courses",
    subtitle: "Activities, meetings & roll",
  },
  {
    icon: Wallet,
    iconColor: "text-violet-600 dark:text-violet-400",
    title: "Club Finance",
    subtitle: "Donations, fees & ledger",
  },
  {
    icon: History,
    iconColor: "text-amber-500 dark:text-amber-400",
    title: "Audit History",
    subtitle: "Every login & edit tracked",
  },
];

export default function Landing() {
  const dispatch = useDispatch();
  const theme = useSelector(selectTheme);
  const settings = useSelector(selectClubSettings);
  const user = useSelector(selectAuthUser);
  const profile = useSelector(selectUserProfile);
  const hasAccess = useSelector(selectHasDashboardAccess);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    root.style.colorScheme = theme;
    window.localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    if (isSupabaseConfigured) {
      dispatch(fetchSettings());
    }
  }, [dispatch]);

  const roleLabel =
    profile?.role === "president"
      ? "Main Admin"
      : profile?.role === "admin"
        ? "Admin"
        : "Member";

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 transition-colors dark:bg-[#091723] dark:text-slate-100">
      <motion.header
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: EASE_SMOOTH }}
        className="sticky top-0 z-20 border-b border-gray-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-[#091723]/90"
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-3">
            <img
              src="/logo.jpg"
              alt={settings.clubName}
              className="h-9 w-9 rounded-full object-cover ring-1 ring-gray-200 dark:ring-slate-700"
            />
            <div>
              <p className="text-sm font-bold tracking-tight text-gray-900 dark:text-white">
                {settings.clubName}
              </p>
              <p className="text-[11px] text-gray-500 dark:text-slate-400">
                {settings.campus}
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-gray-600 md:flex dark:text-slate-300">
            <a
              href="#about"
              className="transition-colors hover:text-gray-900 dark:hover:text-white"
            >
              About
            </a>
            <a
              href="#programs"
              className="transition-colors hover:text-gray-900 dark:hover:text-white"
            >
              Programs
            </a>
            <a
              href="#portal"
              className="transition-colors hover:text-gray-900 dark:hover:text-white"
            >
              Club Portal
            </a>
            <a
              href="#contact"
              className="transition-colors hover:text-gray-900 dark:hover:text-white"
            >
              Contact
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => dispatch(toggleTheme())}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-700 transition-colors hover:bg-gray-100 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700"
              aria-label={
                theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
              }
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </motion.button>

            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#010737] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#020c54] dark:border dark:border-slate-700"
                >
                  <span>
                    {hasAccess ? "President's Dashboard" : "Access Status"}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => dispatch(signOutUser())}
                  className="inline-flex h-9 items-center justify-center rounded-lg border border-gray-200 bg-white px-2.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-lg bg-[#010737] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#020c54] sm:text-sm dark:border dark:border-slate-700"
              >
                <LogIn className="h-4 w-4" />
                <span>Sign In</span>
              </Link>
            )}
          </div>
        </div>
      </motion.header>

      <main>
        <section
          id="about"
          className="mx-auto max-w-6xl px-4 pt-12 pb-14 sm:px-6 sm:pt-16 sm:pb-20"
        >
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <motion.div
              variants={staggerContainer(0.08, 0.05)}
              initial="hidden"
              animate="visible"
              className="lg:col-span-7"
            >
              <motion.div
                variants={fadeUpItem}
                className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300"
              >
                <span>{settings.campus}</span>
                {settings.session ? (
                  <span>&middot; {settings.session}</span>
                ) : null}
              </motion.div>

              <motion.h1
                variants={fadeUpItem}
                className="mt-4 text-3xl font-bold tracking-tight text-gray-900 sm:text-5xl dark:text-white"
              >
                Learn, Build, and Lead with{" "}
                <span className="text-sky-600 dark:text-sky-400">
                  {settings.clubName}
                </span>
              </motion.h1>

              <motion.p
                variants={fadeUpItem}
                className="mt-4 max-w-2xl text-base leading-relaxed text-gray-600 dark:text-slate-300"
              >
                The official student technology community of Chattogram
                Polytechnic Institute. We host practical workshops, training
                courses, coding sessions, and collaborative campus projects while
                keeping club operations transparent and organized.
              </motion.p>

              <motion.div
                variants={fadeUpItem}
                className="mt-7 flex flex-wrap items-center gap-3"
              >
                {user ? (
                  <Link
                    to="/dashboard"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#010737] px-5 py-3 text-sm font-medium text-white transition-transform hover:-translate-y-0.5 hover:bg-[#020c54] dark:border dark:border-slate-700"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    <span>
                      {hasAccess
                        ? "Open President's Dashboard"
                        : "Check Dashboard Access"}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#010737] px-5 py-3 text-sm font-medium text-white transition-transform hover:-translate-y-0.5 hover:bg-[#020c54] dark:border dark:border-slate-700"
                  >
                    <LogIn className="h-4 w-4" />
                    <span>Login with Email</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}

                <a
                  href="#programs"
                  className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-5 py-3 text-sm font-medium text-gray-700 transition-all hover:-translate-y-0.5 hover:bg-gray-100 dark:border-slate-700 dark:bg-[#0d1f30] dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <span>Explore Programs</span>
                </a>
              </motion.div>

              {user && profile && (
                <motion.div
                  variants={fadeUpItem}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg border border-gray-200/80 bg-white px-3.5 py-2 text-xs text-gray-600 dark:border-slate-800 dark:bg-[#0d1f30] dark:text-slate-300"
                >
                  <span>
                    Signed in as{" "}
                    <strong className="text-gray-900 dark:text-white">
                      {profile.email || user.email}
                    </strong>
                  </span>
                  <span className="rounded bg-sky-100 px-1.5 py-0.5 font-semibold text-sky-700 dark:bg-sky-500/20 dark:text-sky-300">
                    {roleLabel}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 font-medium ${
                      hasAccess
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                        : "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"
                    }`}
                  >
                    {hasAccess ? "Dashboard Access Active" : "Pending Access"}
                  </span>
                </motion.div>
              )}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.45, delay: 0.15, ease: EASE_SMOOTH }}
              className="lg:col-span-5"
            >
              <div className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#0d1f30]">
                <div className="flex items-center gap-3.5 border-b border-gray-100 pb-4 dark:border-slate-800">
                  <img
                    src="/logo.jpg"
                    alt={settings.clubName}
                    className="h-12 w-12 rounded-xl object-cover"
                  />
                  <div>
                    <h2 className="text-base font-semibold text-gray-900 dark:text-white">
                      {settings.clubName} Portal
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-slate-400">
                      {settings.tagline} &middot; Email Auth via Supabase
                    </p>
                  </div>
                </div>

                <motion.div
                  variants={staggerContainer(0.06, 0.2)}
                  initial="hidden"
                  animate="visible"
                  className="mt-4 grid grid-cols-2 gap-3"
                >
                  {portalFeatures.map((feat) => {
                    const Icon = feat.icon;
                    return (
                      <motion.div
                        key={feat.title}
                        variants={fadeUpItem}
                        whileHover={{ y: -2 }}
                        transition={{ duration: 0.18 }}
                        className="rounded-xl bg-gray-50 p-3.5 transition-colors hover:bg-gray-100/80 dark:bg-[#091723] dark:hover:bg-slate-800/70"
                      >
                        <Icon className={`h-5 w-5 ${feat.iconColor}`} />
                        <p className="mt-2 text-sm font-semibold text-gray-900 dark:text-white">
                          {feat.title}
                        </p>
                        <p className="mt-0.5 text-xs text-gray-500 dark:text-slate-400">
                          {feat.subtitle}
                        </p>
                      </motion.div>
                    );
                  })}
                </motion.div>
              </div>
            </motion.div>
          </div>
        </section>

        <section
          id="programs"
          className="border-t border-gray-200/80 bg-white py-14 dark:border-slate-800 dark:bg-[#0b1b2b]"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.35, ease: EASE_SMOOTH }}
              className="max-w-2xl"
            >
              <p className="text-xs font-semibold tracking-wider text-sky-600 uppercase dark:text-sky-400">
                What We Focus On
              </p>
              <h2 className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                Core Club Tracks &amp; Workshops
              </h2>
              <p className="mt-2 text-sm text-gray-600 dark:text-slate-300">
                Skill-building programs designed by students and mentors to
                prepare CPI learners for real-world engineering.
              </p>
            </motion.div>

            <motion.div
              variants={staggerContainer(0.07, 0.05)}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
            >
              {programs.map((item) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.title}
                    variants={fadeUpItem}
                    whileHover={{ y: -3 }}
                    transition={{ duration: 0.2 }}
                    className="rounded-xl border border-gray-200/80 bg-gray-50/70 p-5 transition-colors hover:border-gray-300 dark:border-slate-800 dark:bg-[#0d1f30] dark:hover:border-slate-700"
                  >
                    <div
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-lg ${item.bg}`}
                    >
                      <Icon className={`h-5 w-5 ${item.color}`} />
                    </div>
                    <h3 className="mt-4 text-sm font-semibold text-gray-900 dark:text-white">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-gray-600 dark:text-slate-400">
                      {item.description}
                    </p>
                  </motion.div>
                );
              })}
            </motion.div>
          </div>
        </section>

        <section id="portal" className="py-14">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.35, ease: EASE_SMOOTH }}
              className="max-w-2xl"
            >
              <p className="text-xs font-semibold tracking-wider text-sky-600 uppercase dark:text-sky-400">
                Administration &amp; Transparency
              </p>
              <h2 className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                One Main President Dashboard
              </h2>
              <p className="mt-2 text-sm text-gray-600 dark:text-slate-300">
                Sign in with your email and password. Once approved by the Main
                Admin, collaborate across protected modules with every change
                logged to the History page.
              </p>
            </motion.div>

            <motion.div
              variants={staggerContainer(0.08, 0.05)}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="mt-8 grid gap-4 sm:grid-cols-2"
            >
              {managementHighlights.map((item) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.title}
                    variants={fadeUpItem}
                    whileHover={{ y: -2 }}
                    transition={{ duration: 0.2 }}
                    className="flex gap-4 rounded-xl border border-gray-200/80 bg-white p-5 transition-colors hover:border-gray-300 dark:border-slate-800 dark:bg-[#0d1f30] dark:hover:border-slate-700"
                  >
                    <Icon className="mt-0.5 h-5 w-5 shrink-0 text-sky-600 dark:text-sky-400" />
                    <div>
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-gray-600 dark:text-slate-400">
                        {item.description}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          </div>
        </section>

        <section
          id="contact"
          className="border-t border-gray-200/80 bg-white py-12 dark:border-slate-800 dark:bg-[#0b1b2b]"
        >
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.35, ease: EASE_SMOOTH }}
            className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6"
          >
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Get in Touch with {settings.clubName}
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-gray-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                  <span>{settings.campus}</span>
                </span>
                {settings.email ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                    <span>{settings.email}</span>
                  </span>
                ) : null}
              </div>
            </div>

            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex w-fit items-center gap-2 rounded-lg bg-[#010737] px-4 py-2.5 text-xs font-medium text-white transition-transform hover:-translate-y-0.5 hover:bg-[#020c54] dark:border dark:border-slate-700"
              >
                <span>Go to Dashboard</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <Link
                to="/login"
                className="inline-flex w-fit items-center gap-2 rounded-lg bg-[#010737] px-4 py-2.5 text-xs font-medium text-white transition-transform hover:-translate-y-0.5 hover:bg-[#020c54] dark:border dark:border-slate-700"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Login with Email</span>
              </Link>
            )}
          </motion.div>
        </section>
      </main>

      <footer className="border-t border-gray-200/80 bg-gray-50 px-4 py-5 text-center text-xs text-gray-500 dark:border-slate-800 dark:bg-[#091723] dark:text-slate-400">
        &copy; {new Date().getFullYear()} {settings.clubName} &middot;{" "}
        {settings.campus}
      </footer>
    </div>
  );
}
