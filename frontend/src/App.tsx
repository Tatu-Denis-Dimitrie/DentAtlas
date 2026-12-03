/**
 * Page composition (docs/SPEC.md §5.5). Section order and anchor ids are part of the contract:
 *   #acasa (Hero) · #explorare (3D explorer) · #anatomie · #tipuri · #numerotare · #curiozitati · #quiz
 */
import Navbar from './components/layout/Navbar'
import Footer from './components/layout/Footer'
import Hero from './components/hero/Hero'
import ExplorerSection from './components/explorer/ExplorerSection'
import ToothDrawer from './components/drawer/ToothDrawer'
import AnatomySection from './components/sections/AnatomySection'
import ToothTypesSection from './components/sections/ToothTypesSection'
import NumberingSection from './components/sections/NumberingSection'
import FactsSection from './components/sections/FactsSection'
import QuizSection from './components/sections/QuizSection'

export default function App() {
  return (
    <>
      <a className="skip-link" href="#explorare">
        Sari la explorator
      </a>
      <Navbar />
      <main id="main">
        <Hero />
        <ExplorerSection />
        <AnatomySection />
        <ToothTypesSection />
        <NumberingSection />
        <FactsSection />
        <QuizSection />
      </main>
      <Footer />
      <ToothDrawer />
    </>
  )
}
