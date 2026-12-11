# LinkPulse

Full-stack URL shortener and real-time link analytics platform built with a **React + Vite** SPA frontend and a **Java 21 / Spring Boot 3** REST & redirect backend, backed by **PostgreSQL** (with **Flyway** migrations), **Redis**, and **Supabase Auth**.

---

## System Architecture

```mermaid
flowchart LR
    User["Browser / Visitor"]
    FE["React + Vite SPA\n(localhost:3000)"]
    SupaAuth["Supabase Auth\n(OAuth, Email/Pass, JWKS)"]
    BE["Spring Boot 3 API & Redirector\n(localhost:8080)"]
    PG[("PostgreSQL\n(Flyway-managed schema)")]
    Redis[("Redis Cache\n(link:scope:shortCode)")]

    User -->|"Dashboard UI & QR"| FE
    User -->|"GET /:shortCode"| BE
    FE -->|"Sign-in / JWT Session"| SupaAuth
    FE -->|"REST + Bearer JWT"| BE
    BE -->|"ES256 JWT Verification\n(JWKS)"| SupaAuth
    BE -->|"JPA / Hibernate"| PG
    BE -->|"Cache-aside & TTL"| Redis
```

### Core Architectural Principles

1. **Zero-Domain-Required Short Links (`VITE_SHORT_BASE_URL`)**
   - Works out of the box using your deployed backend host (e.g., `http://localhost:8080/{shortCode}` locally or `https://your-app.onrender.com/{shortCode}` in production) — **no purchased domain name required**.
   - **Optional Bring-Your-Own Custom Domain:** Users who own a domain can add it under **Settings → Custom Domains**, configure `CNAME` + `TXT` DNS records, click **Verify DNS**, and serve branded short links routed by the `Host` header.
2. **Client-Side SPA Frontend (`frontend/`)**
   - Built with React 19, Vite, TypeScript, React Router v7, Tailwind CSS v4, Recharts, and `qrcode.react`.
   - No billing/subscription layer — focused purely on link management, QR codes, custom domains, API keys, and click analytics.
3. **Stateless Spring Boot Backend (`backend/`)**
   - **Dual Authentication:**
     - **User JWTs:** Validates ES256 Supabase Auth tokens via JWKS (`SecurityUtils.getCurrentUserId()`).
     - **Programmatic API Keys:** `ApiKeyAuthFilter` authenticates `X-API-Key: lp_live_...` headers against SHA-256 hashes in `api_keys`.
     - **Internal Events:** `InternalApiKeyFilter` secures `POST /api/analytics/events` via `X-LinkPulse-Internal-Key`.
   - **High-Speed Redirect Engine (`RedirectController` / `RedirectService`):**
     - `GET /{shortCode}` resolves `Host` + `shortCode` from Redis (`link:default:{shortCode}` or `link:{domain}:{shortCode}`) with PostgreSQL fallback.
     - Enforces active status & `expirationDate`, redirects password-protected links to `/unlock/{shortCode}`, records anonymized click analytics asynchronously (`@Async`), and returns HTTP `302`.
   - **Observability:** SLF4J + Logback (`logback-spring.xml`) with `RequestLoggingFilter` assigning `X-Request-Id` MDC correlation and rolling file logs (`logs/linkpulse-backend.log`).

---

## Database Design (PostgreSQL + Flyway + Redis)

