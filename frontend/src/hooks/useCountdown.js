import { useEffect, useState } from 'react';

export function useCountdown(deadlineAt) {
  const [timeLeft, setTimeLeft] = useState(() => calcRemaining(deadlineAt));

  useEffect(() => {
    setTimeLeft(calcRemaining(deadlineAt));
    const timer = setInterval(() => {
      setTimeLeft(calcRemaining(deadlineAt));
    }, 1000);
    return () => clearInterval(timer);
  }, [deadlineAt]);

  return timeLeft;
}

function calcRemaining(deadlineAt) {
  if (!deadlineAt) return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  const diff = new Date(deadlineAt).getTime() - Date.now();
  if (diff <= 0) return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0 };

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { expired: false, days, hours, minutes, seconds };
}
