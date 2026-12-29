import { useState } from 'react';
import FloatingHearts from './components/FloatingHearts.jsx';
import QuestionCard from './components/QuestionCard.jsx';
import RoseCanvas from './components/RoseCanvas.jsx';

export default function App() {
  const [accepted, setAccepted] = useState(false);

  return (
    <div className="app-shell">
      <QuestionCard onYes={() => setAccepted(true)} isLeaving={accepted} />

      {accepted && (
        <section className="success-screen" aria-live="polite">
          <RoseCanvas active={accepted} />
          <div className="success-content">
            <p className="success-eyebrow">A little something for you</p>
            <h1 className="success-title">YAAAAAY! 🥰</h1>
            <p className="success-subtitle">
              You&apos;ve just made me very happy. It&apos;s a date! 💕
            </p>
          </div>
          <p className="rose-caption">
            Little words, gathered into one big feeling. 🌹
          </p>
          <FloatingHearts active={accepted} />
        </section>
      )}
    </div>
  );
}