Managed via [V1__initial_schema.sql](file:///d:/linkpulse/backend/src/main/resources/db/migration/V1__initial_schema.sql) (`spring.jpa.hibernate.ddl-auto=validate`):

```mermaid
erDiagram
    CUSTOM_DOMAINS {
        uuid id PK
        uuid user_id
        varchar domain_name UK
        varchar verification_status
        varchar verification_token
        timestamptz verified_at
        timestamptz created_at
    }

    LINKS {
        uuid id PK
        varchar short_code
        varchar destination_url
        varchar custom_alias
        varchar title
        uuid user_id
        uuid custom_domain_id FK
        date expiration_date
        boolean is_active
        boolean is_password_protected
        varchar password_hash
        jsonb tags
        timestamptz created_at
    }

    CLICK_EVENTS {
        uuid id PK
        uuid link_id FK
        varchar short_code
        timestamptz timestamp
        varchar ip_hash
        varchar country
        varchar city
        varchar device_type
        varchar browser
        varchar referrer
        varchar user_agent
        jsonb metadata
    }

    API_KEYS {
        uuid id PK
        uuid user_id
        varchar key_hash UK
        varchar key_prefix
        varchar label
        timestamptz created_at
        timestamptz last_used_at
        boolean revoked
    }

    CUSTOM_DOMAINS ||--o{ LINKS : "custom_domain_id (SET NULL)"
    LINKS ||--o{ CLICK_EVENTS : "link_id (CASCADE)"
```

- **Scoped Shortcode Uniqueness:** Partial unique indexes allow each verified custom domain to have its own shortcode namespace (`uq_links_default_shortcode` and `uq_links_domain_shortcode`).
- **Security:** Link access passwords are hashed with **BCrypt**; API keys are stored as **SHA-256** hashes; visitor IPs are **SHA-256** hashed before persistence.
- **Redis Caching:** Stores serialized `LinkCachePayload` JSON (`linkId`, `destinationUrl`, `expirationDate`, `isActive`, `isPasswordProtected`, `passwordHash`) with expiration-aware TTL (up to 24h).

---

## Backend REST & Redirect Endpoints

### Public Redirect & Unlock
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/{shortCode}` | Resolve `Host` + `shortCode`, log click async, return `302` (or `/unlock/{shortCode}` / `/not-found`) |
| `POST` | `/api/public/links/{shortCode}/verify-password` | Verify BCrypt link password and return `{ destinationUrl }` |

### Links (`/api/links`) — JWT or `X-API-Key`
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/links` | Create short link (auto 7-char Base62 or custom alias) & sync Redis |
| `GET` | `/api/links` | Paginated links list |
| `GET` | `/api/links/{id}` | Get link details |
| `PUT` | `/api/links/{id}` | Update link URL, title, expiration, password protection, tags & sync Redis |
| `DELETE` | `/api/links/{id}` | Delete link & evict Redis |
| `POST` | `/api/links/{id}/toggle-status` | Toggle active/paused status & update Redis |
| `GET` | `/api/links/export` | Download all user links as CSV |

### Analytics (`/api/analytics`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/analytics/overview?range=30d` | JWT / API Key | Workspace-wide click summary, timeseries, geography, devices, referrers |
| `GET` | `/api/analytics/links/{id}/summary` | JWT / API Key | Per-link summary + breakdowns |
| `GET` | `/api/analytics/links/{id}/timeseries?range=30d` | JWT / API Key | Per-link daily clicks (`7d`, `30d`, `90d`) |
| `GET` | `/api/analytics/links/{id}/geography` | JWT / API Key | Per-link country breakdown |
| `GET` | `/api/analytics/links/{id}/devices` | JWT / API Key | Per-link device breakdown |
| `GET` | `/api/analytics/links/{id}/referrers` | JWT / API Key | Per-link referrer breakdown |
| `POST` | `/api/analytics/events` | `X-LinkPulse-Internal-Key` | Internal click event ingestion |

### Custom Domains (`/api/domains`) & API Keys (`/api/keys`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/domains` | Register domain & generate DNS TXT verification token |
| `GET` | `/api/domains` | List user's domains with DNS instructions |
| `POST` | `/api/domains/{id}/verify` | Verify `_linkpulse-verify` DNS TXT record & mark `Active` |
| `DELETE` | `/api/domains/{id}` | Remove domain |
| `POST` | `/api/keys` | Create API key (`{ "label": "..." }`; returns raw key once) |
| `GET` | `/api/keys` | List masked API keys |
| `DELETE` | `/api/keys/{id}` | Revoke API key |

---

## Frontend Routes

| Route | Component | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `/` | `LandingPage` | Public | Hero & authenticated quick shortener with QR code |
| `/login` | `LoginPage` | Public | Email/password & Google/GitHub OAuth login |
| `/signup` | `SignupPage` | Public | Account registration |
| `/forgot-password` | `ForgotPasswordPage` | Public | Email OTP password reset |
| `/auth/callback` | `AuthCallbackPage` | Public | OAuth code exchange |
| `/unlock/:shortCode` | `UnlockLinkPage` | Public | Password prompt for protected short links |
| `/dashboard` | `DashboardPage` | Protected | Overview metrics, recent links, CSV export |
| `/dashboard/links` | `LinksPage` | Protected | Full link management, filtering, search, CSV export |
| `/dashboard/analytics` | `AnalyticsPage` | Protected | Workspace & per-link analytics with timeframe & link selector |
| `/dashboard/links/:id` | `LinkDetailPage` | Protected | Per-link analytics, QR download, link settings |
| `/dashboard/settings` | `SettingsPage` | Protected | Profile, security, optional custom domains (DNS verify), API keys |
| `/not-found`, `*` | `NotFoundPage` | Public | Invalid/expired/paused link page |

---

## Getting Started (Local Development)

### 1. Backend (`backend/`)
Copy `backend/.env.example` to `backend/.env`:
```properties
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/linkpulse
SPRING_DATASOURCE_USERNAME=postgres
SPRING_DATASOURCE_PASSWORD=your-db-password
SPRING_REDIS_HOST=localhost
SPRING_REDIS_PORT=6379
SPRING_REDIS_PASSWORD=your-redis-password
SUPABASE_JWKS_URL=https://your-project.supabase.co/auth/v1/.well-known/jwks.json
LINKPULSE_INTERNAL_KEY=your-internal-api-key
```
Run on port `8080`:
```bash
cd backend
mvn spring-boot:run
```

### 2. Frontend (`frontend/`)
Copy `frontend/.env.example` to `frontend/.env`:
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
VITE_API_BASE_URL=http://localhost:8080
VITE_SHORT_BASE_URL=http://localhost:8080
```
Run on port `3000`:
```bash
cd frontend
npm install
npm run dev
```
