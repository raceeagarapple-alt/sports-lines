# Lines

> A private ledger for PrizePicks and Betr plays, with a $50 monthly budget.

## About This Site

**Primary Goal:** Keep one record of your plays, spending, and profit.
**Target Audience:** You, logging or checking plays from your phone.
**Problem We Solve:** PrizePicks and Betr live in separate apps, so the month's stakes and results are hard to see together.

## Brand Identity

- **Personality:** Casual, serious, accessible, understated
- **Colors:** Near-black background, off-white text, lime for the main button and budget bar, green for profit, red for losses
- **Fonts:** Barlow Condensed for titles and numbers, Source Sans 3 for everything you read

## What's On Your Site

### Pages

- **Main page** (`/`) - The whole tracker. The month's budget sits on top. Under it you can filter by app and sport, see PrizePicks vs Betr and NFL / NBA / MLB / Other, log a play, and scroll every slip.

### Shared Elements

- **Top of the page** - The name Lines, a short line of what it is, and Settings.
- **Log a play bar** - Fixed to the bottom on a phone. On a wider screen the form stays on the left.

## Recent Changes

- December 20, 2026: The preview can be opened from a phone on the same Wi-Fi, so you can log plays there. Plays still save on the phone you used.
- December 17, 2026: Built the tracker. You can log plays, mark them won, lost, or push in one tap, watch the month's budget, download a story graphic, and export or import your history.

## Quick Guide

- To change the monthly budget: tap **Settings** and edit the budget. It starts at $50.
- To log a play: tap **Log a play**, fill in the slip, and save. The next slip remembers the app, sport, and entry type.
- To settle a play: tap **Won**, **Lost**, or **Push** on that play. Tap **Mark pending** if you need to undo it.
- To make a story graphic: tap **Story** on a play, then **Download PNG**.
- To back up: **Settings**, then **Export JSON** or **Export CSV**. **Import a file** puts a backup back on this device and replaces what's here.
- Plays stay in this browser until you export them. They are not sent to a server.
- To use it on your phone while this computer is on: keep the phone on the same Wi-Fi and open `http://192.168.1.239:3905`. Plays you log on the phone stay on that phone. Plays logged in the computer preview stay on the computer. If that address stops opening, the computer's Wi-Fi number may have changed.

## How the Numbers Work

- **Spent** is the stakes you placed that month. A push pays the stake back, so it is not counted.
- **Left** is the monthly budget minus spent.
- **Net** is profit from settled plays only. A win's profit is the payout minus the stake. A loss is the stake. A push is $0. Pending plays stay out of the net.
- **Win rate** is wins divided by wins and losses.
- **ROI** is net divided by the stakes on wins and losses.

## How to Customize

- To change the monthly budget: use Settings on the main page. You don't need to edit any files.
- To change colors: tell me what you want. Lime is the button and budget bar. Green means profit. Red means a loss.
