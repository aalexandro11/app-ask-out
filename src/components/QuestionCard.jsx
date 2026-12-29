import { useRef, useState } from 'react';

export default function QuestionCard({ onYes, isLeaving = false }) {
  const areaRef = useRef(null);
  const noButtonRef = useRef(null);
  const [noPosition, setNoPosition] = useState(null);
  const [hint, setHint] = useState('Choose wisely… 😉');

  function moveNoButton() {
    const area = areaRef.current;
    const button = noButtonRef.current;
    if (!area || !button) return;

    const padding = 4;
    const maxX = Math.max(padding, area.clientWidth - button.offsetWidth - padding);
    const maxY = Math.max(padding, area.clientHeight - button.offsetHeight - padding);
    const currentX = noPosition?.left ?? area.clientWidth * 0.62;
    const currentY = noPosition?.top ?? (area.clientHeight - button.offsetHeight) / 2;

    let left = padding + Math.random() * Math.max(1, maxX - padding);
    let top = padding + Math.random() * Math.max(1, maxY - padding);

    for (let attempt = 0; attempt < 12; attempt += 1) {
      if (Math.hypot(left - currentX, top - currentY) > 85) break;
      left = padding + Math.random() * Math.max(1, maxX - padding);
      top = padding + Math.random() * Math.max(1, maxY - padding);
    }

    setNoPosition({ left, top });
    setHint('Hehe, nice try! 😜');
  }

  function handlePointerEnter(event) {
    if (event.pointerType === 'mouse') moveNoButton();
  }

  function handlePointerDown(event) {
    event.preventDefault();
    moveNoButton();
  }

  return (
    <main className={`question-card${isLeaving ? ' is-leaving' : ''}`} aria-hidden={isLeaving} inert={isLeaving ? true : undefined}>
      <div className="heart-mark" aria-hidden="true">💗</div>
      <p className="eyebrow">A little question for you</p>
      <h1>Will you go out with me?</h1>
      <p className="question-copy">
        I was hoping you&apos;d say yes… so, what do you think? 😊
      </p>

      <div className="button-area" ref={areaRef}>
        <button className="question-button yes-button" type="button" onClick={onYes}>
          Yes! 💖
        </button>
        <button
          className={`question-button no-button${noPosition ? ' is-moving' : ''}`}
          ref={noButtonRef}
          type="button"
          style={noPosition ? { left: `${noPosition.left}px`, top: `${noPosition.top}px` } : undefined}
          onPointerEnter={handlePointerEnter}
          onPointerDown={handlePointerDown}
          onClick={(event) => {
            event.preventDefault();
            moveNoButton();
          }}
        >
          No 🙈
        </button>
      </div>
      <p className="hint" aria-live="polite">{hint}</p>
    </main>
  );
}
