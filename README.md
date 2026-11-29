<<<<<<< HEAD
# X-Clone

A responsive X-inspired social application built with React, Vite, Express, and MongoDB. It supports account creation and sign-in, a public timeline for signed-in users, profiles, follows, posts, image attachments, comments, likes, reposts, search, trending hashtags, and notifications.

## Technology

- **Client:** React, Vite, JavaScript, React Router, Axios, Lucide icons, CSS
- **API:** Node.js ES modules, Express, Mongoose, Zod
- **Authentication:** bcryptjs password hashing, JWT in an HTTP-only cookie, Google OAuth 2.0
- **Media:** Cloudinary image storage
- **Tests:** Node test runner, Supertest, mongodb-memory-server

## Structure

```text
client/
  src/
    components/     Shared UI and post components
    context/        Authentication context
    layouts/        Authentication and application layouts
    pages/          Login, registration, feed, search, profile, post, notifications
    services/       Axios API client
    utils/          Small presentation helpers
  vercel.json       SPA fallback and same-origin API proxy
server/
  config/           MongoDB connection
  controllers/      Request handlers
  middleware/       Authentication, validation, origin and error handling
  models/           User, Post, Comment, Notification, Follow, Like, Repost
  routes/           REST API routes
  services/         Cloudinary upload service
  tests/            API integration tests
  validation/       Zod input schemas
render.yaml         Render service blueprint
```

Follow, like, and repost relationships are stored in indexed reference collections rather than growing arrays on user or post documents. Comments and notifications are separately paginated.

## Requirements

- Node.js 20.19+ (Node.js 24 LTS recommended)
- npm
- MongoDB Atlas or a local MongoDB instance

## Local setup

From the project root, install each deployable app independently:

```sh
npm install --prefix client
npm install --prefix server
```

Copy `client/.env.example` to `client/.env` and `server/.env.example` to `server/.env`. Configure at least:

- `server/.env`: `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`, and `NODE_ENV=development`.
- `client/.env`: `VITE_API_URL=/api`.

Generate a local JWT secret without putting it in source control:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

The `.env` files are ignored by Git. Never commit credentials or paste them into source files.

Start the API and frontend in separate terminals:

```sh
npm run dev:server
npm run dev:client
```

Open `http://localhost:5173`. Vite proxies `/api` to the API on `http://localhost:5000`. The API’s `GET /api/health` returns `200` when MongoDB is connected and `503` when it is unavailable. In development the API still starts without MongoDB so the health response explains the missing dependency; production startup requires a working `MONGODB_URI`.

## Environment variables

| Variable | Where | Purpose |
| --- | --- | --- |
| `PORT` | Server | HTTP port; defaults to `5000` locally. Render supplies its own port. |
| `MONGODB_URI` | Server | MongoDB connection string. |
| `JWT_SECRET` | Server | Private signing secret; use a random value of at least 32 characters in production. |
| `CLIENT_URL` | Server | Allowed frontend origin(s), comma-separated if necessary. |
| `NODE_ENV` | Server | Use `production` on Render. |
| `GOOGLE_CLIENT_ID` | Server | Google OAuth client ID. |
| `GOOGLE_CLIENT_SECRET` | Server | Private Google OAuth client secret. Never expose this to Vite. |
| `GOOGLE_CALLBACK_URL` | Server | OAuth redirect URI registered with Google. Locally: `http://localhost:5000/api/auth/google/callback`; with the Vercel proxy: `https://YOUR_APP.vercel.app/api/auth/google/callback`. |
| `CLOUDINARY_CLOUD_NAME` | Server | Cloudinary cloud name for image uploads. |
| `CLOUDINARY_API_KEY` | Server | Cloudinary API key. |
| `CLOUDINARY_API_SECRET` | Server | Private Cloudinary API secret. |
| `VITE_API_URL` | Client | API base URL; use `/api` with the included proxy configuration. |

