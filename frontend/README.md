# LinkPulse Frontend (React + Vite)

Client-side web application for LinkPulse URL Shortener & Analytics, built with React 19, Vite, TypeScript, Tailwind CSS v4, React Router, and Supabase Auth.

## Setup

1. Copy `.env.example` to `.env` and fill in your Supabase and API settings:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   VITE_API_BASE_URL=http://localhost:8080
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the dev server (runs on `http://localhost:3000` to match the Spring Boot CORS origin):
   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` — Start Vite development server on port `3000`
- `npm run build` — Type-check (`tsc -b`) and build production bundle to `dist/`
- `npm run lint` — Run ESLint
- `npm run preview` — Preview the production build locally
