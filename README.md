# CPI ICT Club Management

A club management web application for **CPI ICT Club** built with React, Vite, Tailwind CSS, Redux Toolkit, and Supabase. All records sync with Supabase PostgreSQL and Supabase Realtime, and update the President's Dashboard and Finance Ledger automatically.

## Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS v4 (`IBM Plex Sans` typography)
- **Routing**: React Router DOM v7 (`createBrowserRouter`)
- **State Management**: Redux Toolkit & React Redux (memoized `createSelector` metrics + async thunks)
- **Backend & Realtime**: Supabase (`@supabase/supabase-js` with PostgreSQL, RLS, and Realtime)
- **Icons**: Lucide React (`lucide-react`)

## Pages & Routes

| Page | Route | Description |
| --- | --- | --- |
| Landing | `/` | Public CPI ICT Club landing page with Google Sign-In via Supabase |
| Login | `/login` | Dedicated Google OAuth sign-in page |
| President Dashboard | `/dashboard` | Main President Dashboard with live KPIs, finance breakdown, donation chart, recent history, and quick Admin/Access controls |
| Monthly Donators | `/monthly-donation` | Donor records synced live with Finance Ledger & Dashboard |
| Committee | `/committee` | Committee directory with search, status filter, avatar/initials, and mobile card view |
| Members | `/members` | Club member directory with search, status filter, student ID, and mobile card view |
| Activities | `/activities` | Club events & activities tracker with status filter and CSV export |
| Tasks | `/tasks` | Task directory with assignee, task date, deadline, priority, and overdue tracking |
| Meetings | `/meetings` | Meeting minutes with date, type, agenda, decisions, follow-up tasks, and next meeting |
| Finance | `/finance` | Unified income/expense ledger auto-linked with Monthly Donators and Course Fees |
| Courses | `/courses` | Training courses with trainer, target semester, start/end dates, schedule, and fee |
| Course Fees | `/course-fees` | Student fee tracking (`Paid`, `Partial`, `Pending`) auto-linked to Finance & Dashboard |
| Attendance | `/attendance` | Session attendance tracker with course/activity and member auto-suggestions |
| History | `/history` | Live audit trail recording every create, update, delete, settings, and access change by every user |
| Admin Access | `/admin-access` | President-controlled role (`Admin` / `Member`), email pre-authorization, and Dashboard Access manager |
| Settings | `/settings` | Club profile settings (persisted in Supabase), light/dark mode toggle, and manual sync |

## Features

- **Reactive State & Realtime Sync**: Any add, edit, or delete updates Redux immediately and syncs across tabs/devices via Supabase Realtime.
- **Linked Finance Ledger**: Donations from **Monthly Donators** and payments from **Course Fees** appear automatically in **Finance** and **President's Dashboard** without double counting.
- **Light & Dark Mode**: Persistent theme switcher in the top navbar and Settings page (`#091723` dark surface, `#010737` primary actions).
- **Responsive Views**: Full data tables on desktop (`md+`) and single-column cards on mobile (`< md`), with 10-row `See more / Show less` pagination.
- **Export CSV**: Every page includes an `Export CSV` button to download filtered or summary data.
- **Global Navigation Search**: Top navbar search jumps directly to any club page.

## Project Structure

```text
src/
├── components/
│   ├── DirectoryPage.jsx    # Shared directory table/cards/modal for Committee & Members
│   ├── Footer.jsx           # App footer with club info and Supabase sync indicator
│   ├── Navbar.jsx           # Top navbar with page search and light/dark mode toggle
│   └── sidebar.jsx          # Responsive navigation sidebar
├── constants/
│   └── navItems.js          # Sidebar and navbar search navigation items
├── hooks/
│   └── useClubSupabaseSync.js # Initial fetch and Supabase Realtime subscription
├── layouts/
│   └── MainLayouts.jsx      # Root shell (Sidebar + Navbar + Outlet + Footer)
├── lib/
│   ├── exportCsv.js         # Shared CSV export utility
│   ├── supabaseClient.js    # Supabase client initialization
│   └── supabaseTable.js     # Reusable Supabase CRUD helpers
├── pages/                   # Route page components
├── routes/
│   └── routes.jsx           # Application route configuration
└── store/
    ├── selectors/           # Memoized Dashboard & Finance Ledger selectors
    ├── slices/              # Redux Toolkit slices & Supabase async thunks
    └── store.js             # Configured Redux store
supabase/
└── schema.sql               # PostgreSQL tables, indexes, RLS policies, and Realtime setup
```

## Setup & Installation

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Supabase Database & Google OAuth

1. Create a project in the [Supabase Dashboard](https://supabase.com/dashboard).
2. Open **SQL Editor → New Query**, paste the contents of `supabase/schema.sql`, and run it.
   - This creates all 15 tables (`donors`, `committee_members`, `members`, `activities`, `tasks`, `finance_incomes`, `finance_expenses`, `meetings`, `courses`, `course_fees`, `attendance`, `club_settings`, `user_profiles`, `access_invites`, `audit_logs`), RLS policies, RPC functions, triggers, and Realtime publications.
3. Enable **Google** under **Authentication → Providers** in Supabase Dashboard, add your Google OAuth Client ID & Secret, and add `http://localhost:5173/dashboard` (and your production `/dashboard` URL) to **Authentication → URL Configuration → Redirect URLs**.
4. The very first Google account that signs in is automatically assigned the **Main President** role with full dashboard access. Subsequent Google accounts wait in **Pending Approval** until the President grants dashboard access or promotes them to **Admin** from the President Dashboard or `/admin-access`.

### 3. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your Supabase credentials from **Project Settings → API**:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

### 4. Run Locally

```bash
npm run dev
```

### Scripts

- `npm run dev` — Start Vite development server
- `npm run lint` — Run ESLint checks
- `npm run build` — Build production bundle into `dist/`
- `npm run preview` — Preview production build locally

## Security Note

`supabase/schema.sql` enables Row Level Security (RLS) with open policies for initial admin setup. Before deploying to a public environment, add Supabase Authentication and restrict policies to `authenticated` users.
