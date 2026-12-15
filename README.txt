IIH Presales Hub — v5.0.0  (Release 1 of the redesign)
=========================
Brings the live site (v4.9.0) to v5.0.0 in one upload. It includes everything in v4.10.0 (text formatting,
copy buttons removed, phase start/end dates), so you do not need to upload IIH_Hub_v4.10.0.zip separately.

Upload: drag the CONTENTS of UPLOAD_TO_GITHUB into the root of IIH-Projects-Management/presales-hub
(keep the js/ folder; js/home.js and js/richtext.js are NEW files), commit, wait ~1 minute, hard-refresh
(Ctrl+Shift+R). The version (hover your initials) should read 5.0.0.

What's new in 5.0.0 — no data changes
  - Top menu in the dark header with hover drop-downs (tap on phones, Tab/Enter on keyboard):
      Home · Clients ▾ · Products ▾ · Insights ▾ (Leadership) · Platform guide ▾ · Settings (sliders icon)
    The white tab bar under the header is gone, so pages use more of the screen.
  - Clients ▾: Leads, New lead, Client engagements, Client accounts, Actions, Risks and issues, Decisions,
    Requirements (technical team: My actions). Products ▾: every product page, All products, Product finder,
    Templates. Insights ▾: Leadership summary, Engagement dashboard, Audit trail.
  - Your initials (top corner) open your access level, Preview as (Leadership) and Sign out.
  - New Home page ("My work"): your actions due in 14 days and overdue, what waits on clients, open risks,
    your open leads, Needs attention (overdue, next-step date passed, no client contact, no next step,
    open blockers) and Coming up (planned meetings and lead next steps in 14 days).
  - Start page by role: Leadership → Leadership summary; account managers, PMs, technical team and viewers →
    Home; clients → Products. The IIH logo returns you to your start page. Old links (#leads, #eng…) still work.
  - Help centre: "Finding your way" rewritten for the new menu.
From 4.10.0: formatting bar (bold, bullets, numbers), copy buttons over text removed, phase start/end dates
in the delivery timeline, new help articles.

Files: index.html; js/app.js, docgen.js, help.js, leadership.js, leads.js, home.js (new), richtext.js (new)

Firebase rules: NO change. Do not re-publish rules.

Not in this release (next releases, as agreed): the client page with the journey map, the opportunity page,
the pipeline board, and the merge of leads and engagements into clients and opportunities.
