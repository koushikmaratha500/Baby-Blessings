# Baby Blessings

Made by Koushik and Pavani, with Sahasra, to welcome Baby No. 2.

A phone-first quiz for our family celebration. Guests scan a QR code, answer 15 questions and send their blessings. Answers go to a Google Sheet that the organizer owns. There is no database.

- `/` is the guest quiz.
- `/admin` is the organizer dashboard: statistics, guest list, Excel export, QR code and the surprise switch.

## Get it live

1. Follow [docs/SETUP.md](docs/SETUP.md) to connect Google Sheets and deploy.
2. Work through [docs/TESTING.md](docs/TESTING.md) before the party.

## Run it on your computer

Needs Node.js 22 or later. The mock stands in for Google and forgets everything when it stops.

```
npm install
npm run mock     # terminal 1
npm run dev      # terminal 2, then open http://localhost:3000
```

Create `.env.local` for this:

```
APPS_SCRIPT_URL=http://127.0.0.1:4010
APPS_SCRIPT_SECRET=local-secret
ADMIN_PASSWORD=choose-a-local-password
```

`npm test` checks validation, storage, statistics and the Excel file. It runs the real `apps-script/Code.gs` against an in-memory spreadsheet.

## How it fits together

```
Guest phone -> /api/submit -> Apps Script -> Google Sheet
Organizer   -> /api/admin  -> Apps Script -> Google Sheet
```

The Apps Script URL and secret stay on the server and never reach a browser.

| Path | Purpose |
|---|---|
| `lib/questions.ts` | The 15 questions and their options |
| `lib/family.ts` | The family names shown across the app |
| `components/Quiz.tsx` | The whole guest flow |
| `components/BearScene.tsx` | The bear, with one balloon per answer |
| `components/Dashboard.tsx` | Admin dashboard |
| `lib/workbook.ts` | Excel file with three sheets |
| `apps-script/Code.gs` | Code to paste into Google Apps Script |

Adding, removing or reordering questions also changes the sheet's columns. Update `QUESTION_COUNT` and `upgradeSheet_` in `Code.gs`, so existing answers stay under the right question.