Google sign-in is shown only when all three Google OAuth server variables are configured. Image uploads require Cloudinary credentials; without them, the API reports that uploads are not configured, while text posts and the rest of the app remain available.

## API

All endpoints are prefixed with `/api`. Authenticated endpoints use the HTTP-only `xclone_session` cookie. List endpoints accept `page` and `limit` where applicable (limit is capped at 50).

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | API and MongoDB readiness |
| `POST` | `/auth/register` | Register, hash password, create session |
| `POST` | `/auth/login` | Sign in |
| `POST` | `/auth/logout` | Clear the session cookie |
| `GET` | `/auth/me` | Current signed-in user |
| `GET` | `/auth/providers` | Enabled OAuth providers |
| `GET` | `/auth/google` | Begin Google OAuth |
| `GET` | `/auth/google/callback` | Complete Google OAuth |
| `GET`, `POST` | `/posts` | List newest posts / create a post |
| `GET`, `DELETE` | `/posts/:postId` | Read a post / delete your own post |
| `POST` | `/posts/:postId/like` | Toggle like |
| `POST` | `/posts/:postId/repost` | Toggle repost |
| `GET`, `POST` | `/posts/:postId/comments` | List / create comments |
| `GET` | `/users/:username` | Read a profile |
| `PUT` | `/users/profile` | Update your profile |
| `POST` | `/users/:userId/follow` | Toggle follow |
| `GET` | `/users/:username/followers` | List followers |
| `GET` | `/users/:username/following` | List followed users |
| `GET` | `/users/suggestions` | Suggested accounts |
| `GET` | `/search?q=...&type=...` | Search people, posts, or hashtags |
| `GET` | `/search/trending` | Trending hashtags from recent posts |
| `GET` | `/notifications` | List your notifications |
| `PUT` | `/notifications/:id/read` | Mark one notification as read |
| `PUT` | `/notifications/read-all` | Mark all notifications as read |
| `POST` | `/uploads/images` | Upload one image to Cloudinary (5 MB max) |

Request bodies are validated on the server. API errors use a JSON `{ "error": "..." }` response. Content is rendered as text, not HTML.

## Testing and production build

```sh
npm run test
npm run lint
npm run build
```

API tests use an ephemeral MongoDB server and may download a MongoDB test binary on the first run. No Atlas connection is needed for these tests.

## Deployment

### MongoDB Atlas

Create a database and database user, then set the Atlas connection string in Render as `MONGODB_URI`. Allow connections from your Render service’s outbound network according to your Atlas network access policy. Do not place the URI in client variables.

### Render API

- Root directory: `server`
- Build command: `npm install`
- Start command: `npm start`
- Health check: `/api/health`

The root `render.yaml` provides this service configuration and marks credentials as values to configure in the Render dashboard. Set `NODE_ENV=production`, `MONGODB_URI`, a strong `JWT_SECRET`, `CLIENT_URL` to your deployed Vercel origin, and the optional OAuth/Cloudinary variables as needed.

### Vercel client

- Root directory: `client`
- Build command: `npm run build`
- Output directory: `dist`
- Set `VITE_API_URL=/api`.

`client/vercel.json` sends `/api/*` requests through the Render service named `x-clone-api` and provides the SPA fallback for React Router routes. If Render assigns a different service hostname, update the API rewrite destination in `client/vercel.json` before deploying. Set `CLIENT_URL` to the Vercel origin and, when using Google OAuth, register the Vercel-proxied callback URL shown above in Google Cloud Console. The proxy keeps browser API calls on the frontend origin, which is important for secure cookie-based sessions.

For custom domains, update the Vercel rewrite destination, `CLIENT_URL`, and Google’s authorized redirect URI to match your domains. Keep `GOOGLE_CLIENT_SECRET`, `JWT_SECRET`, MongoDB credentials, and Cloudinary secrets only in server-side environment configuration.
=======
# x-clone
>>>>>>> c902bce9edd27ca8ef326c123dfedb1d87c9b029
