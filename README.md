# Campus TechHub

A university portal for semester projects. Students send in their work, the portal compares it with earlier projects, teachers review and grade it, and admins keep an eye on it all.

**Live:** https://campus-techhub-wahib.vercel.app

The login page has a demo account for a student, a teacher and an admin. It is saved in your own browser and never touches the real portal.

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

## Set it up for a university

You need Node 22 or newer, and a free Firebase project.

1. In Firebase, turn on login with email and password, and create a Realtime Database.
2. Put your config in `src/data/firebase.js`.
3. Publish `database.rules.json` as the database rules.
4. Create your account on the site. While there is no admin, your account page says what to change in the database to become the first one. After that you manage everyone in the app.
5. Under Settings, write the name of the university and the email ending. With an ending, people can only join with that email, and they have to click a link in it first.
6. Approve the teachers and add the courses. Students can start.
7. In `src/config.js`, change `DEMO` to `false`. The demo account is gone.

```bash
npm install
npm run dev     # http://localhost:5173
npm test        # tests of the similarity check
```

## How it is organised

```
database.rules.json     who may read and write what
src/
  config.js             the demo switch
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

It began as the final year project of a group of three BSIT students at the Superior University, Lahore, session 2022 to 2026. It is not an official site of that university. The people and projects in the demo account are invented.

Built with React, Vite, Firebase, PDF.js and Phosphor icons.
