# Study Planner

A web app that turns a subject, a goal, and the time you have into a study plan you can finish in one session. To complete a task, you write what you learned before the next one unlocks.

**Try it:** https://study-planner-dfa3b.web.app

**Status:** Version 1 is complete, and the app can now build a weekly study schedule around your classes and open each session to study. It also reads syllabi for exams, due dates, and topics.

![Home screen](docs/home.png)
![New plan form](docs/new-plan.png)
![Study plan](docs/plan.png)
![Open study times around classes](docs/find-time.png)
![Weekly study schedule](docs/schedule.png)
![Checking dates from a syllabus](docs/syllabus.png)

## Tech

| Part | Software | Status |
|---|---|---|
| Frontend | React, Vite | In use |
| Styling | Tailwind CSS | In use |
| Tests | Vitest, React Testing Library | In use |
| Backend | Firebase Cloud Functions, Firestore, Hosting | In use |
| AI | OpenAI API | In use |

## Run it locally

You need Node.js 22.22.2 or later in the 22 series.

```bash
npm ci
npm run dev
```

Other commands:

| Command | What it does |
|---|---|
| `npm test` | Runs the tests |
| `npm run lint` | Checks the code for common mistakes |
| `npm run build` | Builds the site into `dist/` |

## How a plan is made

1. The form checks the subject, time, and goal.
2. In demo mode, the app uses built-in sample tasks. With live AI, it sends the answers to a Cloud Function, which asks OpenAI for tasks and checks the reply.
3. The app splits the time by task size in a 1:2:3 ratio and adds a 5-minute break to sessions over 60 minutes. The app does this math, not the AI, so the total always matches.

Demo mode is the default. The live site is built with `VITE_AI_MODE=live`, which also needs the Cloud Function to be deployed.

## How studying works

- Tasks unlock in order. Finishing one takes a summary of at least 20 characters.
- You can edit, add, move, or delete unfinished tasks. Exact minutes stay fixed, and the other tasks share the time that’s left.
- Unchecking a task reopens it and the tasks after it, but keeps every summary.
- You can add the session to Google, Apple, or Outlook Calendar. Later edits to the plan don’t change the event.
- You can have as many plans as you want. Home lists them, with finished ones at the bottom.
- Plans are saved in the browser’s local storage, so they stay on one device until accounts arrive in Version 3.

## Finding time around classes

- Choose an .ics file from Google, Outlook, or Apple Calendar, or the .zip that Google exports.
- The app looks for openings in the next 7 days, within your study hours and with a gap around each event. It handles repeating events, canceled days, and time zones.
- A file is read in the browser and never uploaded. Only times are saved, not event names or places, and you can remove them at any time.

## Live Google Calendar

Instead of a file, you can paste your calendar’s secret iCal address from Google Calendar. The app then checks for changes when you open it, when you come back to the tab, and every 15 minutes. Study sessions that clash with a new event move to the closest opening, and the app lists what moved.

Browsers can’t read these links directly, so a Cloud Function fetches them. It accepts only Google Calendar links, and it never saves or logs the link or the calendar. The link is saved only in your browser. Treat it like a password.

## Building a weekly schedule

1. Add each class with its credits, difficulty, your confidence, and the next exam. The app suggests 2 hours a week per credit, including homework, then adds or removes 25% for each of those. You can set your own hours.
2. Choose your time zone, daily limits, a day off, and how many runs you want. By default, busier days get less study time.
3. The app places runs first, then study sessions. It waits at least an hour after events of 2 hours or longer, and plans at most 2 sessions per class in a day.
4. If the hours don’t fit, every class is cut by about the same share. The day off stays free.
5. The calendar shows the whole week on a computer and one day at a time on a phone. Events that match a class name are labeled, and everything else just says “Busy.”

## Reading a syllabus

- Open a class and add its syllabus as a PDF or pasted text. AI lists the exams, assignments, and weekly topics, and nothing is saved until the student checks it.
- The PDF is read in the browser. Its text goes to OpenAI through a Cloud Function, with email addresses and phone numbers removed, and isn’t saved or logged.
- When something is due in the next 7 days, the schedule tries to place a session for that class before the due date. It doesn’t add hours or go over daily limits.
- Each session suggests goals from the syllabus. This doesn’t use AI.
- Scanned PDFs have no text to read, so those need to be pasted.

## Studying from the schedule

- Click a session to open it, then type what you want to get done.
- Choose an AI plan with timed tasks, or study your own way and write what you learned at the end. Either one marks the session done.
- Each session keeps its own plan. If a calendar change moves the session, the plan moves too.
- Updating the schedule keeps every session you’ve started from today on. Earlier work is saved for the future “Past sessions” screen.

## Keeping the API key safe

The OpenAI key is stored in Google Secret Manager, and only the Cloud Function reads it. It is never in the React code or this repository. `.gitignore` also excludes common key files.

Live AI is limited to 10 requests per visitor and 50 in total each day. Visitors are counted with a scrambled ID that changes daily, so IP addresses aren’t saved in the database.

## Roadmap

### Version 1: study plan generator

- [x] Project setup, home screen, and input form
- [x] Plan generator, with a demo mode that needs no key
- [x] Live AI turned on
- [x] Timeline, editing, checkboxes, and required summaries
- [x] Add to calendar

### Next: study around your classes

- [x] Read a class calendar file and suggest open times
- [x] Build a weekly study schedule across several classes
- [x] Open a session and study from it
- [x] Read syllabi for exams, due dates, and session ideas
- [ ] Move or skip missed sessions

### Later

- Accounts, so plans sync between devices
- Past sessions and weekly progress
- Textbooks and pasted chapters
- AI tutor that asks guiding questions
- Reminders and healthy study limits
- Study sessions in Google Calendar
- Website blocking, as a separate browser extension
