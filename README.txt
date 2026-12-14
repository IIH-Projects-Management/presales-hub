IIH Presales Hub — v4.10.0  (requires v4.9.0, which is live)
=========================
Upload: drag the CONTENTS of UPLOAD_TO_GITHUB into the root of IIH-Projects-Management/presales-hub
(keep the js/ folder; js/richtext.js is a NEW file), commit, wait ~1 minute, hard-refresh (Ctrl+Shift+R).
The version should read 4.10.0.

What's new
  - Every text box has a formatting bar: B (bold), bullet list, numbered list. Ctrl/Cmd+B makes bold.
    Inside a list, Enter starts the next item; Enter on an empty item ends the list.
    Boxes where each line is its own item (e.g. Scope & Vision lists) show only B.
  - Saved text is shown formatted (bold, bullets, numbers) wherever it is displayed: lead fields,
    engagement notes and updates, product pitch, and other multi-line text.
  - Word (Scope & Vision), the PowerPoint deck, the leadership e-mail text and copied meeting briefs show
    the words without the formatting marks; the leadership e-mail's HTML keeps bold and lists.
  - Removed the "Copy" buttons that sat over text on product pages: 30-second pitch, objection answers,
    RFP answers.
  - Help centre: new article "Formatting text: bold, bullets and numbers".

Files: index.html; js/app.js, docgen.js, help.js, leadership.js, leads.js, richtext.js (new)

Firebase rules: NO change. Do not re-publish rules.
