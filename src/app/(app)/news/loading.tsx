export default function NewsLoading() {
  return (
    <div className="page-container max-w-xl animate-pulse">
      <div className="mb-4 h-4 w-24 rounded bg-gray-100" />
      <div className="mb-5 h-8 w-56 rounded-xl bg-gray-200" />
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <div key={i} className="flex gap-3 border-b border-gray-100 py-3">
          <div className="h-5 w-5 shrink-0 rounded bg-gray-200" />
          <div className="flex-1">
            <div className="mb-2 h-4 w-full rounded bg-gray-200" />
            <div className="h-3 w-16 rounded bg-gray-100" />
          </div>
        </div>
      ))}
    </div>
  );
}
