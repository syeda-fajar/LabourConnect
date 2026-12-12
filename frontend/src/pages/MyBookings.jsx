import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../api/client";
import { CURRENCY_LABEL } from "../config";
import { Button, ErrorBox, Spinner } from "../components/ui";

const STATUS_META = {
  pending: {
    label: "Waiting for worker",
    badge: "bg-amber-50 text-amber-700 ring-amber-200",
  },
  accepted: {
    label: "Accepted",
    badge: "bg-blue-50 text-blue-700 ring-blue-200",
  },
  in_progress: {
    label: "In progress",
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  },
  completed: {
    label: "Completed",
    badge: "bg-gray-100 text-gray-700 ring-gray-200",
  },
  rejected: {
    label: "Declined by worker",
    badge: "bg-red-50 text-red-700 ring-red-200",
  },
};

const ACTIVE_STATUSES = new Set(["pending", "accepted", "in_progress"]);

function BookingCard({ booking, onRefetch }) {
  const [confirmAction, setConfirmAction] = useState(null); // "cancel" | "complete" | null
  const [ratingOpen, setRatingOpen] = useState(false);
  const [score, setScore] = useState(5);
  const [comment, setComment] = useState("");
  const [ratedThanks, setRatedThanks] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const meta = STATUS_META[booking.status] || {
    label: booking.status,
    badge: "bg-gray-100 text-gray-700 ring-gray-200",
  };

  const handleCancel = async () => {
    setError("");
    setBusy(true);
    try {
      await apiFetch(`/jobs/${booking.id}`, { method: "DELETE" });
      setConfirmAction(null);
      await onRefetch();
    } catch (err) {
      setError(err.message || "Failed to cancel booking.");
    } finally {
      setBusy(false);
    }
  };

  const handleComplete = async () => {
    setError("");
    setBusy(true);
    try {
      await apiFetch(`/jobs/${booking.id}/status`, {
        method: "PATCH",
        json: { status: "completed" },
      });
      setConfirmAction(null);
      await onRefetch();
    } catch (err) {
      setError(err.message || "Failed to update status.");
      if (err.status === 409 && err.code === "RaceCondition") {
        await onRefetch();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRateSubmit = async () => {
    setError("");
    setBusy(true);
    const trimmedComment = comment.trim();
    const payload = trimmedComment ? { score, comment: trimmedComment } : { score };
    try {
      await apiFetch(`/jobs/rating/${booking.id}`, {
        method: "POST",
        json: payload,
      });
      setRatingOpen(false);
      setComment("");
      setRatedThanks(true);
      await onRefetch();
    } catch (err) {
      setError(err.message || "Failed to submit rating.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold text-gray-900">
            {booking.worker_name}
          </h3>
          <p className="mt-0.5 text-sm text-gray-600">{booking.skill_name}</p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${meta.badge}`}
        >
          {meta.label}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-semibold text-gray-900">
          {CURRENCY_LABEL} {booking.agreed_price}/hr
        </span>
        {booking.created_at && (
          <span className="text-xs text-gray-500">
            {new Date(booking.created_at).toLocaleDateString()}
          </span>
        )}
      </div>

      {error && (
        <div className="mt-3">
          <ErrorBox message={error} />
        </div>
      )}

      {ratedThanks && (
        <p className="mt-3 text-sm font-medium text-emerald-700">
          Thanks for rating
        </p>
      )}

      {booking.status === "pending" && (
        <div className="mt-4 border-t border-gray-100 pt-3">
          {confirmAction === "cancel" ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm text-gray-700">
                Cancel this booking?
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  disabled={busy}
                  onClick={() => setConfirmAction(null)}
                  className="px-3 py-1.5 text-xs"
                >
                  No
                </Button>
                <Button
                  loading={busy}
                  onClick={handleCancel}
                  className="bg-red-600 px-3 py-1.5 text-xs hover:bg-red-700 focus:ring-red-500"
                >
                  Yes
                </Button>
              </div>
            </div>
          ) : (
            <Button
              variant="secondary"
              onClick={() => setConfirmAction("cancel")}
              className="px-3 py-1.5 text-xs"
            >
              Cancel booking
            </Button>
          )}
        </div>
      )}

      {booking.status === "accepted" && (
        <p className="mt-3 border-t border-gray-100 pt-3 text-xs text-gray-600">
          The worker will start the job soon.
        </p>
      )}

      {booking.status === "in_progress" && (
        <div className="mt-4 border-t border-gray-100 pt-3">
          {confirmAction === "complete" ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm text-gray-700">
                Mark job as completed?
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  disabled={busy}
                  onClick={() => setConfirmAction(null)}
                  className="px-3 py-1.5 text-xs"
                >
                  No
                </Button>
                <Button
                  loading={busy}
                  onClick={handleComplete}
                  className="px-3 py-1.5 text-xs"
                >
                  Yes
                </Button>
              </div>
            </div>
          ) : (
            <Button
              onClick={() => setConfirmAction("complete")}
              className="px-3 py-1.5 text-xs"
            >
              Mark as completed
            </Button>
          )}
        </div>
      )}

      {booking.status === "completed" && !booking.has_rated && !ratedThanks && (
        <div className="mt-4 border-t border-gray-100 pt-3">
          {ratingOpen ? (
            <div className="space-y-3">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setScore(star)}
                    aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
                    className="p-0.5 focus:outline-none"
                  >
                    <svg
                      viewBox="0 0 20 20"
                      className={`h-6 w-6 ${
                        star <= score ? "text-amber-400" : "text-gray-200"
                      }`}
                      fill="currentColor"
                    >
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.967a1 1 0 00.95.69h4.17c.969 0 1.371 1.24.588 1.81l-3.374 2.451a1 1 0 00-.364 1.118l1.287 3.966c.3.922-.755 1.688-1.54 1.118l-3.374-2.451a1 1 0 00-1.176 0l-3.374 2.451c-.784.57-1.838-.196-1.539-1.118l1.287-3.966a1 1 0 00-.364-1.118L2.05 9.394c-.783-.57-.38-1.81.588-1.81h4.17a1 1 0 00.95-.69l1.29-3.967z" />
                    </svg>
                  </button>
                ))}
              </div>
              <div className="space-y-1">
                <textarea
                  rows={3}
                  maxLength={500}
                  placeholder="Write a review (optional)"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <div className="text-right text-xs text-gray-500">
                  {comment.length}/500
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  loading={busy}
                  onClick={handleRateSubmit}
                  className="px-3 py-1.5 text-xs"
                >
                  Submit
                </Button>
                <Button
                  variant="secondary"
                  disabled={busy}
                  onClick={() => setRatingOpen(false)}
                  className="px-3 py-1.5 text-xs"
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <Button
              variant="secondary"
              onClick={() => setRatingOpen(true)}
              className="px-3 py-1.5 text-xs"
            >
              Rate this worker
            </Button>
          )}
        </div>
      )}

      {booking.status === "completed" && booking.has_rated && (
        <div className="mt-3 border-t border-gray-100 pt-3">
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
            Rated
          </span>
        </div>
      )}
    </div>
  );
}

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchBookings = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError("");
    try {
      const data = await apiFetch("/jobs/mine");
      setBookings(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Failed to load bookings.");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const activeBookings = bookings.filter((b) => ACTIVE_STATUSES.has(b.status));
  const historyBookings = bookings.filter((b) => !ACTIVE_STATUSES.has(b.status));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          My bookings
        </h1>
        <Button
          variant="secondary"
          onClick={() => fetchBookings()}
          disabled={loading}
          className="px-3 py-1.5 text-xs sm:text-sm"
        >
          Refresh
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Spinner className="h-8 w-8 text-emerald-600" />
        </div>
      ) : error ? (
        <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-6 text-center">
          <ErrorBox message={error} />
          <div>
            <Button variant="secondary" onClick={() => fetchBookings()}>
              Retry
            </Button>
          </div>
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center">
          <p className="text-base font-medium text-gray-900">No bookings yet</p>
          <p className="mt-1 text-sm text-gray-500">
            Find a skilled worker and make your first booking.
          </p>
          <div className="mt-4">
            <Link
              to="/"
              className="inline-flex items-center justify-center rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
            >
              Browse workers
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-gray-900">Active</h2>
            {activeBookings.length === 0 ? (
              <p className="text-sm text-gray-500">No active bookings.</p>
            ) : (
              <div className="space-y-3">
                {activeBookings.map((booking) => (
                  <BookingCard
                    key={booking.id}
                    booking={booking}
                    onRefetch={() => fetchBookings({ silent: true })}
                  />
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-gray-900">History</h2>
            {historyBookings.length === 0 ? (
              <p className="text-sm text-gray-500">No past bookings yet.</p>
            ) : (
              <div className="space-y-3">
                {historyBookings.map((booking) => (
                  <BookingCard
                    key={booking.id}
                    booking={booking}
                    onRefetch={() => fetchBookings({ silent: true })}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

