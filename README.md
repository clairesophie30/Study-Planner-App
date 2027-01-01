# Study Planner

A web app that turns a subject, a goal, and the time you have into a study plan you can finish in one session. To complete a task, you write what you learned before the next one unlocks.

**Status:** Version 1 is in progress. You can create a sample plan in demo mode. The server code for AI plans is written and tested with fake replies, but it isn’t deployed yet.

![Home screen](docs/home.png)
![New plan form](docs/new-plan.png)
![Study plan](docs/plan.png)

## Tech

| Part | Software | Status |
|---|---|---|
| Frontend | React, Vite | In use |
| Styling | Tailwind CSS | In use |
| Tests | Vitest, React Testing Library | In use |
| Backend | Firebase Cloud Functions, Firestore | Written, not deployed yet |
| AI | OpenAI API | Written, not deployed yet |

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

Demo mode is the default. Setting `VITE_AI_MODE=live` at build time turns on live AI, which also needs the Cloud Function to be deployed.

## Keeping the API key safe

The OpenAI key is stored in Google Secret Manager, and only the Cloud Function reads it. It is never in the React code or this repository. `.gitignore` also excludes common key files.

Live AI is limited to 5 requests per visitor and 50 in total each day. Visitors are counted with a scrambled ID that changes daily, so IP addresses aren’t saved in the database.

## Roadmap

### Version 1: study plan generator

- [x] Project setup, home screen, and input form
- [x] Plan generator, with a demo mode that needs no key
- [ ] Live AI turned on
- [ ] Timeline, editing, checkboxes, and required summaries
- [ ] Add to calendar

### Later versions

- **Version 2:** timer, current task view, and "I need more time"
- **Version 3:** accounts, saved sessions, and streaks
- **After Version 3:** full calendar sync
- **Version 4:** AI tutor that asks guiding questions
- **Version 5:** plans based on uploaded PDFs
- **Version 6:** reminders and healthy study limits
- **Version 7:** website and app blocking
