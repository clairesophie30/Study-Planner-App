import { useEffect, useRef, useState } from 'react'
import CalendarDialog from '../components/CalendarDialog.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import TaskDetails from '../components/TaskDetails.jsx'
import TaskForm from '../components/TaskForm.jsx'
import Timeline from '../components/Timeline.jsx'
import { formatWhen } from '../lib/calendar.js'
import {
  MAX_TASKS,
  addTask,
  canMove,
  completeTask,
  deleteTask,
  doneCount,
  editTask,
  isComplete,
  moveTask,
  newTaskId,
  nextTask,
  scheduleSession,
  startOf,
  tasksOf,
  uncheckTask,
  writeSummary,
} from '../lib/plan.js'
import { minutesOver, timelineItems } from '../lib/schedule.js'
import { useIsWide } from '../lib/useIsWide.js'

const BLANK_TASK = { id: null, title: '', steps: '', doneWhen: '', size: 'medium', minutes: '' }
const linkButton = 'text-forest rounded-md py-2 font-medium underline underline-offset-4'

function TimeNote({ session }) {
  const over = minutesOver(session)
  if (over > 0) {
    return (
      <p role="status" className="border-alert bg-panel mt-5 rounded-md border px-4 py-3">
        This plan is {over} {over === 1 ? 'minute' : 'minutes'} over your {session.minutes}-minute
        session. Shorten or delete a task to make it fit.
      </p>
    )
  }
  if (over < 0) {
    return (
      <p role="status" className="text-muted mt-3">
        {-over} {over === -1 ? 'minute' : 'minutes'} of your session {over === -1 ? 'is' : 'are'}{' '}
        unplanned.
      </p>
    )
  }
  return null
}

