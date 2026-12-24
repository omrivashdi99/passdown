# User guide

PassDown helps a club leader hand over to the next one. Open <https://passdown-xi.vercel.app>.

## Sign in

Click **Sign in with Google** and choose your account. While the app is in Google's testing mode, only accounts on the project's test user list can sign in.

## Create a club

On **My clubs**, type the club's name and, if you like, its school. Click **Create club**. You are now its owner, and the club opens on its **Files** tab.

## 1. Files

Drag files onto the box, or click it to choose them. You can use PDF, Word (.docx), Excel, CSV and text files, up to 20 MB each.

| Status | Meaning |
|---|---|
| Processing | The app is reading the file. After 3 minutes, a **Retry** button appears |
| Ready | The file is used in the guide and in Ask |
| Failed | The file could not be read. The reason is shown, with **Retry** |

- Do not upload passwords or sensitive personal data.
- Scanned PDFs and photos cannot be read yet.
- A free club can hold 3 files. Only an owner can delete a file.

## 2. Fill the gaps

Click **Find what's missing**. The AI asks short questions about what your files don't say. Type an answer and click **Save answer**, or click **Skip**.

**Edit** opens a saved answer so you can change it. The old answer stays until you save a new one.

## 3. Handover guide

Click **Generate handover guide** and wait about 30 seconds. The guide has seven sections and names its sources. **Download PDF** opens the browser's print window: choose **Save as PDF**.

A free club gets one guide, so add your files and answers first.

## 4. Ask

Type a question, such as "How much did we spend on the October event?" The answer lists its sources. AI can make mistakes, so check the source for anything important. If the answer isn't in your files, the app says it couldn't find it.

A free club has 10 questions a month, shared by all its members.

## Members: hand the club over

1. Enter the next president's email address.
2. Choose **Owner** if they will run the club. Choose **Member** if they only need to read, add files and ask.
3. Click **Create invite**, then **Copy invite link**, and send them the link.
4. They open it and sign in with Google using that same email address.

To make an existing member an owner, send them a new invite with the role **Owner**.

## Billing

Only an owner can upgrade. Click **Upgrade for $29/year** and pay on Stripe's page. Payments are in test mode, so use this test card:

| Field | Value |
|---|---|
| Card number | 4242 4242 4242 4242 |
| Date | Any future date |
| CVC | Any 3 digits |

**Manage subscription** opens Stripe's page, where you can cancel.

## If something goes wrong

| Problem | What to try |
|---|---|
| "This invite was sent to a different email address" | Sign out, then sign in with the invited address |
| A file stays on Processing | Wait 3 minutes, then click **Retry** |
| "No text found" | The PDF is a scan. Use a version with real text |
| The plan did not change after payment | Wait a few seconds and reload the page |

(ask the team: add a screenshot to each section)
