export default function ReaderLoading() {
  return (
    <div className="page-container max-w-2xl animate-pulse">
      <div className="mb-4 h-4 w-24 rounded bg-gray-100" />
      <div className="card mb-6 flex items-center gap-4">
        <div className="h-16 w-16 rounded-full bg-gray-200" />
        <div className="flex-1">
          <div className="mb-2 h-5 w-40 rounded-lg bg-gray-200" />
          <div className="h-3 w-28 rounded bg-gray-100" />
        </div>
      </div>
      {[1, 2, 3].map((i) => (
        <div key={i} className="card mb-3">
          <div className="mb-3 h-4 w-48 rounded bg-gray-200" />
          <div className="h-2 w-full rounded-full bg-gray-100" />
        </div>
      ))}
    </div>
  );
}