function CompleteMessage({ tasks }) {
  const heading = useRef(null)
  useEffect(() => heading.current?.focus(), [])
  return (
    <section className="bg-sage mt-8 rounded-lg p-5 sm:p-6">
      <h2 ref={heading} tabIndex={-1} className="font-heading text-2xl outline-none">
        Plan complete
      </h2>
      <p className="mt-1">Here’s what you learned.</p>
      <dl className="mt-5 space-y-4">
        {tasks.map((task) => (
          <div key={task.id}>
            <dt className="font-medium break-words">{task.title}</dt>
            <dd className="mt-1 break-words whitespace-pre-wrap">{task.summary}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

// scheduled is the session's time when this plan belongs to the study schedule.
export default function PlanScreen({ plan, scheduled, timeZone, onChange, onNewPlan, onFindTime, onDelete }) {
  const [selectedId, setSelectedId] = useState(() => (nextTask(plan) ?? tasksOf(plan)[0]).id)
  const [draft, setDraft] = useState(null)
  const [dialog, setDialog] = useState(null)
  // Focus moves to the details only after the student does something, not on first load.
  const [moved, setMoved] = useState(false)
  const heading = useRef(null)
  const wide = useIsWide()

  const [session] = plan.sessions
  const tasks = session.tasks
  const items = timelineItems(session)
  const current = nextTask(plan)
  const complete = isComplete(plan)
  const start = startOf(plan)
  const selected = items.find((item) => item.id === selectedId) ?? items[0]

  useEffect(() => {
    if (!isComplete(plan)) heading.current?.focus()
    // Only when the screen opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function select(id) {
    setSelectedId(id)
    setDraft(null)
    setMoved(true)
  }

  function finish(id) {
    const updated = completeTask(plan, id)
    onChange(updated)
    select(nextTask(updated)?.id ?? id)
  }

  function startEdit(task) {
    setDraft({
      id: task.id,
      title: task.title,
      steps: task.steps.join('\n'),
      doneWhen: task.doneWhen,
      size: task.size,
      minutes: task.fixedMinutes === null ? '' : String(task.fixedMinutes),
    })
  }

  function saveDraft(value) {
    const id = draft.id ?? newTaskId(plan)
    onChange(draft.id ? editTask(plan, id, value) : addTask(plan, value))
    select(id)
  }

  function confirmDelete() {
    setDialog(null)
    const index = tasks.findIndex((task) => task.id === draft.id)
    onChange(deleteTask(plan, draft.id))
    select((tasks[index + 1] ?? tasks[index - 1]).id)
  }

  const form = draft && (
    <TaskForm
      key={draft.id ?? 'new'}
      draft={draft}
      onDraft={setDraft}
      onSave={saveDraft}
      onCancel={() => select(selected.id)}
      move={{
        canUp: canMove(plan, draft.id, -1),
        canDown: canMove(plan, draft.id, 1),
        go: (direction) => onChange(moveTask(plan, draft.id, direction)),
      }}
      onDelete={tasks.length > 1 ? () => setDialog('delete-task') : null}
    />
  )
  const adding = draft?.id === null
  const details = (draft && !adding && form) || (
    <TaskDetails
      key={selected.id}
      task={selected.task}
      start={selected.start}
      current={current}
      takeFocus={moved && !complete}
      onSummary={(text) => onChange(writeSummary(plan, selected.id, text))}
      onComplete={() => finish(selected.id)}
      onUncheck={() => {
        onChange(uncheckTask(plan, selected.id))
        setMoved(true)
      }}
      onEdit={() => startEdit(selected.task)}
    />
  )

  return (
    <>
      <h1
        ref={heading}
        tabIndex={-1}
        className="font-heading text-4xl break-words outline-none"
      >
        {plan.subject}
      </h1>
      <p className="mt-2 text-lg break-words">{plan.goal}</p>
      <p className="text-muted mt-1">
        {doneCount(plan)} of {tasks.length} done, {session.minutes} min
      </p>
      {scheduled && <p className="mt-1">{scheduled}</p>}
      {start && !complete && <p className="mt-1">Planned for {formatWhen(start, timeZone)}</p>}
      {!complete && <TimeNote session={session} />}
      {!complete && !scheduled && (
        <button
          type="button"
          onClick={onFindTime}
          className="border-forest text-forest hover:bg-sage mt-4 rounded-md border px-5 py-3 font-medium"
        >
          {start ? 'Find another time' : 'Find a time'}
        </button>
      )}

      {plan.source === 'sample' && (
        <p className="bg-sage text-forest mt-5 rounded-md px-4 py-3">
          This is a sample plan. Its tasks are general and weren’t written by AI for your goal.
        </p>
      )}
      {complete && <CompleteMessage tasks={tasks} />}

      <div className="mt-8 items-start gap-8 md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div>
          <Timeline
            items={items}
            nextId={current?.id}
            selectedId={adding ? null : selected.id}
            onSelect={select}
            details={wide ? null : details}
          />
          {tasks.length < MAX_TASKS ? (
            !adding && (
              <button
                type="button"
                onClick={() => setDraft(BLANK_TASK)}
                className={`${linkButton} mt-3 ml-12`}
              >
                Add task
              </button>
            )
          ) : (
            <p className="text-muted mt-4 ml-12 text-sm">A plan can have up to {MAX_TASKS} tasks.</p>
          )}
          {adding && !wide && <div className="mt-4">{form}</div>}
        </div>
        {wide && (adding ? form : details)}
      </div>

      <div className="border-stone mt-10 flex flex-wrap items-center gap-x-8 gap-y-2 border-t pt-5">
        {!complete && !scheduled && (
          <button
            type="button"
            onClick={() => setDialog('calendar')}
            className="border-forest text-forest hover:bg-sage rounded-md border px-5 py-3 font-medium"
          >
            Add to calendar
          </button>
        )}
        {!scheduled && (
          <button type="button" onClick={onNewPlan} className={linkButton}>
            New plan
          </button>
        )}
        <button
          type="button"
          onClick={() => setDialog('delete-plan')}
          className="text-alert rounded-md py-2 font-medium underline underline-offset-4"
        >
          {scheduled ? 'Start this session over' : 'Delete this plan'}
        </button>
      </div>

      {dialog === 'calendar' && (
        <CalendarDialog
          plan={plan}
          timeZone={timeZone}
          onSchedule={(time, eventId) => {
            onChange(scheduleSession(plan, time, eventId))
            setDialog(null)
          }}
          onCancel={() => setDialog(null)}
        />
      )}
      {dialog === 'delete-task' && (
        <ConfirmDialog
          title="Delete this task?"
          confirmLabel="Delete task"
          onConfirm={confirmDelete}
          onCancel={() => setDialog(null)}
        >
          The task and anything you wrote for it will be gone. The other tasks will share its time.
        </ConfirmDialog>
      )}
      {dialog === 'delete-plan' && (
        <ConfirmDialog
          title={scheduled ? 'Start this session over?' : 'Delete this plan?'}
          confirmLabel="Delete plan"
          onConfirm={onDelete}
          onCancel={() => setDialog(null)}
        >
          Your tasks and summaries will be removed from this browser. You can’t undo this.
        </ConfirmDialog>
      )}
    </>
  )
}
