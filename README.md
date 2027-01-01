# Study Planner

A web app that turns a subject, a goal, and the time you have into a study plan you can finish in one session. To complete a task, you write what you learned before the next one unlocks.

**Try it:** https://study-planner-dfa3b.web.app

**Status:** Version 1 is complete, and the app can now find study time around your classes. A full schedule across several classes comes next.

![Home screen](docs/home.png)
![New plan form](docs/new-plan.png)
![Study plan](docs/plan.png)
![Open study times around classes](docs/find-time.png)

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
- The plan is saved in the browser’s local storage, so it stays on one device until accounts arrive in Version 3.

## Finding time around classes

- Choose an .ics file from Google, Outlook, or Apple Calendar, or the .zip that Google exports.
- The app looks for openings in the next 7 days, within your study hours and with a gap around each event. It handles repeating events, canceled days, and time zones.
- The file is read in the browser and never uploaded. Only busy times are saved, not event names or places, and you can remove them at any time.

## Keeping the API key safe

The OpenAI key is stored in Google Secret Manager, and only the Cloud Function reads it. It is never in the React code or this repository. `.gitignore` also excludes common key files.

Live AI is limited to 5 requests per visitor and 50 in total each day. Visitors are counted with a scrambled ID that changes daily, so IP addresses aren’t saved in the database.

## Roadmap

### Version 1: study plan generator

- [x] Project setup, home screen, and input form
- [x] Plan generator, with a demo mode that needs no key
- [x] Live AI turned on
- [x] Timeline, editing, checkboxes, and required summaries
- [x] Add to calendar

### Next: study around your classes

- [x] Read a class calendar file and suggest open times
- [ ] Build a full study schedule across several sessions and classes

### Later versions

- **Version 2:** timer, current task view, and "I need more time"
- **Version 3:** accounts, saved sessions, and streaks
- **After Version 3:** full calendar sync
- **Version 4:** AI tutor that asks guiding questions
- **Version 5:** plans based on uploaded PDFs
- **Version 6:** reminders and healthy study limits
- **Version 7:** website and app blocking
