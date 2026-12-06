# Chohan Garments — Warehouse Management

Next.js inventory and accounting application for Chohan Garments, Multan.

## Features

Suppliers, products, categories, customers, purchases, Bill/Bilty payments, sales, stock movements, reports, settings, dark/light themes, Supabase RLS and private document storage.

## Local setup

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Set these values in `.env.local`:

```text
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

Never commit `.env.local` or expose the service-role key to browser code.

## Supabase setup

1. Create a Supabase project.
2. Run `supabase/migrations/202612060001_initial_schema.sql` in the SQL editor.
3. Configure Email/Password authentication.
4. Create the first user in Authentication → Users.
5. Insert an administrator profile:

```sql
insert into public.profiles(id, full_name, role)
values ('USER_UUID', 'Administrator', 'administrator')
on conflict(id) do update set role='administrator', is_active=true;
```

The migration creates the private `chohan-documents` storage bucket. Configure authenticated storage policies for Bill/Bilty documents.

## Accounting rules

- Bill and Bilty amounts are stored separately.
- Bill payments reduce only Bill remaining balance.
- Bilty payments reduce only Bilty remaining balance.
- Combined remaining balance is the sum of both remaining balances.
- Monetary values are stored as integer PKR values.
- Overpayment must be prevented or recorded as an explicitly tracked advance.

## Commands

```powershell
npm test
npm run lint
npm run build
npm run dev
npm start
```

## GitHub and Vercel

Push to GitHub and import the repository in Vercel. Add the Supabase environment variables to Vercel. Configure the Supabase production redirect URLs and private storage policies for the Vercel domain.

Database backups depend on the Supabase subscription; configure scheduled external exports for production financial data.
