# Testing checklist

`npm test` covers the 15 questions and 64 options, validation, duplicate protection, statistics and the Excel contents. Do the checks below on the live website.

## Guest quiz, on one Android phone (Chrome) and one iPhone (Safari)

- [ ] The printed QR code opens the welcome page.
- [ ] An empty name shows a message.
- [ ] Each question needs an answer before Next works.
- [ ] Previous, and the phone's Back button, keep earlier answers.
- [ ] Reloading halfway returns to the same question.
- [ ] All eight professions in question 12 can be reached and selected.
- [ ] Editing an answer on the review screen returns to the review screen.
- [ ] Submitting adds one row with 19 filled columns to the Google Sheet. Relationship may be blank.
- [ ] In airplane mode, submitting shows an error and keeps the answers. Turning it off and trying again adds one row.
- [ ] Two phones submitting together add two rows.
- [ ] With the surprise on, the announcement opens after submitting. Music plays only after tapping Play music.
- [ ] With the surprise off, there is no announcement.
- [ ] With Reduce Motion on in the phone settings, there is no confetti.

## Admin

- [ ] A wrong password is refused, and `/admin` shows only the sign-in form in a private window.
- [ ] Totals match the number of rows in the sheet.
- [ ] Search and the relationship filter work.
- [ ] The Excel file opens with three sheets, and its rows match the Google Sheet.
- [ ] The QR code on this page shows your live address.
- [ ] The poster prints on one A4 page and scans from two metres away.

## Before guests arrive

- [ ] Test rows are deleted.
- [ ] The surprise switch is set the way you want.
