# Zoho QC Grabber - Chrome Extension

Why this exists: the Zoho First Contact SLA page is a custom embedded widget on a different origin, so a plain bookmarklet can't reach it due to browser cross-origin rules. A tiny extension with the right `host_permissions` can.

## Installation (one-time, ~30 seconds)

1. Open Chrome and go to `chrome://extensions/`
2. Toggle **Developer mode** on (top-right corner)
3. Click **Load unpacked**
4. Select this `extension` folder
5. Done — a toolbar icon appears (a puzzle piece or a gray square). Pin it for easy access.

## Usage

1. Navigate to the Zoho First Contact SLA page.
2. Click the extension icon in the toolbar.
3. An alert says "تم نسخ X ليد".
4. Open the tracker sheet, click A2, paste with `Cmd+V`.

## Why not a bookmarklet?

Bookmarklets run in the top frame's origin. This page's data lives inside a cross-origin iframe (`widgets-mavidenta.am-techsolutions.com`), so the bookmarklet can't read it. An extension with matching `host_permissions` can inject into any frame.

## Permissions explained

- `activeTab`: only runs when you click the icon, never in the background.
- `scripting`: needed to inject the scraper into the current tab.
- `host_permissions` for `*.zoho.com` and `*.am-techsolutions.com`: lets the scraper reach the embedded widget.

The extension does not transmit any data externally. All it does is read rows from the page and write to your local clipboard.
