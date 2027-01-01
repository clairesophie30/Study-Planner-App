# Study Planner

A web app that turns a subject, a goal, and the time you have into a study plan you can finish in one session. To complete a task, you write what you learned before the next one unlocks.

**Status:** Version 1 is in progress. The home screen and the input form are in place. Plan generation comes next.

![Home screen](docs/home.png)
![New plan form](docs/new-plan.png)

## Tech

| Part | Software | Status |
|---|---|---|
| Frontend | React, Vite | In use |
| Styling | Tailwind CSS | In use |
| Tests | Vitest, React Testing Library | In use |
| Backend | Firebase Cloud Functions | Planned for Version 1 |
| AI | OpenAI API | Planned for Version 1 |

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

## Keeping the API key safe

The OpenAI key will be stored on the server and used only by a Cloud Function. It will never be in the React code or this repository. `.gitignore` also excludes common key files.

## Roadmap

### Version 1: study plan generator

- [x] Project setup, home screen, and input form
- [ ] AI-generated plan, with a demo mode that needs no key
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
