IIH Presales Hub — v4.9.0
=========================
The live site is on v4.6.0. This ONE package brings it to v4.9.0 and replaces IIH_Hub_v4.7.0.zip and
IIH_Hub_v4.8.0.zip (you do not need to upload those).

Upload: drag the CONTENTS of UPLOAD_TO_GITHUB into the root of IIH-Projects-Management/presales-hub
(keep the js/ and docs/ folders; js/opps.js is a NEW file), commit, wait ~1 minute, hard-refresh
(Ctrl+Shift+R). The version should read 4.9.0.

New in 4.9.0 (lead registration)
  - Opportunities tab on every lead: opportunity register (code, name and need in AR/EN, solution type,
    roadmap phase, goals, products, value, status), client goals, roadmap phases, first-meeting date,
    documents on file. Total value with "Use as deal value".
  - Timeline items link to the register by code; renaming a code updates linked items.
  - "Update Scope & Vision from this register" rewrites In scope + Strategic objectives in both languages.
  - Client profile on the Overview tab (official names AR/EN, founded, branches, size, accreditations);
    copied to the client account and shown on the account page.
  - A lead cannot move to Scope & Vision / Proposal / Negotiation / Won without a client contact;
    a warning shows on leads already there without one.
  - Leadership: "Add product" on the Products home page now saves (as Draft). Drafts are left out of the
    showcase export.
  - Help centre: new articles "Opportunities, goals, roadmap and documents" and "Adding a new product".
From 4.8.0: Scope & Vision kept in Arabic and English. From 4.7.0: Integrations section, product documents.

Files: index.html; js/app.js, catalog.js, prodedit.js, help.js, leads.js, opps.js (new), engage.js,
engage-mig.js; docs/MAPE-HASSAD-Integration-Sales-Demo-Guide.pdf

Firebase rules: NO change. Do not re-publish rules.
