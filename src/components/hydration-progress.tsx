export function HydrationProgress({amount, goal, limit}: {amount: number; goal: number | null; limit: boolean}) {
  if (!goal) return null;
  const remaining = Math.max(goal - amount, 0);
  return <p aria-live="polite" className="text-sm font-semibold">
    {Math.round(amount / goal * 100)}% recorded · {limit ? "Follow your clinician’s guidance" :
      remaining ? remaining.toLocaleString()+" ml remaining" : "Goal reached"}
  </p>;
}
