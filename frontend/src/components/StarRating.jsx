import { useId } from "react";

export default function StarRating({ rating = 0, size = "h-4 w-4" }) {
  const baseId = useId();
  const rounded = Math.round((Number(rating) || 0) * 2) / 2;

  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={`${rounded} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const isFull = rounded >= star;
        const isHalf = !isFull && rounded >= star - 0.5;
        const gradId = `${baseId}-half-${star}`;

        return (
          <svg
            key={star}
            viewBox="0 0 20 20"
            className={`${size} shrink-0`}
            aria-hidden="true"
          >
            {isHalf && (
              <defs>
                <linearGradient id={gradId}>
                  <stop offset="50%" stopColor="#f59e0b" />
                  <stop offset="50%" stopColor="#e5e7eb" />
                </linearGradient>
              </defs>
            )}
            <path
              fill={
                isFull
                  ? "#f59e0b"
                  : isHalf
                    ? `url(#${gradId})`
                    : "#e5e7eb"
              }
              d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.967a1 1 0 00.95.69h4.17c.969 0 1.371 1.24.588 1.81l-3.374 2.451a1 1 0 00-.364 1.118l1.287 3.966c.3.922-.755 1.688-1.54 1.118l-3.374-2.451a1 1 0 00-1.176 0l-3.374 2.451c-.784.57-1.838-.196-1.539-1.118l1.287-3.966a1 1 0 00-.364-1.118L2.05 9.394c-.783-.57-.38-1.81.588-1.81h4.17a1 1 0 00.95-.69l1.29-3.967z"
            />
          </svg>
        );
      })}
    </span>
  );
}

