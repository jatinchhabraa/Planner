# Planner

A personal day planner for organizing the things you want to do and building steady routines. It runs in the browser, adapts to phones and laptops, and syncs your signed-in planner between devices with Supabase.

**Live app:** [jatinplanner.vercel.app](https://jatinplanner.vercel.app)

## What it can do

- **Plan your days:** Add tasks and events, schedule them by date and time, set durations, add notes and checklists, and create repeating plans.
- **See your week:** Switch between list, hourly, and month views; move items between days; search plans, goals, habits, workouts, and journal entries.
- **Build habits and goals:** Track weekly habits, streaks, goal progress, milestones, and daily completion.
- **Track water:** Log water by serving size or exact amount, set a daily target, and choose milliliters or fluid ounces.
- **Record workouts:** Create exercises and workout plans, schedule sessions, log sets, and review training history and personal bests.
- **Focus and reflect:** Run focus sessions and keep dated journal notes with mood ratings.
- **Move calendar events:** Import `.ics` calendar files and export planned events as `.ics`.
- **Keep your data portable:** Download or restore a JSON planner backup at any time.
- **Use it across devices:** Sign in with the same account on your phone and laptop. Changes sync through Supabase.

## Use the app

Open the live app and create an account or sign in. On the first sign-in, the app uploads planner data already saved in that browser if there is no cloud copy yet. Use the same account on each device to access the same planner.

On iPhone, open the app in Safari, tap **Share → Add to Home Screen**. After an app icon update, remove the old shortcut and add it again to refresh the icon.

## How it is built

- `ambitious-planner-vercel/index.html` contains the planner UI and app logic.
- `ambitious-planner-vercel/cloud.js` connects the browser app to Supabase Auth and sync.
- `ambitious-planner-vercel/planner-icon.png` is the browser and iPhone Home Screen icon.
- `ambitious-planner-vercel/supabase-setup.sql` creates the per-user planner table and Row Level Security policies.

The Supabase publishable key is used by the browser client and is not a secret. Row Level Security limits each signed-in user to their own planner row. Never add a Supabase service-role key, database password, or email password to this repository.

## Supabase setup

For a new Supabase project:

1. Run `ambitious-planner-vercel/supabase-setup.sql` in the Supabase SQL Editor.
2. Enable email/password sign-in under **Authentication → Sign In / Providers**.
3. Under **Authentication → URL Configuration**, set the Site URL to the deployed app URL and add that URL to the allowed Redirect URLs.
4. Configure email confirmation according to your needs. Supabase's built-in email sender has low delivery limits; custom SMTP is needed for reliable email to arbitrary addresses.

The current browser connection is configured in `cloud.js`. Updating the Supabase project requires changing its URL and publishable key there, then committing and deploying that change.

## Deploy with Vercel

This is a static site with no build step. Import the GitHub repository into Vercel, set **Root Directory** to `ambitious-planner-vercel`, select **Other**, and leave the build command blank. Vercel deploys new commits pushed to the connected production branch.

## Local preview

Serve the project folder over HTTP (the ES module in `cloud.js` will not load from a `file://` URL). For example, from `ambitious-planner-vercel`:

```powershell
python -m http.server 8000
```

Then open `http://localhost:8000`. Add that local URL to Supabase Redirect URLs if testing sign-in locally.

## Data and privacy

Planner data is stored in the `planner_state` table as one JSON document per account. RLS policies in the SQL setup restrict reads and writes to the authenticated owner. Browser localStorage remains a local cache; Supabase is used to sync the signed-in planner across devices. JSON backups are still available in the app's Settings.
