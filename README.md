# Campus TechHub

A university portal for semester projects. Students send in their work, the portal compares it with earlier projects, teachers review and grade it, and admins keep an eye on it all.

**Live:** https://campus-techhub-wahib.vercel.app

Open the demo as a student, a teacher or an admin. You do not need an account, and a menu at the top switches between the three.

## Who does what

| Student | Teacher | Admin |
|---|---|---|
| Sends in a topic or a project | Reads the file with copied parts marked | Decides about projects above the similarity limit |
| Sees the similarity result right away | Approves, rejects or asks for changes, with a grade | Approves teachers, changes roles, blocks accounts |
| Follows the progress, the grade and the feedback | Sets deadlines and instructions | Adds courses and gives them to teachers |
| Shows skills from Beginner to Expert | Downloads the grades of a course | Reads and downloads reports |

Everyone can explore approved projects, search people by skill, and ask or answer in the help forum.

## The similarity check

1. The browser reads the text from the file: PDF, Word, PowerPoint, text, code or a ZIP.
2. Every run of five words becomes a number. The set of numbers is the project's fingerprint.
3. The score is the share of the fingerprint that also appears in earlier projects.

Only fingerprints are shared for the comparison, never the text. When a teacher or an admin opens a project the check runs again, so the number does not depend on the student's browser.

It finds the same sentences, not the same idea. A person always decides.

## Run it

You need Node 22 or newer.

```bash
npm install
npm run dev     # http://localhost:5173
npm test        # tests of the similarity check
```

To use your own Firebase project:

1. Turn on Email/Password login and create a Realtime Database.
2. Put your config in `src/data/firebase.js`.
3. Publish `database.rules.json` as the database rules.
4. Create your account in the app, then change `campus/users/<your id>/role` to `admin` in the Firebase console. After that you can manage everyone else in the app.

## How it is organised

```
database.rules.json     who may read and write what
src/
  data/
    campus.jsx          the data every page uses, and every action
    tree.js             keeps the data in Firebase, or in the browser for the demo
    seed.js             sample data for the demo
  lib/
    similarity.js       the check, with tests
    files.js            reads text from files, writes spreadsheets
  components/           layout, buttons, dialogs, project parts
  pages/                public, student, teacher, admin and shared pages
```

The pages only call actions such as `sendProject` or `review`. The database rules check each one again: a student cannot approve their own project, send something in after the deadline, or read another student's file.

## Background

The final year project of a group of three BSIT students at the Superior University, Lahore, session 2022 to 2026. This is not an official site of the university. The people and projects in the demo are invented.

Built with React, Vite, Firebase, PDF.js and Phosphor icons.
