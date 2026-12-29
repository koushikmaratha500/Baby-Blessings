# Setup and deployment

## 1. Create the Google Sheet

1. Sign in with the organizer's Google account and create a blank spreadsheet. Name it "Baby Blessings".
2. Open **Extensions > Apps Script**.
3. Delete the sample code, paste in all of [`apps-script/Code.gs`](../apps-script/Code.gs), and save.
4. Choose `setup` in the function list and click **Run**.
5. Google asks for permission. It may warn that the app isn't verified, because you wrote it yourself. Choose **Advanced**, then continue to your project.
6. Copy the value after `APPS_SCRIPT_SECRET =` in the execution log. Keep it private.

A sheet named "Responses" now has 19 column headings. Keep the columns in this order. Check **File > Settings** for the time zone used to display times.

## 2. Deploy the Apps Script

1. Click **Deploy > New deployment** and choose the **Web app** type.
2. Set **Execute as** to **Me**.
3. Set **Who has access** to **Anyone**. "Anyone with a Google account" will not work.
4. Click **Deploy** and copy the web app URL. It ends in `/exec`.

"Anyone" lets your website reach the script without a Google sign-in. The script refuses every request that lacks your secret, and the spreadsheet itself stays private.

After any later change to `Code.gs`, use **Deploy > Manage deployments > Edit > New version**. This keeps the same URL.

### Moving from 12 to 15 questions

Skip this if you set up the sheet with the current `Code.gs`.

1. Make a copy of the spreadsheet as a backup (**File > Make a copy**).
2. Replace the code in Apps Script with the current `Code.gs`, save, and publish a **New version** as above. You don't need to run `setup` again.
3. Redeploy the website straight after. Until both are updated, submissions show "try again" and nothing is saved.
4. Open `/admin`. This first request adds three blank columns after Question 10 and renumbers the headings. Earlier answers stay with their questions, and earlier guests show "Not answered" for the three new ones.

## 3. Put the website on Vercel

1. Push this folder to a GitHub repository.
2. In Vercel, choose **Add New > Project** and import the repository. The default settings are correct.
3. Add the environment variables below, then deploy.
4. Copy your production address, set it as `NEXT_PUBLIC_SITE_URL`, and redeploy.

| Variable | Value |
|---|---|
| `APPS_SCRIPT_URL` | The `/exec` URL from step 2 |
| `APPS_SCRIPT_SECRET` | The secret from step 1 |
| `ADMIN_PASSWORD` | A long password for `/admin` |
| `NEXT_PUBLIC_SITE_URL` | Your public address, such as `https://baby-blessings.vercel.app` |

Changes to variables take effect only after a redeploy. Changing `ADMIN_PASSWORD` signs everyone out.

Use the production address in the QR code. Vercel preview addresses can ask visitors to sign in.

## 4. Prepare the event

1. Open `/admin` and sign in.
2. On the **Event** tab, choose whether the surprise announcement is on.
3. Download the QR code or print the A4 poster. In the print window, turn off headers and footers and use 100% scale.
4. Complete the [testing checklist](TESTING.md).
5. Delete your test rows from the Google Sheet. Keep the heading row.

## If something goes wrong

| Message | Fix |
|---|---|
| Apps Script did not return JSON | Redeploy the script with access set to **Anyone**, and check that the URL ends in `/exec` |
| Apps Script: Unauthorized | `APPS_SCRIPT_SECRET` doesn't match. Run `setup` again to see it |
| Apps Script: Run setup() first | Run `setup` in the Apps Script editor |
| APPS_SCRIPT_URL or APPS_SCRIPT_SECRET is not set | Add the variable in Vercel, then redeploy |

## Privacy

The sheet holds names, an optional relationship and quiz answers. The app stores no phone numbers, emails or IP addresses. Guests never see each other's answers. Delete the spreadsheet when you no longer need it.
