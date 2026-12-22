# 🛡️ Zoho QC Toolkit

> Lightweight automation for Quality Control teams using Zoho CRM.
> Google Apps Script + bookmarklets. **No admin access, no API, no installed software.**
> Saves ~90 minutes of manual work per shift.

---

## The Problem

QC teams in sales-driven operations (dental clinics, call centers, service businesses) are responsible for enforcing SLAs on new leads — typically: **every new lead must be contacted within 3 hours** or it gets re-assigned.

Without tooling, a QC agent spends their entire shift:

1. Watching the Zoho "First Contact" queue for new leads.
2. Copying each lead link into a spreadsheet, one by one.
3. Pinging the responsible employee on WhatsApp with the link.
4. Mentally tracking who is approaching the 3-hour deadline.
5. Manually re-assigning leads that breach the SLA.
6. Daily: picking 10 "Not Qualified" leads from a backlog of 700+ and re-distributing them by language.

This is **~90 minutes of pure clerical work per shift**, plus continuous mental load.

---

## The Solution

This toolkit automates the clerical parts while keeping every decision (re-assign, message send, employee choice) in the hands of the QC agent. It works entirely within the agent's browser and their existing Google Sheet — **no admin permissions, no API keys, no new services**.

### Three components

| Component | What it does |
|-----------|--------------|
| **Google Apps Script** | Adds a `🛡️ QC Tools` menu to the existing tracking sheet. One click calculates SLA deadlines, color-codes rows (green/yellow/red), generates ready-to-send WhatsApp messages, archives completed leads, and (optionally) refreshes itself every 15 minutes. |
| **Bookmarklet #1: Grab Zoho Leads** | On the Zoho `Team Reports → First Contact SLA` page, one click scrapes every visible lead row and copies them to the clipboard in tab-separated format — ready to paste directly into the sheet's columns. |
| **Bookmarklet #2: Pick 10 Not Qualified** | On the `Not Qualified` list, one click selects the first 10 visible leads so the agent can `Actions → Change Owner` in bulk. |

---

## Impact

| Task | Before | After |
|------|--------|-------|
| Pull 10 fresh leads into the sheet | ~30 min of copy-paste | 30 seconds |
| Send WhatsApp alerts to overdue employees | ~10 min writing messages | ~1 min of clicking pre-filled links |
| Monitor the 3-hour SLA | Continuous mental tracking | Fully automatic (colored rows + optional 15-min auto-refresh) |
| Daily Not Qualified redistribution (10 leads) | ~10 min of manual selection | ~1 min |
| **Total per shift** | **~90 minutes + mental load** | **~15 minutes** |

**Decisions that stay manual (by design):** re-assigning a lead, choosing a replacement employee, sending the actual WhatsApp message, confirming re-distributions. These are punitive or judgment calls that must remain the human agent's responsibility and audit trail.

---

## Quick Start

### 1. Install the Apps Script (5 min)

```
Open your tracking Google Sheet
  → Extensions → Apps Script
  → Paste the contents of apps-script/Code.gs
  → Save (Cmd/Ctrl + S)
  → Reload the sheet
```

A new menu `🛡️ QC Tools` appears in the top bar.

### 2. Install the Bookmarklets (2 min)

```
Open bookmarklets/installer.html in Chrome
  → Press Cmd/Ctrl + Shift + B to show the bookmarks bar
  → Drag both buttons to the bar
```

### 3. (Optional) Enable auto-refresh every 15 minutes

```
In the Apps Script editor, select the function setupAutoCheck
  → Click Run (▶️)
  → Approve the trigger permission
```

Full step-by-step install: [docs/SETUP.md](docs/SETUP.md)
User handbook: [docs/USER-GUIDE.md](docs/USER-GUIDE.md)

---

## Expected Sheet Structure

The Apps Script assumes these columns (A through R):

| Col | Field | Filled by |
|-----|-------|-----------|
| A | QC user | Manual |
| B | Zoho Link | Bookmarklet |
| C | Client Name / Number | Bookmarklet |
| D | Manager | Manual |
| E | Assigned Employee | Manual |
| F | Date | Bookmarklet |
| G | Fresh Lead Arrival Time | Bookmarklet |
| H | 3-Hour SLA Start | Bookmarklet |
| I | SLA Deadline | **Apps Script** |
| J | Time Remaining | **Apps Script** |
| K | First Contact Time | Bookmarklet |
| L | Contact Evidence | Bookmarklet |
| M | Compliance Status | **Apps Script** |
| N | Reassignment Required | **Apps Script** |
| O | Reassigned To | Manual |
| P | Reassignment Time | Manual |
| Q | Reassignment Count | Manual |
| R | QC Reviewer | Manual |

---

## Privacy & Safety

- ✅ **Lead data never leaves your Google Workspace.** No third-party AI, no external services, no cloud scrapers.
- ✅ **No admin access to Zoho required.** Works with standard QC-level permissions.
- ✅ **No API tokens or stored passwords.** The bookmarklets run in the agent's own browser session.
- ✅ **No installed software.** Everything is either a bookmark or a script inside the existing Google Sheet.
- ✅ **Audit-friendly.** Every re-assignment is still performed manually by the QC agent inside Zoho, so the Zoho audit log reflects the human decision-maker.
- ⚠️ If Zoho ships a redesign of the First Contact SLA page, the bookmarklet's CSS selectors (`tr`, `td` indexes) may need a 10-minute update — see the comments in `bookmarklets/grab-zoho-leads.js`.

---

## Repository Structure

```
zoho-qc-toolkit/
├── README.md                              # this file
├── LICENSE                                # MIT
├── apps-script/
│   └── Code.gs                            # paste into Apps Script editor
├── bookmarklets/
│   ├── installer.html                     # drag-to-install page
│   ├── grab-zoho-leads.js                 # readable source + minified
│   └── pick-10-not-qualified.js           # readable source + minified
└── docs/
    ├── SETUP.md                           # installer guide
    └── USER-GUIDE.md                      # daily workflow handbook
```

---

## Why This Design

The temptation with "automate QC work" is to reach for Python + Playwright + a scheduler and build a daemon that clicks through Zoho autonomously. That approach:

1. Requires installing software on the agent's machine (visible to IT).
2. Automates re-assignment, which is a punitive decision that should stay human-owned.
3. Would show up in Zoho audit logs as unnaturally periodic activity.
4. Could re-assign a lead incorrectly at 3 AM with nobody to catch it.

This toolkit deliberately stops short of that. It handles the clerical drudgery (scraping, calculating, formatting messages) and hands back control at every decision point. The agent still clicks "Change Owner" themselves — just without the 90 minutes of preceding data entry.

---

## License

MIT — use freely, attribution appreciated.
