# Chohan Garments — Purchase Records

A purchase-record app built with MongoDB, Next.js, React, and Node.js. The UI and API run together as a single Next.js app. The main workflow is to create a purchase folder using any name, select its supplier, and keep the purchase date, products, Bill amount, optional Bilty charges, and notes together.

## Run locally

Requirements: Node.js 24+ and a MongoDB Atlas cluster. A local MongoDB Community Server can also be used.

```powershell
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Next.js serves the React app and `/api` route handlers, which connect to MongoDB.

## Connect MongoDB Atlas

1. Create an Atlas cluster, a database user, and add this computer's public IP address to the project's IP access list.
2. In Atlas, choose **Connect** and copy the Node.js driver connection string.
3. Put the URI in `.env.local` as `MONGODB_URI`, replacing the username, password, and cluster host. Use `chohan_garments` as the database name. URL-encode special characters in the database user's password.
4. Keep `.env.local` private and uncommitted. The Atlas database user is separate from the app's sign-in account.

MongoDB Compass is optional; it can connect to the same Atlas URI to inspect and manage records. Compass is not required to run the app.

Set the administrator username, scrypt password hash, and session secret in the ignored `.env.local`. Use a unique, strong password before exposing the app outside your computer.

To securely replace the app password, run `npm run set-app-password` in an interactive terminal and follow the hidden prompts. The command updates only `APP_PASSWORD_HASH` in `.env.local`.
To rotate the session-signing key, run `npm run set-session-secret`; it updates only `APP_SESSION_SECRET` in `.env.local` and does not display the new value.

## Environment variables

Copy `.env.example` to `.env.local` and set:

- `MONGODB_URI`: Atlas or local MongoDB connection string.
- `APP_USERNAME`: administrator username.
- `APP_PASSWORD_HASH`: scrypt salt and hash separated by `:`.
- `APP_SESSION_SECRET`: a long, random secret for signed login sessions.

Never commit `.env.local` or publish database credentials.

## Purchase folders

Each folder has a user-chosen name, supplier, purchase date, product notes, Bill amount, optional Bilty charges, and notes. Bill and Bilty remain separate; the combined total is calculated from their sum. Folders can be searched, opened, edited, and deleted. Deleting a folder permanently removes its MongoDB record and its embedded payment history after confirmation. Payments can be recorded against either balance with a date, method, reference, and note; the folder shows its payment history and remaining balances. Supplier records are managed separately and selectable while recording a purchase; a supplier cannot be deleted while purchase folders still reference it.

The Purchase folders page shows one folder per supplier with its total, paid, and remaining amounts; opening it lists that supplier's purchase folders. Each folder shows a Paid / Partly paid / Unpaid status, a Pay button while money is due, and a Paid badge once both balances are cleared. Search covers supplier names, contacts, folder names, products, and notes.

Bill photos can be added to any purchase folder with **Take photo** (opens the phone camera; the site must be served over HTTPS, as on Vercel) or **Upload**. Photos are compressed in the browser to roughly 200–500 KB and stored in MongoDB (`billimages` collection), so no extra storage service is needed. Deleting a folder also deletes its bill photos.

MongoDB stores supplier and purchase data persistently. Database schema and indexes are defined by the Mongoose models under `src/models`.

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

### Deploy the complete app to Vercel

The UI and API both run as a single Next.js app, so one Vercel project can host the complete application.

1. Import this GitHub repository into Vercel and keep the project root at the repository root.
2. Before deploying publicly, set a strong app password locally with `npm run set-app-password` and a private session key with `npm run set-session-secret`. In Vercel project settings, set `MONGODB_URI`, `APP_USERNAME`, `APP_PASSWORD_HASH`, and `APP_SESSION_SECRET` as server-side environment variables. Use the values from your private `.env.local`, and never add the `NEXT_PUBLIC_` prefix.
3. Configure Atlas Network Access for Vercel. Vercel Hobby functions use dynamic outbound IPs; they do not have a fixed IP range to add to Atlas. Vercel Static IPs are available on Pro and Enterprise plans ([Vercel documentation](https://vercel.com/docs/networking/static-ips)). Avoid allowing all IP addresses unless you explicitly accept the additional database exposure risk.
4. Deploy, then test sign-in, creating a supplier, creating a purchase folder, and recording a payment on the Vercel URL.

A MongoDB service installed only on this PC is not reachable by Vercel; use the Atlas cluster for the deployed app.
