import { useState } from 'react'
import Header from './components/Header.jsx'
import HomeScreen from './screens/HomeScreen.jsx'
import NewPlanScreen from './screens/NewPlanScreen.jsx'

export default function App() {
  const [screen, setScreen] = useState('home')

  return (
    <>
      <Header onHome={() => setScreen('home')} />
      <main className="mx-auto w-full max-w-md px-5 pt-10 pb-16 sm:pt-16">
        {screen === 'home' ? (
          <HomeScreen onCreate={() => setScreen('new-plan')} />
        ) : (
          <NewPlanScreen />
        )}
      </main>
    </>
  )
}
