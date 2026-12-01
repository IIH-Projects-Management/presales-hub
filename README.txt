IIH Presales Hub v4.4.1: all changes in one upload (replaces the v4.4.0 zip)

Database rules: no change, nothing to do in Firebase.

UPLOAD the contents of UPLOAD_TO_GITHUB to the repository ROOT, keeping the folders,
replacing existing files:
  index.html
  js/app.js  js/boot.js  js/leads.js  js/leadership.js
  js/engage.js  js/engage-reg.js  js/engage-mig.js  js/guide.js
  assets/guide/hub-walkthrough.mp4
Commit, wait a minute, press Ctrl+Shift+R. The access tooltip shows v4.4.1.

New in v4.4.1
- Meeting prep: each tick is saved immediately, with a status next to the questions
  ("Saving…", then "Saved", or "Not saved" if it failed). The browser warns before
  leaving or refreshing while a save is still running.
- Migration validation: checks that every record copied from the lead still matches it,
  in the same order. Records added to the lead after the migration (for example later
  stage changes) no longer count as a failure; they are listed as information.
- Sales stage history on the lead and in the engagement timeline now also shows stage
  changes made on the lead after the migration.
