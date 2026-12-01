IIH Presales Hub v4.3.1: account owner drop-down and owner summary by lead
(contains everything since v4.0.0)

1. DATABASE RULES
   If you already published the v4.2 rules (header "(v4.2: ... invitations)"), nothing to do.
   Otherwise publish NOT_FOR_GITHUB/firestore.rules in Firebase console > Firestore > Rules.

2. UPLOAD to the repository ROOT, keeping the folders (contents of UPLOAD_TO_GITHUB):
     index.html, js/app.js, js/boot.js, js/leads.js, js/leadership.js, js/engage.js,
     js/engage-reg.js, js/guide.js, assets/guide/hub-walkthrough.mp4
   Commit, wait a minute, press Ctrl+Shift+R. The access tooltip shows v4.3.1.

What changed
- Product finder: each suggested product lists the ticked signals that led to it.
- Search: finds Arabic and English names (Oracle / أوراكل, SAP / ساب, Qiyas / قياس ...),
  ignores Arabic spelling variants, and also searches the Arabic product text.
- Leadership and Leads: open leads without a value are flagged; the pipeline shows
  "Not set" instead of 0 SAR when no open lead has a value (page, e-mail and deck).
- Lead page: "Move the next step(s) to the action tracker" splits the Next step text into
  separate actions, each with its own owner and date. The nearest open one is then shown
  as the lead's next step everywhere.
- Leads follow-ups: "Unassigned" filter, and grouping into Overdue / Today / Rest of the week.

New in v4.3.1
- Lead page: "Account owner (IIH)" is a drop-down of the people with access to the portal
  (pending sign-ups excluded). An owner typed in earlier is kept and marked "(not a portal user)"
  until you pick someone from the list.
- Leadership > By owner: each owner row lists their leads (stage and value, overdue marked).
  Pipeline shows "Not set" instead of 0 SAR, and "+N not set" when only some leads have a value.
