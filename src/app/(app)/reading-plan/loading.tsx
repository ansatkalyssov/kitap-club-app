export default function ReadingPlanLoading() {
  return (
    <div className="page-container animate-pulse">
      <div className="mb-6 h-8 w-48 rounded-xl bg-gray-200" />
      <div className="card mb-6">
        <div className="mb-3 h-5 w-40 rounded-lg bg-gray-200" />
        <div className="h-3 w-56 rounded bg-gray-100" />
      </div>
      <div className="card mb-6 flex flex-col items-center py-8">
        <div className="mb-4 h-40 w-40 rounded-full bg-gray-100" />
        <div className="h-10 w-36 rounded-xl bg-gray-200" />
      </div>
      <div className="card h-24" />
    </div>
  );
}
