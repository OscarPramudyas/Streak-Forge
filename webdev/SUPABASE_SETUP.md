# StreakForge Supabase Setup Guide

## 1. Create Supabase project
1. Go to https://supabase.com and create a new project.
2. Wait for the database to finish provisioning.

## 2. Run schema SQL
1. Open **SQL Editor** in Supabase.
2. Paste everything from [schema.sql](schema.sql).
3. Run it once.

## 3. Get project keys
1. Open **Project Settings -> API**.
2. Copy:
   - Project URL
   - Anon public key

## 4. Configure frontend env
1. Create `.env` file in project root.
2. Add values:

```bash
VITE_SUPABASE_URL=YOUR_SUPABASE_URL
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

## 5. Serve locally
Install and run React app:

```bash
npm install
npm run dev
```

Then open the local URL in browser.

## 6. Verify app flow
1. Register a new user.
2. Create at least one habit.
3. Mark habit complete.
4. Check stats update (XP, level, streak).
5. Mark missed to see penalty.

## Notes
- Auth uses Supabase email/password sign-in.
- All tables use RLS, so each user can only access their own data.
- Level formula in app code: `level = floor(xp / 100) + 1`.
