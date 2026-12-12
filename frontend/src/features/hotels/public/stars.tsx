/** "★★★★" for a hotel's classification; nothing when it has none. */
export function Stars({ count, label }: { count: number | null; label: string }) {
  if (!count) return null;
  return (
    <span className="text-premium-ink" role="img" aria-label={label}>
      {"★".repeat(count)}
    </span>
  );
}
