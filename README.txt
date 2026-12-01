IIH Presales Hub v4.4.0: all changes in one upload
(replaces v4.3.1, v4.3.2 and v4.3.3; contains everything since v4.0.0)

1. DATABASE RULES: no change. They are the v4.2 rules you already published
   (header "(v4.2: ... invitations)"). A copy is in NOT_FOR_GITHUB for reference.

2. UPLOAD the contents of UPLOAD_TO_GITHUB to the repository ROOT, keeping the folders,
   replacing existing files:
     index.html
     js/app.js  js/boot.js  js/leads.js  js/leadership.js
     js/engage.js  js/engage-reg.js  js/guide.js
     assets/guide/hub-walkthrough.mp4
   Commit, wait a minute, press Ctrl+Shift+R. The access tooltip shows v4.4.0.

What is new since v4.3.2
- By owner: one row per person even if the name was typed differently (matched to the
  portal account); click an owner to see their leads.
- Values: "Not set" only when the value field is empty; a value entered as 0 shows 0 SAR.
- Leads search: finds a lead by any contact's name, e-mail or position, including contacts
  kept in the client account, and by owner.
- Meeting prep: the discovery questions you tick are saved on the lead, stay ticked when
  you come back, and the copied brief lists only those questions ("Questions to ask").
  With nothing ticked, the brief lists all questions as before.
