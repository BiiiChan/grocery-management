# Grocery Management App (MERN + Vite)

A simple grocery management app built with:

- **Client**: React 18 + Vite
- **Server**: Express + Mongoose
- **DB**: MongoDB

## Structure

- `client/` – Vite React app
- `server/` – Express API with MongoDB via Mongoose
- `package.json` – npm workspace root with scripts

## Prerequisites

- Node.js 18+
- MongoDB running locally (or a MongoDB Atlas connection string)

## Setup

1) Install dependencies at the repo root:

```bash
npm install
```

2) Create server environment file:

```bash
# copy example and edit if needed
cp server/.env.example server/.env
```

If on Windows PowerShell:

```powershell
Copy-Item server/.env.example server/.env
```

Optionally edit `server/.env` to point to your MongoDB instance.

3) Start dev servers (runs client on 5173 and server on 5000):

```bash
npm run dev
```

- Client: http://localhost:5173
- API: http://localhost:5000

The Vite dev server proxies `/api/*` to the Express server.

## API Endpoints

- `GET /api/health`
- `GET /api/groceries`
- `POST /api/groceries` – body: `{ name, quantity, unit, category, purchased }`
- `GET /api/groceries/:id`
- `PUT /api/groceries/:id`
- `DELETE /api/groceries/:id`

## Build client for production

```bash
npm run build
```

Then preview locally:

```bash
npm run preview
```
