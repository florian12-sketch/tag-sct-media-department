# TAG - SCT Media Department — real-site starter

**Tanzania Assemblies of God – Shekinah Calvary Temple**

This is a full-stack application starter, not a hosted/live deployment yet. It uses:
- React + Vite frontend
- Supabase Auth for member accounts
- PostgreSQL database with Row Level Security
- Supabase Storage for learning resources and public media
- Admin-only policies and approval workflow
- Five official working units and per-unit experience levels

## 1. Requirements
- Node.js 20+
- A Supabase account/project
- A verified sender/email provider configured in Supabase Auth
- For SMS OTP: an SMS provider configured in Supabase Auth (for example Twilio). Phone authentication must be enabled in Supabase.
- A hosting account such as Vercel or Netlify

## 2. Create the database
1. Create a new Supabase project.
2. Open **SQL Editor**.
3. Run `supabase/migrations/001_initial_schema.sql`.
4. In Authentication → URL Configuration, set the Site URL and allowed redirect URLs to your eventual production domain and local development URL (`http://localhost:5173`).
5. In Authentication → Providers → Email, enable email signup and configure confirmation. For numeric email OTP, customize the confirmation email template to include `{{ .Token }}`. The app's verify form expects the 6-digit signup token.
6. Enable Phone provider and configure an SMS provider if you want SMS verification. SMS OTP is not available until this provider is configured.

## 3. Configure and run
```bash
npm install
cp .env.example .env
```
Set:
```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```
Copy the exact supplied TAG–SCT logo to `public/tag-sct-logo.webp`.

Then:
```bash
npm run dev
```
For a production build:
```bash
npm run build
```

## 4. Create the first administrator
1. Register your own account through the site.
2. Confirm your email.
3. In Supabase SQL Editor, run (replace the email):
```sql
update public.profiles
set role = 'admin'
where email = 'YOUR_ADMIN_EMAIL';
```
4. Sign out and sign back in. The Admin link appears for that account.

Only project owners/database administrators should run this bootstrap SQL. Never provide a public admin registration form.

## 5. Deploy
1. Push this project to a private GitHub repository.
2. Import the repository into Vercel or Netlify.
3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as deployment environment variables.
4. Set the Supabase Auth Site URL and redirect allow-list to the production domain.
5. Deploy the Vite project (build command `npm run build`, output directory `dist`).

## 6. Security and launch checklist
- Never expose a Supabase `service_role` key in frontend code or public Git.
- Configure email sender/domain and SMS provider before enabling public signups.
- Test email confirmation, password reset, and SMS OTP with real devices.
- Test all Row Level Security policies using separate member and admin accounts.
- Restrict learning file access to approved members; keep private resources in `media-learning`.
- Upload only content the department has permission to share.
- Configure backups, retention, privacy notice, and contact details.
- Add an admin workflow for schedule assignments and social links before treating those as fully manageable from the UI. The database tables and security policies are included; the initial dashboard UI focuses on application review, member list, learning resource links and announcements.
- Do not collect live member data until the project has been configured and tested.

## 7. Current implementation notes
- Signup uses Supabase email/password signup. Supabase sends the configured confirmation email.
- The member application is submitted after login and includes unit selections, experience levels, and consent timestamp/text.
- Admin can approve/reject applications and publish resource links and announcements.
- Public schedule, updates, resources and social links are read from the database.
- Phone OTP is scaffolded as a sign-in OTP action; to make phone-first account creation and link it to an email/password identity, complete and test the Supabase phone identity-linking flow for your chosen auth configuration before public launch.
- The admin schedule editor, direct file upload UI, profile management, and activity-log UI are next implementation tasks. Database tables/storage and access policies are already prepared.
