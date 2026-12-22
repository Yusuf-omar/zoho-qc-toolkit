# Zoho QC Grabber - Chrome Extension v2

Extension for QC agents to grab leads and first-contact times from Zoho CRM.

## What's new in v2

- Popup UI instead of simple click action
- **Two scraping modes**:
  1. On First Contact SLA page → grab all 50 leads at once
  2. On individual Lead page → extract first contact time from chat
- Local storage to accumulate times across multiple leads
- Export all collected times as TSV for pasting into Staging

## Installation (one-time, ~30 seconds)

1. Open Chrome: `chrome://extensions/`
2. Toggle **Developer mode** on (top-right)
3. Click **Load unpacked**
4. Select this `extension` folder
5. Pin the icon to the toolbar

## Usage

### Grabbing leads from the SLA list
1. Open Zoho → Team Reports → First Contact SLA
2. Click the extension icon
3. Click **📥 Grab SLA Leads (50)**
4. Paste into the Staging tab (Cmd+V on A2)

### Collecting first contact times (one per lead)
1. Open an individual Lead page in Zoho
2. Click the extension icon
3. Click **⏱️ Extract Contact Time**
4. Repeat for each lead you need to check
5. When done, click **📋 Export All to Clipboard**
6. Paste into Staging below the SLA rows
7. Click **🔄 Sync from Staging** in the Google Sheet

### Clearing collected times
- Click **🗑️ Clear** when you want to reset

## Why an extension (not a bookmarklet)?

Zoho's SLA list is served inside a cross-origin iframe (`widgets-mavidenta.am-techsolutions.com`), so bookmarklets can't reach it. A Manifest V3 extension with matching `host_permissions` can.

## Permissions

- `activeTab` - only runs when you click the icon
- `scripting` - inject scrapers into the current page
- `storage` - locally remember collected times across lead visits
- Host permissions for `*.zoho.com` and `*.am-techsolutions.com` - access the embedded widgets

No data leaves your machine. Everything stays in your browser.
