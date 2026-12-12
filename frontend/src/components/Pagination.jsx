import { Button } from "./ui";

export default function Pagination({ page, total, size, onPageChange }) {
  if (!total) return null;
  const totalPages = Math.max(1, Math.ceil(total / size));

  return (
    <div className="mt-6 flex items-center justify-between gap-3 border-t border-gray-200 pt-4">
      <Button
        variant="secondary"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        Previous
      </Button>
      <span className="text-sm text-gray-600">
        Page {page} of {totalPages}
      </span>
      <Button
        variant="secondary"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        Next
      </Button>
    </div>
  );
}

