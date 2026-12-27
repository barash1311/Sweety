export function Spinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-10" role="status">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-teal-700" />
      <span className="text-sm text-slate-500">{label}</span>
    </div>
  );
}
