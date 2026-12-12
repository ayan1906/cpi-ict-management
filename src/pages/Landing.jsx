import { useEffect, useRef } from "react";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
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
import { motion, useScroll, useTransform } from "motion/react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import ScrollProgressBar from "../components/ScrollProgressBar";
import ScrollReveal from "../components/ScrollReveal";
import {
  EASE_SMOOTH,
  fadeUpItem,
  staggerContainer,
  VIEWPORT_CONFIG,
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

const clubPillars = [
  {
    label: "Live Sync",
    value: "Realtime DB",
    detail: "Supabase PostgreSQL + instant multi-tab updates",
  },
  {
    label: "Access Model",
    value: "Role-Gated",
    detail: "Main Admin approves dashboard access & admins",
  },
  {
    label: "Audit Trail",
    value: "100% Logged",
    detail: "Every login, edit, and deletion saved in History",
  },
  {
    label: "Finance",
    value: "Auto-Linked",
    detail: "Donations & course fees sync to main ledger",
  },
];

const workflowSteps = [
  {
    step: "01",
    title: "Sign In with Email",
    description:
      "Members and leaders sign in with email and password; every login is immediately recorded in Supabase.",
  },
  {
    step: "02",
    title: "Main Admin Grants Access",
    description:
      "From the Admin Access console, the Main Admin reviews recent email logins, assigns Admin roles, and enables dashboard access.",
  },
  {
    step: "03",
    title: "Collaborate & Track History",
    description:
      "Manage members, events, attendance, and finances while every change appears live on the History page.",
  },
];

export default function Landing() {
  const dispatch = useDispatch();
  const theme = useSelector(selectTheme);
  const settings = useSelector(selectClubSettings);
  const user = useSelector(selectAuthUser);
  const profile = useSelector(selectUserProfile);
  const hasAccess = useSelector(selectHasDashboardAccess);

  const heroRef = useRef(null);
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });

  const heroCardY = useTransform(heroScroll, [0, 1], [0, 42]);
  const heroCardScale = useTransform(heroScroll, [0, 1], [1, 0.965]);
  const heroGlowY = useTransform(heroScroll, [0, 1], [0, -50]);
  const heroGlowOpacity = useTransform(heroScroll, [0, 0.85], [0.9, 0.15]);
  const scrollHintOpacity = useTransform(heroScroll, [0, 0.25], [1, 0]);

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
    <div className="min-h-screen overflow-x-clip bg-gray-50 text-gray-900 transition-colors dark:bg-[#091723] dark:text-slate-100">
      <ScrollProgressBar />

      <motion.header
        initial={{ opacity: 0, y: -14 }}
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
              href="#workflow"
              className="transition-colors hover:text-gray-900 dark:hover:text-white"
            >
              Workflow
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
          ref={heroRef}
          id="about"
          className="relative mx-auto max-w-6xl px-4 pt-12 pb-12 sm:px-6 sm:pt-18 sm:pb-16"
        >
          <motion.div
            style={{ y: heroGlowY, opacity: heroGlowOpacity }}
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 right-6 h-72 w-72 rounded-full bg-sky-400/15 blur-3xl dark:bg-sky-500/15"
          />

          <div className="relative grid items-center gap-10 lg:grid-cols-12">
            <motion.div
              variants={staggerContainer(0.08, 0.04)}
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
                The official student technology community of CPI
                Management and technology Institute. We host practical workshops, training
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
              style={{ y: heroCardY, scale: heroCardScale }}
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.14, ease: EASE_SMOOTH }}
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
                  variants={staggerContainer(0.06, 0.22)}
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
                        whileHover={{ y: -3 }}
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

          <motion.div
            style={{ opacity: scrollHintOpacity }}
            className="mt-10 hidden justify-center sm:flex"
          >
            <a
              href="#programs"
              className="inline-flex items-center gap-1.5 rounded-full border border-gray-200/80 bg-white px-3.5 py-1.5 text-[11px] font-medium text-gray-500 shadow-2xs transition-colors hover:text-gray-800 dark:border-slate-800 dark:bg-[#0d1f30] dark:text-slate-400 dark:hover:text-slate-200"
            >
              <span>Scroll to explore</span>
              <motion.span
                animate={{ y: [0, 3, 0] }}
                transition={{
                  repeat: Infinity,
                  duration: 1.6,
                  ease: "easeInOut",
                }}
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </motion.span>
            </a>
          </motion.div>
        </section>

        <section className="border-y border-gray-200/80 bg-white/70 py-8 dark:border-slate-800 dark:bg-[#0b1b2b]/60">
          <motion.div
            variants={staggerContainer(0.08, 0.04)}
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT_CONFIG}
            className="mx-auto grid max-w-6xl gap-4 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4"
          >
            {clubPillars.map((pillar) => (
              <motion.div
                key={pillar.label}
                variants={fadeUpItem}
                className="rounded-xl border border-gray-200/70 bg-white px-4 py-3.5 dark:border-slate-800 dark:bg-[#0d1f30]"
              >
                <p className="text-[11px] font-semibold tracking-wider text-sky-600 uppercase dark:text-sky-400">
                  {pillar.label}
                </p>
                <p className="mt-1 text-base font-bold text-gray-900 dark:text-white">
                  {pillar.value}
                </p>
                <p className="mt-0.5 text-xs text-gray-500 dark:text-slate-400">
                  {pillar.detail}
                </p>
              </motion.div>
            ))}
          </motion.div>
        </section>

        <section
          id="programs"
          className="bg-white py-16 dark:bg-[#0b1b2b]"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <ScrollReveal className="max-w-2xl">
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
            </ScrollReveal>

            <motion.div
              variants={staggerContainer(0.09, 0.06)}
              initial="hidden"
              whileInView="visible"
              viewport={VIEWPORT_CONFIG}
              className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
            >
              {programs.map((item) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.title}
                    variants={fadeUpItem}
                    whileHover={{ y: -4 }}
                    transition={{ duration: 0.2 }}
                    className="group rounded-xl border border-gray-200/80 bg-gray-50/70 p-5 transition-colors hover:border-gray-300 dark:border-slate-800 dark:bg-[#0d1f30] dark:hover:border-slate-700"
                  >
                    <div
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-110 ${item.bg}`}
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

        <section
          id="workflow"
          className="border-t border-gray-200/80 bg-gray-50 py-16 dark:border-slate-800 dark:bg-[#091723]"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <ScrollReveal className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-sky-600 uppercase dark:text-sky-400">
                How It Works
              </p>
              <h2 className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                Clean Access &amp; Accountability Workflow
              </h2>
              <p className="mt-2 text-sm text-gray-600 dark:text-slate-300">
                Structured onboarding from email sign-in to real-time dashboard
                collaboration and audit logging.
              </p>
            </ScrollReveal>

            <div className="relative mt-10">
              <motion.div
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={VIEWPORT_CONFIG}
                transition={{ duration: 0.7, ease: EASE_SMOOTH }}
                aria-hidden="true"
                className="absolute top-6 right-12 left-12 hidden h-0.5 origin-left bg-gradient-to-r from-sky-500/40 via-indigo-500/40 to-emerald-500/40 lg:block"
              />

              <motion.div
                variants={staggerContainer(0.12, 0.08)}
                initial="hidden"
                whileInView="visible"
                viewport={VIEWPORT_CONFIG}
                className="relative grid gap-5 lg:grid-cols-3"
              >
                {workflowSteps.map((item) => (
                  <motion.div
                    key={item.step}
                    variants={fadeUpItem}
                    whileHover={{ y: -3 }}
                    transition={{ duration: 0.2 }}
                    className="rounded-xl border border-gray-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#0d1f30]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#010737] text-xs font-bold text-white dark:bg-sky-500/20 dark:text-sky-300">
                        {item.step}
                      </span>
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    </div>
                    <h3 className="mt-4 text-sm font-semibold text-gray-900 dark:text-white">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-gray-600 dark:text-slate-400">
                      {item.description}
                    </p>
                  </motion.div>
                ))}
              </motion.div>
            </div>
          </div>
        </section>

        <section
          id="portal"
          className="border-t border-gray-200/80 bg-white py-16 dark:border-slate-800 dark:bg-[#0b1b2b]"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <ScrollReveal className="max-w-2xl">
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
            </ScrollReveal>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {managementHighlights.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <ScrollReveal
                    key={item.title}
                    direction={idx % 2 === 0 ? "left" : "right"}
                    delay={idx * 0.06}
                  >
                    <motion.div
                      whileHover={{ y: -3 }}
                      transition={{ duration: 0.2 }}
                      className="flex h-full gap-4 rounded-xl border border-gray-200/80 bg-gray-50/70 p-5 transition-colors hover:border-gray-300 dark:border-slate-800 dark:bg-[#0d1f30] dark:hover:border-slate-700"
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
                  </ScrollReveal>
                );
              })}
            </div>
          </div>
        </section>

        <section
          id="contact"
          className="border-t border-gray-200/80 bg-gray-50 py-12 dark:border-slate-800 dark:bg-[#091723]"
        >
          <ScrollReveal className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6">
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
          </ScrollReveal>
        </section>
      </main>

      <footer className="border-t border-gray-200/80 bg-white px-4 py-5 text-center text-xs text-gray-500 dark:border-slate-800 dark:bg-[#091723] dark:text-slate-400">
        &copy; {new Date().getFullYear()} {settings.clubName} &middot;{" "}
        {settings.campus}
      </footer>
    </div>
  );
}
