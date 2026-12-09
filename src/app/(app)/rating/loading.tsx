export default function RatingLoading() {
  return (
    <div className="page-container animate-pulse">
      <div className="mb-6 h-8 w-40 rounded-xl bg-gray-200" />
      <div className="mb-4 flex gap-2">
        <div className="h-9 w-28 rounded-xl bg-gray-200" />
        <div className="h-9 w-28 rounded-xl bg-gray-100" />
      </div>
      <div className="card space-y-4">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="h-4 w-5 rounded bg-gray-100" />
            <div className="h-8 w-8 rounded-full bg-gray-200" />
            <div className="h-4 flex-1 rounded bg-gray-200" />
            <div className="h-4 w-12 rounded bg-gray-100" />
          </div>
        ))}
      </div>
    </div>
  );
}
