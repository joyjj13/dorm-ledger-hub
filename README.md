# Dorm Ledger Hub

Build a production-ready web application called DormLedge.

DormLedge is a shared online platform for student allowance tracking and landlord dormitory management. Use Base44's built-in authentication, database, permissions, and hosting. Do not use localhost, SQLite, browser-only storage, or separate local accounts.

The app must have one public URL so students and landlords can access the same shared database from different devices.

USER ROLES

1. Student
2. Landlord

AUTHENTICATION

- Create account and log in
- Log out
- Stay logged in after refreshing the page
- Password reset
- Student and landlord role selection
- Students must select an existing landlord/dorm during registration
- Students must enter a room number
- Landlords must enter a dorm name
- Prevent duplicate email addresses
- Use secure Base44 authentication

STUDENT FEATURES

- Student dashboard
- Monthly allowance
- Total expenses
- Remaining balance
- Daily spending rate
- Forecast spending
- Expense category chart
- Budget target versus actual chart
- Daily spending trend chart
- Add, edit, and delete expenses
- Search expenses
- Export expense records
- View landlord contact information
- View dorm announcements
- Submit feedback and ratings
- Option to submit feedback anonymously
- View the feedback wall

Student expense fields:

- Expense name
- Amount
- Category
- Date

Expense categories:

- Food
- Rent
- Electricity
- Water
- School
- Transportation
- Other

LANDLORD FEATURES

- Landlord dashboard
- Total collected rent and utilities
- Unpaid bills
- Collection rate
- Peak and lowest bill month
- Monthly rent and utility charts
- Add student rent and utility bills
- Set due dates
- Mark bills as paid or unpaid
- View registered students
- Mark students as moved out
- Delete student accounts after they move out
- Post dorm announcements
- Manage landlord contact information
- View student feedback and ratings

LANDLORD CONTACT FIELDS

- Landlord name
- Dorm name and location
- Phone number
- GCash number
- Facebook profile link
- Office location
- Consultation hours

DATABASE RELATIONSHIPS

- One landlord can have many students.
- Each student belongs to one landlord.
- Each student has their own allowance, budget targets, and expenses.
- Each expense belongs to one student.
- Each landlord bill belongs to one landlord and one student.
- Each announcement belongs to one landlord.
- Each feedback entry belongs to one student and one landlord.

PERMISSIONS

- Students can only create, view, edit, and delete their own expenses.
- Students can only view their own allowance and budget.
- Landlords can only view students registered under their dorm.
- Landlords can manage only their own bills and announcements.
- Students can view announcements and contact information from their selected landlord.
- Landlords can view feedback submitted by students under their dorm.
- Never expose passwords or private account data.

DESIGN

Use the attached DormLedge files and screenshots as design and feature references. Preserve the general dashboard layout, student/landlord navigation, charts, expense ledger, announcements, contact card, feedback wall, and modal forms.

Create a responsive interface that works on desktop, tablet, and mobile.

After building the app, provide a deployed public URL and test the complete sign-up, login, student, landlord, expense, bill, announcement, and feedback workflows.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://dorm-ledger-hub.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/91c02126-bf9e-41eb-ace7-2c744382c099).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
