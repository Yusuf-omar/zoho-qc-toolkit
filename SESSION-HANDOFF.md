# Session Handoff - Zoho QC Toolkit

> Comprehensive context document for resuming work in a fresh session.
> Last updated: 2026-12-23

---

## 👤 About the User

- **Role**: Quality Control (QC) agent at a dental clinic chain (brand name: **Mavidenta**)
- **CRM**: Zoho CRM (accessed via `one.zoho.com` unified portal)
- **Permissions**: Standard QC-level only. **No admin, no API access, no Zoho developer console.**
- **Current device**: Windows 11, PowerShell, personal laptop
- **Target user device**: A **MacBook** belonging to another QC agent who is **not tech-savvy**
- **Attitude**: Wants to help a colleague who is overworked by manual tasks. Does NOT want to risk getting that colleague fired. Privacy of patient data is a hard constraint.
- **GitHub**: [Yusuf-omar](https://github.com/Yusuf-omar)
- **Repo**: [zoho-qc-toolkit](https://github.com/Yusuf-omar/zoho-qc-toolkit)

---

## 🎯 The Problem

### Task 1 (continuous, all shift) — First Contact SLA
Every new lead that arrives in Zoho CRM must be contacted by the assigned employee within **3 hours**, or the QC agent must re-assign it as a punishment. The QC manually:

1. Watches the Zoho "First Contact" queue.
2. Copies each lead URL into a Google Sheet tracker.
3. Pings the responsible employee on WhatsApp with the link.
4. Mentally tracks who is approaching the 3-hour deadline.
5. Opens each lead periodically to check if the employee contacted the client.
6. If contacted, copies the contact time from the lead's chat into column K.
7. If 3 hours pass without contact, re-assigns to a different employee.

**This is ~90 minutes of pure clerical work per shift**, plus continuous mental load.

### Task 2 (daily) — Not Qualified redistribution
There's a backlog of ~700 leads in "Not Qualified" status. The QC picks **10 per day** (filtered by language — Arabic / English) and re-assigns them to different employees. Those leads then re-enter the First Contact queue.

---

## 🏗️ The Technical Landscape (what we discovered)

### Zoho setup
- The company uses **Zoho One** at `one.zoho.com` (unified portal).
- Inside it, CRM pages like `crm.zoho.com/crm/tab/Leads/...` render in iframes.

### The custom widget
- The **First Contact SLA page is NOT a standard Zoho page.** It's a custom React SPA built by a vendor called **AM TechSolutions** (named "Mavidenta Performance Reports").
- URL: `https://widgets-mavidenta.am-techsolutions.com/chat-related-list/...`
- The chat panel inside each lead is **also** a custom widget from the same vendor (`widgets-mavidenta.am-techsolutions.com/chat-related-list/app/index.html`).
- Both widgets are **cross-origin** from `one.zoho.com` and `crm.zoho.com`.
- Both use `ZohoEmbededAppSDK.min.js` to talk to Zoho via postMessage.

### The chat widget specifics
- Shows messages from multiple channels: **respond.io** (web chat) and **WAHA** (WhatsApp via `hayat-mavidenta-com` session).
- Message HTML structure:
  ```html
  <div class="msg-row outgoing|incoming" data-mid="...">
    <div class="bubble outgoing|incoming respondio|waha">
      <div class="bubble-meta">You | Dasha</div>
      <div>message text</div>
      <div class="bubble-timestamp">10:36 PM<span> · 22:36 client time</span></div>
    </div>
  </div>
  ```
- Day separator: `<div class="day-separator">22/12/2026</div>`
- `.msg-row.outgoing` = message from employee ("You")
- `.msg-row.incoming` = message from client
- **First outgoing message = first time employee contacted lead**

### SLA page specifics (HTML structure)
Clean semantic `data-col="..."` attributes:
- `data-col="leadName"` → `<a>` with lead URL
- `data-col="phone"`, `data-col="owner"`, `data-col="rep"`
- `data-col="leadCreatedAt"` → arrival time (format: "22 Dec, 21:53")
- `data-col="clockStartAt"` → SLA clock start
- `data-col="firstCallAt"`, `data-col="firstWhAt"`, `data-col="firstContactAt"`
- `data-col="status"` → "On Time" | "Late" | "No Action"

**Important**: `firstContactAt` is **often empty "—"** in the SLA list even when a contact happened via chat, because Zoho's SLA tracking only sees contacts via registered channels. That's why the user has to open each lead's chat tab manually.

---

## 📦 What We Built

Everything lives in the GitHub repo `zoho-qc-toolkit`. Three components:

### 1. Google Apps Script (`apps-script/Code.gs`)
Adds `🛡️ QC Tools` menu to the Google Sheet. Items:

- **🔄 Sync from Staging** — merges Staging tab rows into the main sheet by matching Zoho Link; updates `First Contact Time` if filled in Staging but empty in main; appends new leads
- **⏱️ تحديث SLA و تلوين المتأخرين** — calculates `SLA Deadline` and `Time Remaining` per row, colors rows green (compliant) / yellow (<30 min left) / red (non-compliant)
- **📱 رسائل واتساب للمتأخرين** — shows a modal with pre-filled WhatsApp send links for every overdue lead (assembles `wa.me/send?text=` URLs with lead name, employee, and Zoho URL)
- **🔄 فتح الليدز لعمل Re-assign** — modal with direct Zoho links for overdue leads to manually re-assign
- **🧹 أرشفة المكتملين** — moves compliant rows to an Archive sheet
- **➕ إنشاء تبويب Staging** — one-click creates the Staging tab with correct headers
- **setupAutoCheck()** (optional) — installs a 15-min trigger for automatic color refresh

### 2. Chrome Extension v2 (`extension/`)
Manifest V3 extension with popup UI. Four files:
- `manifest.json` — permissions: `activeTab`, `scripting`, `storage`; host permissions for `*.zoho.com` and `*.am-techsolutions.com`
- `popup.html` — minimal UI with 4 buttons + collected counter
- `popup.js` — detects page type (SLA list vs individual Lead page), runs appropriate scraper
- `README.md` — install/usage

**Two scraping modes:**
- **On SLA page**: Grabs all 50 leads via `scrapeSlaFrame()` running in all frames (via `chrome.scripting.executeScript({ allFrames: true })`), copies TSV to clipboard
- **On individual Lead page**: `scrapeChatIframe()` finds `.msg-row.outgoing .bubble-timestamp`, combines with latest `.day-separator` before it, builds "DD MMM YYYY HH:MM AM/PM" string, stores in `chrome.storage.local`
- **Export**: dumps collected times as TSV matching Staging column layout; user pastes into Staging; Sync merges by link

### 3. The Google Sheet structure
Columns A through R (user already had this layout):

| Col | Field | Filled by |
|-----|-------|-----------|
| A | QC user | Manual |
| B | Zoho Link | Extension |
| C | Client Name / Number | Extension |
| D | Manager | Manual |
| E | Assigned Employee | Extension |
| F | Date | Extension |
| G | Fresh Lead Arrival Time | Extension |
| H | 3-Hour SLA Start | Extension |
| I | SLA Deadline | **Apps Script** |
| J | Time Remaining | **Apps Script** |
| K | First Contact Time | Extension (chat scraper) |
| L | Contact Evidence | Extension |
| M | Compliance Status | **Apps Script** |
| N | Reassignment Required | **Apps Script** |
| O-R | Reassignment details, QC Reviewer | Manual |

---

## 🔁 The Daily Workflow

### Once per hour (grab new leads):
1. Open Zoho → Team Reports → First Contact SLA.
2. Click extension → **📥 Grab SLA Leads (50)**.
3. Open Sheet → Staging tab → clear old → paste in A2.
4. 🛡️ QC Tools → **🔄 Sync from Staging**. New leads appear in main sheet, colored.

### To check overdue/pending leads for actual contact (the gap we had to solve):
1. Open each lead with empty K (red/yellow row) in a new tab via its B column link.
2. Click extension → **⏱️ Extract Contact Time**. Alert confirms + counter increments.
3. Close tab, repeat for next lead.
4. After checking all, click extension → **📋 Export All to Clipboard**.
5. Paste in Staging below the fresh rows → Sync. Updated K values refresh colors.
6. Click **🗑️ Clear** to reset the counter.

### End of shift:
- 🛡️ QC Tools → **🧹 أرشفة المكتملين** moves green rows to Archive.

---

## 📜 What We Tried, What Failed, Why

### Attempt 1: Simple bookmarklets
- **What**: Two `javascript:` bookmarks for grabbing leads and selecting 10 Not Qualified.
- **Why we chose**: Zero install, nothing for admin to notice, works on Mac and Windows identically.
- **What failed**: The SLA page is a **cross-origin iframe** served from `widgets-mavidenta.am-techsolutions.com`. A bookmarklet runs in the **top frame's origin** (`one.zoho.com`) and cannot read the iframe's DOM due to the Same-Origin Policy. Diagnostic bookmarklet confirmed: `tr=0 leads=0` from bookmarklet, but `tr=51 leads=50` when the same code ran in the Console with the iframe context selected.
- **Also**: Chrome's bookmark URL field sometimes strips the leading `javascript:` prefix, causing the browser to treat the bookmark as a real URL.
- **Also**: Template literals with backticks (``` `[data-col="${n}"]` ```) caused parsing issues in some bookmark fields; we rewrote with string concatenation.

### Attempt 2: Opening the widget in its own tab
- **What**: Right-click → "Open frame in new tab" to escape the iframe sandbox.
- **Why we chose**: If the widget loads standalone, the bookmarklet would work.
- **What failed**: The widget is a React SPA that requires the parent Zoho context (via `ZohoEmbededAppSDK.min.js`) for authentication and data. Opened standalone, it renders a blank page.

### Attempt 3: Chrome Extension v1 (single click action)
- **What**: Minimal Manifest V3 extension with `host_permissions` for the widget domain + `activeTab` + `scripting`. Click icon → inject scraper into all frames.
- **Why we chose**: Extensions can bypass cross-origin restrictions when their `host_permissions` include the target origin.
- **Result**: ✅ **Worked** — pulled 50 leads from the iframe.
- **Residual bug**: `navigator.clipboard.writeText` failed with `"Document is not focused"` because the clipboard was being called from inside the iframe, not the focused top frame.
- **Fix**: Split into two scripting calls: scrape in all frames, then invoke clipboard write **only in the top frame** (`frameIds: [0]`), which holds focus. Also added `document.execCommand('copy')` fallback.
- **Status**: Fully working.

### Attempt 4: Hoping the SLA page would reflect all contacts
- **What**: Rely on `firstContactAt` from the SLA page as the source of truth for first-contact time.
- **Why we chose**: Simpler — one grab covers everything.
- **What failed**: Zoho's SLA tracking only sees contacts from **registered employee phones/emails inside Zoho**. The actual chats happen on **external platforms** (WhatsApp Business, Discord) that are proxied via **respond.io** and **WAHA**. These are NOT reflected in the SLA list's `firstContactAt` column; the user had to open each lead and read the chat tab manually.

### Attempt 5 (current): Chrome Extension v2 with per-lead chat scraper
- **What**: Extension popup with two modes — SLA list grab and per-lead chat time extraction. Uses `chrome.storage.local` to accumulate times across many lead visits; one "Export" button dumps TSV to clipboard.
- **Why it works**: Same `host_permissions` on the chat iframe origin; chat HTML has clean `.msg-row.outgoing .bubble-timestamp` structure.
- **Status**: Deployed, awaiting end-to-end user test.

---

## 🧷 Permanent Constraints to Respect

1. **Patient data must stay on the user's machine or inside the company's Google Workspace.** No ChatGPT, no Claude cloud, no third-party AI, no public scrapers, no Airtable/Notion by real client names.
2. **Decisions stay human.** The automation never clicks "Re-assign", never sends WhatsApp messages on the user's behalf, never auto-resolves leads. It prepares and formats; the QC clicks.
3. **No installed software besides the Chrome extension.** No Python, no Node, no Playwright, no system-level automation.
4. **Audit trail is sacred.** Every re-assignment must be performed by the QC inside Zoho, so Zoho's audit log reflects the human decision-maker's name — not an automation account.
5. **Zoho admin is not involved.** Everything works with standard QC-level permissions.
6. **Don't suggest things that would get the user or the colleague fired.** No daemons that make the company think the QC is cheating.

---

## 🔑 Repo Layout

```
zoho-qc-toolkit/
├── README.md                                  # English project overview
├── LICENSE                                    # MIT
├── .gitignore
├── SESSION-HANDOFF.md                         # this file
├── apps-script/
│   └── Code.gs                                # paste into Apps Script editor
├── extension/
│   ├── manifest.json                          # Manifest V3, v2.0.0
│   ├── popup.html                             # 340px popup, RTL
│   ├── popup.js                               # all logic
│   ├── README.md
│   └── icons/                                 # (empty — no icon yet)
├── bookmarklets/                              # kept for reference; superseded by extension
│   ├── installer.html
│   ├── grab-zoho-leads.js
│   └── pick-10-not-qualified.js
└── docs/
    ├── SETUP.md                               # installer guide (Arabic)
    └── USER-GUIDE.md                          # daily workflow (Arabic)
```

---

## 🚧 Known Open Items

- **The handoff to the Mac user has not happened yet.** All testing so far has been against a "Fake QC SLA Lead Tracker (Test Data)" Google Sheet on the user's Windows machine, plus the real company Zoho (read-only tests, no actual re-assignments).
- **Icons folder is empty.** The extension works without an icon (Chrome shows a gray square), but it looks unpolished. Low priority.
- **No release tag yet.** Plan is to cut `v1.0.0` after the Mac user confirms it works end-to-end in their actual shift.
- **The chat scraper handles the format we saw** (respond.io + WAHA sessions, single day separator). If a lead's chat spans multiple days or has a different session format, the day-separator matching logic in `scrapeChatIframe()` may need adjustment.
- **The `bookmarklets/` folder is dead code** now that the extension covers everything. Could be deleted, but left for reference.
- **Not Qualified daily task** has a bookmarklet (`pick-10-not-qualified.js`) but was never tested because the main focus became First Contact SLA. May or may not work; same cross-origin considerations apply.

---

## 📍 Where to Start in a Fresh Session

1. Read this file.
2. If the user mentions a new issue, first ask them to clarify **which workflow** (grab leads / extract chat time / sync / colors / Not Qualified).
3. Check the live repo for the latest state: https://github.com/Yusuf-omar/zoho-qc-toolkit
4. If modifying the extension, remember: chrome.scripting with `allFrames: true` to inject; top frame (`frameIds: [0]`) for clipboard; all actions start from popup.js.
5. If modifying the Apps Script, remember the column layout (A-R) and the Staging tab convention.
6. **Never commit without the user's go-ahead.** Pushing changes to the public repo is final.

---

## 🧠 Key Lessons from This Session

- **Zoho pages are often React SPAs served from third-party widget hosts.** Don't assume `document.querySelectorAll('tr')` from the top frame will see anything. Always inspect `tabs_context` or use `allFrames: true`.
- **Clipboard API requires a focused document.** When injecting into an iframe, the clipboard write must happen in the focused top frame separately.
- **Chrome strips the `javascript:` prefix from bookmark URLs sometimes.** Always verify via right-click → Edit on the bookmark after saving.
- **Template literals in bookmarklet URLs are fragile.** Use string concatenation instead.
- **The "Zoho CRM data" the user sees is often two layers**: what Zoho records (the SLA list's `firstContactAt`) vs. what third-party chat widgets record (respond.io, WAHA). The user's manual process reconciles these two sources.
- **The user is non-technical but thoughtful.** Explain the "why" in plain language; don't dump code. Also, the colleague receiving this tool is even less technical — minimize steps and never rely on them inspecting DevTools.
