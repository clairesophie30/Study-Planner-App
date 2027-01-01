import { useState } from 'react'
import Header from './components/Header.jsx'
import HomeScreen from './screens/HomeScreen.jsx'
import NewPlanScreen from './screens/NewPlanScreen.jsx'
import PlanScreen from './screens/PlanScreen.jsx'

const EMPTY_FORM = { subject: '', minutes: '60', goal: '' }

export default function App() {
  const [screen, setScreen] = useState('home')
  const [form, setForm] = useState(EMPTY_FORM)
  const [plan, setPlan] = useState(null)

  function showPlan(newPlan) {
    setPlan(newPlan)
    setScreen('plan')
    window.scrollTo(0, 0)
  }

  return (
    <>
      <Header onHome={() => setScreen('home')} />
      <main
        className={`mx-auto w-full px-5 pt-10 pb-16 sm:pt-16 ${
          screen === 'plan' ? 'max-w-2xl' : 'max-w-md'
        }`}
      >
        {screen === 'home' && <HomeScreen onCreate={() => setScreen('new-plan')} />}
        {screen === 'new-plan' && (
          <NewPlanScreen form={form} onChange={setForm} onPlan={showPlan} />
        )}
        {screen === 'plan' && (
          <PlanScreen
            plan={plan}
            onEditDetails={() => setScreen('new-plan')}
            onNewPlan={() => {
              setForm(EMPTY_FORM)
              setScreen('new-plan')
            }}
          />
        )}
      </main>
    </>
  )
}
