IIH Presales Hub — v4.10.0  (requires v4.9.0, which is live)
=========================
This replaces the earlier IIH_Hub_v4.10.0.zip from today: same version, now also with phase dates.

Upload: drag the CONTENTS of UPLOAD_TO_GITHUB into the root of IIH-Projects-Management/presales-hub
(keep the js/ folder; js/richtext.js is a NEW file), commit, wait ~1 minute, hard-refresh (Ctrl+Shift+R).
The version should read 4.10.0.

What's new
  1. Text formatting
     - Every text box has a formatting bar: B (bold), bullet list, numbered list. Ctrl/Cmd+B makes bold.
       Inside a list, Enter starts the next item; Enter on an empty item ends the list.
       Boxes where each line is its own item (e.g. Scope & Vision lists) show only B.
     - Saved text is shown formatted wherever it is displayed.
     - Word, PowerPoint, the leadership e-mail text and copied briefs show the words without the marks.
  2. Copy buttons that sat over text on product pages removed (30-second pitch, objections, RFP answers).
  3. Delivery timeline: phase start and end dates
     - Edit a phase to set a start date and an end date (both optional).
     - Changing the start can move the phase's items with it (tick box, on by default). Items that start
       right after another item keep following that item.
     - The phase card, the Gantt and the Excel export use the typed dates, marked "Set dates".
     - Items that start before or end after the phase dates are flagged on the phase card.
     - A phase cannot start before the project start date, and the end cannot be before the start.
  4. Help centre: new article on formatting; Delivery timeline description updated.

Files: index.html; js/app.js, docgen.js, help.js, leadership.js, leads.js, richtext.js (new)

Firebase rules: NO change. Do not re-publish rules.
