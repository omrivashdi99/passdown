# Product requirements document (PRD)

**Product:** PassDown  
**Team:** Marco Fnounou, Omri Vashdi, Ivan Zinglier  
**Live app:** <https://passdown-xi.vercel.app>

## The problem

Student clubs change leaders often, usually every year. What the old leaders know is spread over spreadsheets, meeting notes, calendars and their own memory. When they leave, the new president often has to work out again who the advisor is, what an event cost, which vendor to call and which deadline comes next.

The idea came from team brainstorming, not from a study of clubs. We believe that:

- leaders have useful files, but no time to write a handover document;
- the most important missing facts can be collected with a few short questions;
- a new leader trusts an answer more when it names its source.

These are assumptions. Before a real launch we would test them with club leaders.

## Users

| User | What they need |
|---|---|
| The outgoing leader | To hand over quickly, without writing a long document |
| The new president | To find facts about the club, and know where they come from |
| Other members | To add files and look things up |
| The student life office (possible payer) | Clubs that keep running well when leaders change |

## What the app does

### Accounts and clubs
- **R1.** A person signs in with a Google account. PassDown has no password form.
- **R2.** A signed-in person can create a club and becomes its owner.
- **R3.** Only a club's members can see its files, answers and guide.

### Files
- **R4.** A member can upload PDF, Word (.docx), Excel, CSV and text files, up to 20 MB each.
- **R5.** The app reads each file, prepares it for search, and shows its status: Processing, Ready or Failed.

### Fill the gaps
- **R6.** The AI compares the club's material with a handover checklist and asks short questions about what is missing.
- **R7.** A member can answer, skip or edit each question. Answers are used in the guide and in Ask.

### Handover guide
- **R8.** The AI writes a guide with seven sections: overview, contacts, budget, calendar, what worked and what didn't, accounts and tools, and open items.
- **R9.** The AI is told to use only the club's material, to name sources, and to write "Not documented" instead of guessing.
- **R10.** A member can save the guide as a PDF through the browser's print window.

### Ask
- **R11.** A member can ask a question and get an answer based only on the club's files and answers, with its sources.
- **R12.** If the material has no answer, the app says it couldn't find one.

### Members
- **R13.** An owner can invite a person by email, as Member or Owner, and copy an invite link. The link works only for that email address.
- **R14.** An owner can cancel an invite or remove a member.

### Plans and payment
- **R15.** A free club has 3 files, 10 questions a month and one guide.
- **R16.** An owner can upgrade a club to PassDown Club through Stripe, and manage or cancel the subscription.

## Out of scope for this version

- Storing passwords. The app asks people not to upload them.
- Scanned documents and photos, which contain no readable text.
- Editing the guide inside the app.
- Sending invite emails. The owner copies the link and sends it.
- Deleting a club or an account inside the app.
- Real payments. Stripe runs in test mode.

## Known limits

- The guide uses about 40,000 characters of material, starting with the oldest files. A club with more may get an incomplete guide.
- Find gaps has no monthly limit. An OpenAI spending limit is needed to control cost.
- AI answers can be wrong. People should check the source.
- Invites do not expire.

## How the business makes money

| Plan | Price | Includes |
|---|---|---|
| Free | $0 | 3 files, 10 questions a month, one guide |
| PassDown Club | $29 per club per year | Unlimited files and questions under fair use, and a new guide at any time |

**Who pays:** the club, from its dues or student government funding, or the school's student life office on the club's behalf. The subscription belongs to the club, not to a person, so it stays when leaders change.

**Why free first:** a club can try one small handover before paying.

**Main costs:** OpenAI usage, which grows with files and questions; hosting, database and storage; and Stripe's fee on each payment.

## Plans for future versions

1. **Read scans and photos.** Text recognition would let clubs use receipts, scanned forms and photos of notes.
2. **Connect Google Drive.** Leaders could choose files from the club's Drive instead of uploading them one by one.
3. **Deadline reminders.** The app would find dates in the files, such as a budget request due on August 30, and email the leaders in time.
4. **A plan for the whole school.** The student life office would pay once for many clubs and see which handovers are finished, without opening private files.

(ask the team: which one would you build first, and why?)
