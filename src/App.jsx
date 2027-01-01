import { useState } from 'react'
import ConfirmDialog from './components/ConfirmDialog.jsx'
import Header from './components/Header.jsx'
import { loadPlan, savePlan } from './lib/storage.js'
import HomeScreen from './screens/HomeScreen.jsx'
import NewPlanScreen from './screens/NewPlanScreen.jsx'
import PlanScreen from './screens/PlanScreen.jsx'

const EMPTY_FORM = { subject: '', minutes: '60', goal: '' }

export default function App() {
  const [screen, setScreen] = useState('home')
  const [form, setForm] = useState(EMPTY_FORM)
  const [plan, setPlan] = useState(loadPlan)
  const [saved, setSaved] = useState(true)
  const [askReplace, setAskReplace] = useState(false)

  function go(next) {
    setScreen(next)
    window.scrollTo(0, 0)
  }

  function changePlan(next) {
    setPlan(next)
    setSaved(savePlan(next))
  }

  function startNew() {
    setAskReplace(false)
    setForm(EMPTY_FORM)
    go('new-plan')
  }

  const createPlan = () => (plan ? setAskReplace(true) : go('new-plan'))

  return (
    <>
      <Header onHome={() => go('home')} />
      <main
        className={`mx-auto w-full px-5 pt-10 pb-16 sm:pt-14 ${
          screen === 'plan' ? 'max-w-5xl' : 'max-w-md'
        }`}
      >
        {!saved && (
          <p role="alert" className="border-alert bg-panel mb-6 rounded-md border px-4 py-3">
            This browser isn’t saving your plan. Keep this tab open so you don’t lose your work.
          </p>
        )}
        {screen === 'home' && (
          <HomeScreen plan={plan} onCreate={createPlan} onContinue={() => go('plan')} />
        )}
        {screen === 'new-plan' && (
          <NewPlanScreen
            form={form}
            onChange={setForm}
            onPlan={(next) => {
              changePlan(next)
              go('plan')
            }}
          />
        )}
        {screen === 'plan' && (
          <PlanScreen
            plan={plan}
            onChange={changePlan}
            onNewPlan={createPlan}
            onDelete={() => {
              changePlan(null)
              setForm(EMPTY_FORM)
              go('home')
            }}
          />
        )}
      </main>

      {askReplace && (
        <ConfirmDialog
          title="Replace your current plan?"
          confirmLabel="Start a new plan"
          onConfirm={startNew}
          onCancel={() => setAskReplace(false)}
        >
          Your {plan.subject} plan stays until the new one is ready. Then its tasks and summaries
          are deleted.
        </ConfirmDialog>
      )}
    </>
  )
}
