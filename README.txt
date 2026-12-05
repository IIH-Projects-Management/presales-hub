IIH Presales Hub v4.5.0: opportunity journey, phase 1 part 1

Database rules: no change, nothing to do in Firebase.

Upload to the repository ROOT, replacing:
  index.html
  js/app.js  js/leads.js  js/leadership.js  js/engage-mig.js  js/guide.js
Commit, wait a minute, press Ctrl+Shift+R. The access tooltip shows v4.5.0.
(Requires v4.4.1, which is live.)

What changed
- Stage 2 is now called "Qualification" (was "Contacted"); past history keeps its wording.
- New lead: source is a fixed choice (direct relationship, referral, Etimad tender, other)
  with a detail line; "What is needed, in brief" added. Both are required for new leads only.
- Typing a client that already has an account shows "Existing client"; the new lead joins
  that account instead of creating a second one. Renaming that lead does not rename the account.
- Qualification decision on every open lead: Go, Hold (with a review date) or No-bid, each
  with a reason; Reopen undoes hold or no-bid. Missing conditions become actions with an
  owner and a date, and show as the lead's next step. Go on a lead in Qualification moves it
  to Discovery.
- Sales status shown on the lead and in the list (On hold, No-bid). No-bid leads leave the
  open pipeline and the leadership counts.
- A lead without an owner or a dated first action shows a reminder.
