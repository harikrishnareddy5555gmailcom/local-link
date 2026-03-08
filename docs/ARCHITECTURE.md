# 🏘️ Village Connect Platform — Technical Architecture

> **Village:** Varadayapalli, Kadapa District, Andhra Pradesh, India  
> **Purpose:** A community development platform connecting villagers with local services, government projects, businesses, complaints, events, and more.

---

## 📋 Table of Contents

1. [Full Tech Stack](#1-full-tech-stack)
2. [System Architecture Diagram](#2-system-architecture-diagram)
3. [External Connectors & Integrations](#3-external-connectors--integrations)
4. [Frontend Project Structure](#4-frontend-project-structure)
5. [Environment Configuration](#5-environment-configuration)
6. [Backend Architecture](#6-backend-architecture)
7. [Database Design](#7-database-design)
8. [Authentication & Authorization](#8-authentication--authorization)
9. [Realtime Features](#9-realtime-features)
10. [Local Development Setup](#10-local-development-setup)
11. [Deployment Architecture](#11-deployment-architecture)
12. [Mobile App Conversion (Capacitor)](#12-mobile-app-conversion-capacitor)
13. [Unified Web + Mobile Architecture](#13-unified-web--mobile-architecture)

---

## 1. Full Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend Framework** | React 18 + TypeScript | Component-based UI with type safety |
| **Build Tool** | Vite | Lightning-fast dev server & builds |
| **Styling** | Tailwind CSS + shadcn/ui | Utility-first CSS + accessible components |
| **State Management** | TanStack React Query + React Context | Server state caching + client state |
| **Routing** | React Router v6 | Client-side navigation |
| **Forms** | React Hook Form + Zod | Form handling + schema validation |
| **Backend** | Lovable Cloud (Supabase) | PostgreSQL, Auth, Storage, Edge Functions |
| **Database** | PostgreSQL (via Supabase) | Relational data storage |
| **Authentication** | Supabase Auth | Email/password, OTP, social logins |
| **File Storage** | Supabase Storage | Images, documents, attachments |
| **Realtime** | Supabase Realtime | Live updates via WebSocket |
| **Serverless Logic** | Supabase Edge Functions (Deno) | Custom APIs, webhooks, integrations |
| **Maps** | Leaflet.js (OpenStreetMap) | Village map, project locations, complaints |
| **Charts** | Recharts | Analytics, donation graphs, reports |
| **Notifications** | In-app (DB) + Sonner toasts | Real-time alerts |
| **Mobile** | Capacitor (future) | Native Android/iOS wrapper |

---

## 2. System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENTS                                   │
│                                                                  │
│   ┌──────────────┐    ┌──────────────┐    ┌──────────────┐      │
│   │   Web App    │    │ Android App  │    │   iOS App    │      │
│   │  (React +    │    │ (Capacitor)  │    │ (Capacitor)  │      │
│   │   Vite)      │    │              │    │              │      │
│   └──────┬───────┘    └──────┬───────┘    └──────┬───────┘      │
│          │                   │                   │               │
│          └───────────────────┼───────────────────┘               │
│                              │                                   │
│                     Same React Codebase                          │
│                     Same API Calls                               │
└──────────────────────────────┼───────────────────────────────────┘
                               │
                    HTTPS / WebSocket
                               │
┌──────────────────────────────┼───────────────────────────────────┐
│                     LOVABLE CLOUD (Supabase)                     │
│                                                                  │
│   ┌─────────────┐  ┌──────────────┐  ┌─────────────────┐       │
│   │  Supabase   │  │   Supabase   │  │   Supabase      │       │
│   │    Auth     │  │   Realtime   │  │  Edge Functions  │       │
│   │             │  │  (WebSocket) │  │   (Deno/TS)     │       │
│   └──────┬──────┘  └──────┬───────┘  └────────┬────────┘       │
│          │                │                    │                 │
│   ┌──────┴────────────────┴────────────────────┴──────────┐     │
│   │                  PostgREST API                         │     │
│   │            (Auto-generated REST + RLS)                 │     │
│   └──────────────────────┬─────────────────────────────────┘     │
│                          │                                       │
│   ┌──────────────────────┴─────────────────────────────────┐     │
│   │              PostgreSQL Database                        │     │
│   │   ┌──────────┐ ┌──────────┐ ┌───────────┐             │     │
│   │   │ villages │ │  users   │ │   posts   │  ...more    │     │
│   │   └──────────┘ └──────────┘ └───────────┘             │     │
│   └────────────────────────────────────────────────────────┘     │
│                                                                  │
│   ┌────────────────────────────────────────────────────────┐     │
│   │              Supabase Storage                           │     │
│   │   Buckets: avatars, posts, projects, complaints         │     │
│   └────────────────────────────────────────────────────────┘     │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

---

## 3. External Connectors & Integrations

| Integration | Technology | Purpose |
|------------|-----------|---------|
| **Database** | Lovable Cloud (Supabase PostgreSQL) | All data storage, auto-generated APIs |
| **Authentication** | Supabase Auth | Email/password, phone OTP, Google sign-in |
| **File Storage** | Supabase Storage | Profile photos, post images, documents |
| **Notifications** | Supabase DB + Realtime | In-app notifications with live updates |
| **Maps** | Leaflet.js + OpenStreetMap (free) | Village map, complaint pins, project locations |
| **Push Notifications** | Capacitor Push (future) | Firebase Cloud Messaging for mobile |
| **Email** | Supabase Auth emails | Password reset, verification |
| **AI Features** | Lovable AI (built-in) | Chatbot, summarization, translation |
| **Charts/Analytics** | Recharts | Donation tracking, project progress |

### Maps Strategy
```
Current: Leaflet.js + OpenStreetMap (FREE, no API key needed)
Future:  Google Maps API (if needed for advanced features)
         → Store VITE_GOOGLE_MAPS_API_KEY in .env
```

### Future Push Notifications (Mobile)
```
Capacitor + Firebase Cloud Messaging (FCM)
  → Android: FCM (free tier generous)
  → iOS: APNs via FCM
  → Store FCM_SERVER_KEY as Supabase secret
```

---

## 4. Frontend Project Structure

```
src/
├── assets/                    # Static images, icons, fonts
│   ├── images/
│   ├── icons/
│   └── fonts/
│
├── components/                # Reusable UI components
│   ├── ui/                    # shadcn/ui base components (Button, Card, etc.)
│   ├── layout/                # DashboardLayout, Sidebar, Header, Footer
│   ├── forms/                 # LoginForm, ComplaintForm, DonationForm
│   ├── maps/                  # MapView, LocationPicker, VillageMap
│   ├── cards/                 # PostCard, ProjectCard, EventCard
│   └── common/                # ProtectedRoute, LoadingSpinner, EmptyState
│
├── contexts/                  # React Context providers
│   ├── AuthContext.tsx         # User session & role management
│   ├── LocationContext.tsx     # GPS location state
│   ├── ThemeContext.tsx        # Dark/light mode
│   └── NotificationContext.tsx # In-app notification state
│
├── hooks/                     # Custom React hooks
│   ├── use-auth.ts            # Auth utilities
│   ├── use-posts.ts           # CRUD posts with React Query
│   ├── use-complaints.ts      # Complaint management
│   ├── use-projects.ts        # Village projects
│   ├── use-donations.ts       # Donation tracking
│   ├── use-events.ts          # Events management
│   ├── use-realtime.ts        # Supabase realtime subscription
│   ├── use-mobile.tsx         # Mobile breakpoint detection
│   └── use-toast.ts           # Toast notifications
│
├── integrations/              # External service clients (auto-generated)
│   └── supabase/
│       ├── client.ts          # Supabase client (DO NOT EDIT)
│       └── types.ts           # Database types (DO NOT EDIT)
│
├── lib/                       # Utility libraries
│   ├── utils.ts               # General helpers (cn, formatDate)
│   ├── types.ts               # Shared TypeScript types
│   ├── constants.ts           # App-wide constants
│   ├── location.ts            # Geo utilities (distance calc)
│   └── validators.ts          # Zod schemas for form validation
│
├── pages/                     # Route-level page components
│   ├── LandingPage.tsx        # Public homepage
│   ├── AuthPage.tsx           # Login/Signup
│   ├── DashboardPage.tsx      # Main user dashboard
│   ├── PostsPage.tsx          # Community posts/feed
│   ├── ProjectsPage.tsx       # Village development projects
│   ├── ComplaintsPage.tsx     # Complaint filing & tracking
│   ├── EventsPage.tsx         # Village events calendar
│   ├── DonationsPage.tsx      # Donation tracking
│   ├── BusinessPage.tsx       # Local business directory
│   ├── AdminDashboard.tsx     # Admin management panel
│   ├── ProfilePage.tsx        # User profile
│   ├── VillageMapPage.tsx     # Interactive village map
│   └── NotFound.tsx           # 404 page
│
├── services/                  # API service layer
│   ├── auth.service.ts        # Auth API calls
│   ├── posts.service.ts       # Posts CRUD
│   ├── projects.service.ts    # Projects CRUD
│   ├── complaints.service.ts  # Complaints CRUD
│   ├── events.service.ts      # Events CRUD
│   ├── donations.service.ts   # Donations CRUD
│   ├── notifications.service.ts # Notifications API
│   └── storage.service.ts     # File upload/download
│
├── App.tsx                    # Root component with routes
├── main.tsx                   # Entry point
└── index.css                  # Global styles & design tokens
```

### Key Principles:
- **Components** = reusable, stateless where possible
- **Pages** = route-level, compose components
- **Hooks** = encapsulate data fetching (React Query)
- **Services** = raw Supabase API calls (hooks wrap these)
- **Contexts** = global client state (auth, theme, location)

---

## 5. Environment Configuration

### `.env` File Structure

```env
# ============================================
# App Configuration
# ============================================
VITE_APP_NAME=Village Connect Platform
VITE_APP_VERSION=1.0.0
VITE_APP_VILLAGE=Varadayapalli

# ============================================
# Backend (Lovable Cloud / Supabase)
# These are auto-configured by Lovable Cloud
# ============================================
VITE_SUPABASE_URL=https://gcptehimeniaxsihzgff.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbGci...
VITE_SUPABASE_PROJECT_ID=gcptehimeniaxsihzgff

# ============================================
# Maps (Optional - using free Leaflet by default)
# ============================================
# VITE_GOOGLE_MAPS_API_KEY=your-key-here

# ============================================
# Feature Flags
# ============================================
VITE_ENABLE_DONATIONS=true
VITE_ENABLE_COMPLAINTS=true
VITE_ENABLE_EVENTS=true
VITE_DEFAULT_VILLAGE_LAT=14.4674
VITE_DEFAULT_VILLAGE_LNG=78.8241
```

### How Environment Switching Works

```
.env                → Default (development)
.env.production     → Production overrides
.env.staging        → Staging overrides
```

**Usage in Code:**
```typescript
// Access anywhere in frontend
const appName = import.meta.env.VITE_APP_NAME;
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;

// Feature flags
const donationsEnabled = import.meta.env.VITE_ENABLE_DONATIONS === 'true';
```

**⚠️ Important Notes:**
- In Lovable Cloud, `.env` is auto-managed — do NOT edit it directly
- Only `VITE_` prefixed variables are exposed to the frontend
- Private keys (API secrets) go in **Supabase Secrets** (edge functions only)
- Switching environments = changing which Supabase project the app points to

---

## 6. Backend Architecture

### Lovable Cloud (Supabase) handles everything:

```
┌────────────────────────────────────────────────────┐
│                 LOVABLE CLOUD                       │
│                                                     │
│  ┌─────────────────┐  ┌────────────────────────┐   │
│  │   PostgreSQL     │  │   PostgREST API        │   │
│  │   Database       │──│   (Auto-generated)     │   │
│  │                  │  │   REST endpoints for    │   │
│  │  • 14+ tables    │  │   every table           │   │
│  │  • RLS policies  │  └────────────────────────┘   │
│  │  • Triggers      │                               │
│  │  • Functions     │  ┌────────────────────────┐   │
│  └─────────────────┘  │   Supabase Auth         │   │
│                        │   • Email/password      │   │
│  ┌─────────────────┐  │   • Phone OTP           │   │
│  │   Realtime       │  │   • Google OAuth        │   │
│  │   (WebSocket)    │  │   • JWT tokens          │   │
│  │   • Live updates │  └────────────────────────┘   │
│  │   • Subscriptions│                               │
│  └─────────────────┘  ┌────────────────────────┐   │
│                        │   Storage Buckets       │   │
│  ┌─────────────────┐  │   • avatars             │   │
│  │  Edge Functions  │  │   • posts               │   │
│  │  (Deno/TypeScript│  │   • projects            │   │
│  │   • Custom APIs  │  │   • complaints          │   │
│  │   • Webhooks     │  └────────────────────────┘   │
│  │   • AI calls     │                               │
│  └─────────────────┘                                │
└────────────────────────────────────────────────────┘
```

### How Each Service Works:

| Service | How it works |
|---------|-------------|
| **Database** | PostgreSQL with auto-generated REST API. Use `supabase.from('table').select()` |
| **Auth** | Built-in user management. `supabase.auth.signUp()`, `signInWithPassword()` |
| **Storage** | S3-compatible. `supabase.storage.from('bucket').upload()` |
| **Realtime** | WebSocket subscriptions. `supabase.channel('name').on('postgres_changes', ...)` |
| **Edge Functions** | Serverless Deno functions for custom logic, external API calls |

---

## 7. Database Design

### Core Tables for Village Connect Platform

```sql
-- ============================================
-- VILLAGE & GEOGRAPHY
-- ============================================
villages          -- id, name, district, state, lat, lng, description, image_url
village_areas     -- id, village_id, area_name, lat, lng (sub-areas/landmarks)

-- ============================================
-- USERS & ROLES
-- ============================================
profiles          -- id, user_id, full_name, phone, avatar_url, village_id
user_roles        -- id, user_id, role (admin | moderator | villager | official)

-- ============================================
-- COMMUNITY FEED
-- ============================================
posts             -- id, author_id, village_id, title, content, image_url, type, created_at
comments          -- id, post_id, author_id, content, created_at
post_likes        -- id, post_id, user_id

-- ============================================
-- VILLAGE DEVELOPMENT PROJECTS
-- ============================================
projects          -- id, village_id, title, description, status, budget, 
                  -- start_date, end_date, lat, lng, image_url, created_by
project_updates   -- id, project_id, title, description, image_url, created_at
project_milestones-- id, project_id, title, target_date, completed, progress_pct

-- ============================================
-- DONATIONS & FUNDRAISING
-- ============================================
donation_campaigns-- id, village_id, title, description, goal_amount, 
                  -- raised_amount, status, deadline, created_by
donations         -- id, campaign_id, donor_id, amount, message, is_anonymous

-- ============================================
-- COMPLAINTS & GRIEVANCES
-- ============================================
complaints        -- id, village_id, author_id, title, description, category,
                  -- status (open|in_progress|resolved|closed), lat, lng, 
                  -- image_url, assigned_to, priority
complaint_updates -- id, complaint_id, message, updated_by, created_at

-- ============================================
-- EVENTS & CALENDAR
-- ============================================
events            -- id, village_id, title, description, event_date, 
                  -- location, lat, lng, image_url, organizer_id, type
event_rsvps       -- id, event_id, user_id, status (going|interested|not_going)

-- ============================================
-- LOCAL BUSINESS DIRECTORY
-- ============================================
businesses        -- id, village_id, owner_id, name, description, category,
                  -- phone, address, lat, lng, logo_url, is_verified
business_reviews  -- id, business_id, reviewer_id, rating, comment

-- ============================================
-- TEAMS & COMMITTEES
-- ============================================
teams             -- id, village_id, name, description, type (panchayat|youth|women)
team_members      -- id, team_id, user_id, role (leader|member)

-- ============================================
-- NOTIFICATIONS
-- ============================================
notifications     -- id, user_id, title, message, type, link, is_read, created_at

-- ============================================
-- MEDIA & DOCUMENTS
-- ============================================
media             -- id, entity_type, entity_id, url, type (image|video|document)
```

### Entity Relationship Overview

```
villages ─┬── profiles (villagers)
           ├── posts ──── comments, likes
           ├── projects ── updates, milestones
           ├── complaints ── updates
           ├── events ──── rsvps
           ├── businesses ── reviews
           ├── donation_campaigns ── donations
           ├── teams ──── team_members
           └── notifications
```

---

## 8. Authentication & Authorization

### Role-Based Access Control (RBAC)

```
┌─────────────────────────────────────────────────┐
│                    ROLES                         │
│                                                  │
│  admin      → Full platform management          │
│  moderator  → Content moderation, user mgmt     │
│  official   → Project/complaint management      │
│  villager   → Default role (post, comment, etc) │
└─────────────────────────────────────────────────┘
```

### Security Model:
```sql
-- Roles stored in separate table (NOT on profiles)
CREATE TABLE user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  UNIQUE(user_id, role)
);

-- Security definer function (bypasses RLS safely)
CREATE FUNCTION has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM user_roles WHERE user_id = _user_id AND role = _role
  )
$$ LANGUAGE SQL STABLE SECURITY DEFINER;

-- RLS policies use this function
CREATE POLICY "Admins can manage all"
ON public.posts FOR ALL
USING (has_role(auth.uid(), 'admin'));
```

---

## 9. Realtime Features

```typescript
// Example: Live complaint status updates
import { supabase } from "@/integrations/supabase/client";

const channel = supabase
  .channel('complaints-live')
  .on('postgres_changes', {
    event: 'UPDATE',
    schema: 'public',
    table: 'complaints',
    filter: `village_id=eq.${villageId}`
  }, (payload) => {
    // Update UI instantly when complaint status changes
    console.log('Complaint updated:', payload.new);
  })
  .subscribe();
```

### What's Realtime:
- ✅ New posts in community feed
- ✅ Complaint status changes
- ✅ Notification alerts
- ✅ Event RSVPs count
- ✅ Donation progress updates

---

## 10. Local Development Setup

### Prerequisites
- Node.js 18+ (install via [nvm](https://github.com/nvm-sh/nvm))
- Git

### Step-by-Step

```bash
# 1. Clone the repository
git clone <YOUR_GIT_URL>
cd village-connect-platform

# 2. Install dependencies
npm install

# 3. Environment is auto-configured by Lovable Cloud
#    No manual .env setup needed!

# 4. Start development server
npm run dev
# → Opens at http://localhost:8080

# 5. Run tests
npm test
```

### Key Commands

| Command | Purpose |
|---------|---------|
| `npm run dev` | Start dev server (port 8080) |
| `npm run build` | Production build |
| `npm run preview` | Preview production build |
| `npm test` | Run Vitest tests |

---

## 11. Deployment Architecture

```
┌──────────────────────────────────────────────────┐
│                 DEPLOYMENT                        │
│                                                   │
│   FRONTEND                  BACKEND               │
│   ┌─────────────────┐      ┌─────────────────┐   │
│   │  Lovable Publish │      │  Lovable Cloud  │   │
│   │  (CDN-hosted)    │      │  (Supabase)     │   │
│   │                  │      │                 │   │
│   │  • Auto SSL      │ ──── │  • PostgreSQL   │   │
│   │  • Custom domain │      │  • Auth         │   │
│   │  • Global CDN    │      │  • Storage      │   │
│   │                  │      │  • Edge Funcs   │   │
│   └─────────────────┘      │  • Realtime     │   │
│                             └─────────────────┘   │
│   Alternative:                                    │
│   • Vercel (npm run build → dist/)               │
│   • Netlify                                       │
│   • Cloudflare Pages                              │
└──────────────────────────────────────────────────┘
```

### Recommended Setup:
| Component | Hosting | Why |
|-----------|---------|-----|
| **Frontend** | Lovable Publish (or Vercel) | One-click deploy, auto SSL, CDN |
| **Database** | Lovable Cloud (Supabase) | Managed PostgreSQL, auto-scaling |
| **Storage** | Lovable Cloud (Supabase Storage) | S3-compatible, integrated with auth |
| **Edge Functions** | Lovable Cloud | Auto-deployed on code push |

---

## 12. Mobile App Conversion (Capacitor)

### Architecture: One Codebase → Web + Android + iOS

```
┌─────────────────────────────────────┐
│          React + Vite Codebase      │
│          (shared code)              │
├─────────────┬───────────┬───────────┤
│   Web App   │  Android  │    iOS    │
│  (Browser)  │(Capacitor)│(Capacitor)│
│             │           │           │
│  Lovable    │  Google   │  Apple    │
│  Publish    │  Play     │  App      │
│             │  Store    │  Store    │
└─────────────┴───────────┴───────────┘
```

### Step-by-Step Setup

```bash
# 1. Install Capacitor
npm install @capacitor/core
npm install -D @capacitor/cli

# 2. Initialize Capacitor
npx cap init "Village Connect" "app.lovable.villageconnect" \
  --web-dir dist

# 3. Add Android platform
npm install @capacitor/android
npx cap add android

# 4. Build the web app
npm run build

# 5. Sync web code to Android
npx cap sync android

# 6. Open in Android Studio
npx cap open android
# → Build & run on emulator or device

# 7. (Optional) Add iOS
npm install @capacitor/ios
npx cap add ios
npx cap sync ios
npx cap open ios  # Requires macOS + Xcode
```

### Capacitor Config (`capacitor.config.ts`)
```typescript
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.lovable.villageconnect',
  appName: 'Village Connect',
  webDir: 'dist',
  server: {
    // For development: point to live preview
    url: 'https://your-preview-url.lovable.app?forceHideBadge=true',
    cleartext: true
  }
};

export default config;
```

### Mobile-Specific Plugins (Future)
```bash
npm install @capacitor/camera        # Photo capture for complaints
npm install @capacitor/geolocation   # GPS location
npm install @capacitor/push-notifications  # Push alerts
npm install @capacitor/share         # Share posts
npm install @capacitor/app           # App lifecycle
```

---

## 13. Unified Web + Mobile Architecture

### Single Backend, Multiple Frontends

```
                    ┌──────────────────────────┐
                    │    LOVABLE CLOUD          │
                    │    (Single Backend)       │
                    │                          │
                    │  ┌─────────────────────┐ │
                    │  │   PostgreSQL DB      │ │
                    │  │   (one database)     │ │
                    │  └─────────────────────┘ │
                    │  ┌─────────────────────┐ │
                    │  │   Supabase Auth      │ │
                    │  │   (one auth system)  │ │
                    │  └─────────────────────┘ │
                    │  ┌─────────────────────┐ │
                    │  │   Storage Buckets    │ │
                    │  │   (one file store)   │ │
                    │  └─────────────────────┘ │
                    │  ┌─────────────────────┐ │
                    │  │   Edge Functions     │ │
                    │  │   (one API layer)    │ │
                    │  └─────────────────────┘ │
                    └────────┬────┬────┬───────┘
                             │    │    │
              ┌──────────────┘    │    └──────────────┐
              │                   │                    │
        ┌─────┴──────┐    ┌─────┴──────┐    ┌───────┴────┐
        │  Web App   │    │ Android App│    │  iOS App   │
        │  (Browser) │    │ (Capacitor)│    │ (Capacitor)│
        │            │    │            │    │            │
        │ Same React │    │ Same React │    │ Same React │
        │ codebase   │    │ codebase   │    │ codebase   │
        └────────────┘    └────────────┘    └────────────┘
```

### Key Principle:
> **One codebase. One database. One auth system. Three platforms.**

- The Supabase client (`supabase.from()`, `supabase.auth`) works identically on web and mobile
- React components render the same on both platforms
- Capacitor wraps the web app in a native shell, adding device APIs
- All data syncs in real-time across all platforms

### Platform-Specific Code (When Needed)
```typescript
import { Capacitor } from '@capacitor/core';

if (Capacitor.isNativePlatform()) {
  // Mobile-specific: use native camera
  const { Camera } = await import('@capacitor/camera');
  const photo = await Camera.getPhoto({ ... });
} else {
  // Web: use file input
  document.getElementById('file-input').click();
}
```

---

## 📚 Additional Resources

- [Lovable Documentation](https://docs.lovable.dev/)
- [Supabase Documentation](https://supabase.com/docs)
- [Capacitor Documentation](https://capacitorjs.com/docs)
- [React Documentation](https://react.dev/)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [shadcn/ui Components](https://ui.shadcn.com/)

---

*Generated for Village Connect Platform — Varadayapalli, Kadapa District, AP, India*
