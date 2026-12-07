# Chohan Garments — MERN Purchase Records

A local business app built with MongoDB, Express, React, and Node.js. The main workflow is to create a purchase folder using any name, select its supplier, and keep the purchase date, products, Bill amount, optional Bilty charges, and notes together.

## Run locally

Requirements: Node.js 24+ and a MongoDB Atlas cluster. A local MongoDB Community Server can also be used.

```powershell
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Next.js serves the React app with Turbopack; the Express API runs on port 4000 and Next.js proxies `/api` requests to it.

## Connect MongoDB Atlas

1. Create an Atlas cluster, a database user, and add this computer's public IP address to the project's IP access list.
2. In Atlas, choose **Connect** and copy the Node.js driver connection string.
3. Put the URI in `.env.local` as `MONGODB_URI`, replacing the username, password, and cluster host. Use `chohan_garments` as the database name. URL-encode special characters in the database user's password.
4. Keep `.env.local` private and uncommitted. The Atlas database user is separate from the app's sign-in account.

MongoDB Compass is optional; it can connect to the same Atlas URI to inspect and manage records. Compass is not required to run the app.

Set the administrator username, scrypt password hash, and session secret in the ignored `.env.local`. Use a unique, strong password before exposing the app outside your computer.

## Environment variables

Copy `.env.example` to `.env.local` and set:

- `MONGODB_URI`: Atlas or local MongoDB connection string.
- `API_INTERNAL_URL`: Express API origin for the Next.js proxy; defaults to `http://127.0.0.1:4000`.
- `APP_USERNAME`: administrator username.
- `APP_PASSWORD_HASH`: scrypt salt and hash separated by `:`.
- `APP_SESSION_SECRET`: a long, random secret for signed login sessions.

Never commit `.env.local` or publish database credentials.

## Purchase folders

Each folder has a user-chosen name, supplier, purchase date, product notes, Bill amount, optional Bilty charges, and notes. Bill and Bilty remain separate; the combined total is calculated from their sum. Folders can be searched, opened, and edited. Payments can be recorded against either balance with a date, method, reference, and note; the folder shows its payment history and remaining balances. Supplier records are managed separately and selectable while recording a purchase.

MongoDB stores supplier and purchase data persistently. Database schema and indexes are defined by the Mongoose models under `server/models`.

## Commands

```powershell
npm run dev
npm run typecheck
npm test
npm run build
npm start
```

## Backups and deployment

Back up the MongoDB database regularly using MongoDB Database Tools (`mongodump`) or an equivalent database backup process.

The current setup is for local development and is not yet ready for a Vercel deployment. The Express API must also be hosted somewhere reachable by the Next.js app, or migrated to Next.js route handlers; set `API_INTERNAL_URL` to that API's URL. The deployed API and web app both need the appropriate environment variables, and Atlas must allow the API host's outbound IP addresses. A MongoDB service installed on this PC is only reachable locally and cannot serve a cloud deployment.
