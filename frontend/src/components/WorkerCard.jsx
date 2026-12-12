import { CURRENCY_LABEL } from "../config";
import StarRating from "./StarRating";

export default function WorkerCard({ worker, onClick, compact = false }) {
  const name = worker.user?.name || "Worker";
  const hasRatings = Number(worker.total_rating) > 0;
  const rateText =
    worker.hourly_rate != null
      ? `${CURRENCY_LABEL} ${worker.hourly_rate}/hr`
      : "Rate not set";

  return (
    <button
      type="button"
      onClick={() => onClick(worker)}
      className={`flex w-full cursor-pointer flex-col justify-between rounded-2xl border border-gray-200 bg-white text-left shadow-sm transition hover:border-emerald-300 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
        compact ? "p-4" : "p-5"
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold text-gray-900">
              {name}
            </h3>
            <p className="mt-0.5 truncate text-sm text-gray-600">
              {worker.location}
            </p>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
              worker.is_available
                ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                : "bg-gray-100 text-gray-600 ring-1 ring-gray-200"
            }`}
          >
            {worker.is_available ? "Available" : "Busy"}
          </span>
        </div>

        {worker.skills?.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {worker.skills.map((skill) => (
              <span
                key={skill.id}
                className="rounded-md bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700"
              >
                {skill.skills_name}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-gray-100 pt-3">
        {hasRatings ? (
          <div className="flex items-center gap-1.5 text-sm text-gray-700">
            <StarRating rating={worker.average_rating} />
            <span className="font-medium">
              {Number(worker.average_rating).toFixed(1)}
            </span>
            <span className="text-gray-500">({worker.total_rating})</span>
          </div>
        ) : (
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
            New
          </span>
        )}

        <span className="text-sm font-semibold text-gray-900">{rateText}</span>
      </div>
    </button>
  );
}

