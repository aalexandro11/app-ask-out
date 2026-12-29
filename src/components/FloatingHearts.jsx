import { useEffect, useState } from 'react';

const HEARTS = ['💗', '💕', '💖', '💘', '❤️'];

export default function FloatingHearts({ active }) {
  const [hearts, setHearts] = useState([]);

  useEffect(() => {
    if (!active) return undefined;

    const burst = Array.from({ length: 10 }, (_, index) => ({
      id: `${Date.now()}-${index}`,
      symbol: HEARTS[Math.floor(Math.random() * HEARTS.length)],
      left: `${4 + Math.random() * 92}%`,
      delay: `${Math.random() * 1.8}s`,
      duration: `${3.8 + Math.random() * 1.8}s`,
      size: `${13 + Math.random() * 15}px`,
    }));
    setHearts(burst);

    const timeout = window.setTimeout(() => setHearts([]), 8200);
    return () => window.clearTimeout(timeout);
  }, [active]);

  return (
    <div className="heart-burst" aria-hidden="true">
      {hearts.map((heart) => (
        <span
          className="floating-heart"
          key={heart.id}
          style={{
            left: heart.left,
            animationDelay: heart.delay,
            animationDuration: heart.duration,
            fontSize: heart.size,
          }}
        >
          {heart.symbol}
        </span>
      ))}
    </div>
  );
}
