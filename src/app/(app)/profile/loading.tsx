export default function ProfileLoading() {
  return (
    <div className="page-container max-w-2xl animate-pulse">
      <div className="card mb-6 flex items-center gap-4">
        <div className="h-16 w-16 rounded-full bg-gray-200" />
        <div className="flex-1">
          <div className="mb-2 h-5 w-40 rounded-lg bg-gray-200" />
          <div className="h-3 w-28 rounded bg-gray-100" />
        </div>
      </div>
      <div className="mb-6 grid grid-cols-3 gap-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="card">
            <div className="mb-1 h-7 w-10 rounded-lg bg-gray-200" />
            <div className="h-3 w-16 rounded bg-gray-100" />
          </div>
        ))}
      </div>
      {[1, 2].map((i) => (
        <div key={i} className="card mb-3 h-20" />
      ))}
    </div>
  );
}
