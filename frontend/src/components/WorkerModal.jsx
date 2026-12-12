import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiFetch } from "../api/client";
import { CURRENCY_LABEL } from "../config";
import { useAuth } from "../context/AuthContext";
import StarRating from "./StarRating";
import { Button, ErrorBox, Spinner } from "./ui";

export default function WorkerModal({ worker, onClose }) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [reviews, setReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [reviewsError, setReviewsError] = useState("");

  const [selectedSkillId, setSelectedSkillId] = useState(null);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState("");

  useEffect(() => {
    if (!worker) return;
    setBookingError("");
    setBookingLoading(false);
    const workerSkills = worker.skills || [];
    setSelectedSkillId(workerSkills.length === 1 ? workerSkills[0].id : null);
  }, [worker]);

  useEffect(() => {
    if (!worker) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    const hasRate = worker.hourly_rate != null && worker.hourly_rate > 0;
  const canBook = Boolean(worker.is_available && hasRate && selectedSkillId);

  let disabledReason = "";
  if (!worker.is_available) {
    disabledReason = "This worker is currently busy.";
  } else if (!hasRate) {
    disabledReason = "This worker has not set an hourly rate yet.";
  } else if (!selectedSkillId) {
    disabledReason = "Please select a skill to book.";
  }

  const handleBook = async () => {
    if (!canBook) return;
    setBookingError("");
    setBookingLoading(true);
    try {
      await apiFetch("/jobs/", {
        method: "POST",
        json: { worker_id: worker.id, skills_id: selectedSkillId },
      });
      onClose();
      navigate("/my-bookings");
    } catch (err) {
      setBookingError(err.message || "Could not complete booking.");
    } finally {
      setBookingLoading(false);
    }
  };

  return () => window.removeEventListener("keydown", handleKeyDown);
  }, [worker, onClose]);

  useEffect(() => {
    if (!worker) return;

    let cancelled = false;
    setReviews([]);
    setReviewsError("");
    setLoadingReviews(true);

    apiFetch(`/jobs/worker/${worker.id}/reviews`, { auth: false })
      .then((data) => {
        if (!cancelled) {
          setReviews(Array.isArray(data) ? data : []);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setReviewsError(err.message || "Failed to load reviews.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingReviews(false);
      });

    const hasRate = worker.hourly_rate != null && worker.hourly_rate > 0;
  const canBook = Boolean(worker.is_available && hasRate && selectedSkillId);

  let disabledReason = "";
  if (!worker.is_available) {
    disabledReason = "This worker is currently busy.";
  } else if (!hasRate) {
    disabledReason = "This worker has not set an hourly rate yet.";
  } else if (!selectedSkillId) {
    disabledReason = "Please select a skill to book.";
  }

  const handleBook = async () => {
    if (!canBook) return;
    setBookingError("");
    setBookingLoading(true);
    try {
      await apiFetch("/jobs/", {
        method: "POST",
        json: { worker_id: worker.id, skills_id: selectedSkillId },
      });
      onClose();
      navigate("/my-bookings");
    } catch (err) {
      setBookingError(err.message || "Could not complete booking.");
    } finally {
      setBookingLoading(false);
    }
  };

  return () => {
      cancelled = true;
    };
  }, [worker]);

  if (!worker) return null;

  const name = worker.user?.name || "Worker";
  const hasRatings = Number(worker.total_rating) > 0;
  const rateText =
    worker.hourly_rate != null
      ? `${CURRENCY_LABEL} ${worker.hourly_rate}/hr`
      : "Rate not set";

  const hasRate = worker.hourly_rate != null && worker.hourly_rate > 0;
  const canBook = Boolean(worker.is_available && hasRate && selectedSkillId);

  let disabledReason = "";
  if (!worker.is_available) {
    disabledReason = "This worker is currently busy.";
  } else if (!hasRate) {
    disabledReason = "This worker has not set an hourly rate yet.";
  } else if (!selectedSkillId) {
    disabledReason = "Please select a skill to book.";
  }

  const handleBook = async () => {
    if (!canBook) return;
    setBookingError("");
    setBookingLoading(true);
    try {
      await apiFetch("/jobs/", {
        method: "POST",
        json: { worker_id: worker.id, skills_id: selectedSkillId },
      });
      onClose();
      navigate("/my-bookings");
    } catch (err) {
      setBookingError(err.message || "Could not complete booking.");
    } finally {
      setBookingLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="worker-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="worker-modal-title"
                className="text-xl font-semibold text-gray-900"
              >
                {name}
              </h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  worker.is_available
                    ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                    : "bg-gray-100 text-gray-600 ring-1 ring-gray-200"
                }`}
              >
                {worker.is_available ? "Available" : "Busy"}
              </span>
            </div>
            <p className="mt-1 text-sm text-gray-600">{worker.location}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-y border-gray-100 py-3">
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

          <span className="text-base font-semibold text-gray-900">
            {rateText}
          </span>
        </div>

        {worker.skills?.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {worker.skills.map((skill) => (
              <span
                key={skill.id}
                className="rounded-md bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700"
              >
                {skill.skills_name}
              </span>
            ))}
          </div>
        )}

        <div className="mt-4">
          <span className="text-xs font-medium uppercase tracking-wide text-gray-500">
            Phone
          </span>
          <div>
            <a
              href={`tel:${worker.phone_no}`}
              className="mt-0.5 inline-block text-sm font-medium text-emerald-700 hover:text-emerald-800 hover:underline"
            >
              {worker.phone_no}
            </a>
          </div>
        </div>

        {!user ? (
          <div className="mt-5 border-t border-gray-100 pt-4">
            <Link
              to="/login"
              className="inline-flex w-full items-center justify-center rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-700"
            >
              Log in to book
            </Link>
          </div>
        ) : user.role === "customer" ? (
          <div className="mt-5 space-y-3 border-t border-gray-100 pt-4">
            <h3 className="text-sm font-semibold text-gray-900">Book worker</h3>

            {worker.skills?.length > 0 && (
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-gray-600">
                  Select skill
                </span>
                <div className="flex flex-wrap gap-2">
                  {worker.skills.map((skill) => {
                    const selected = selectedSkillId === skill.id;
                    return (
                      <button
                        key={skill.id}
                        type="button"
                        onClick={() => setSelectedSkillId(skill.id)}
                        className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                          selected
                            ? "border-emerald-600 bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600"
                            : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                        }`}
                      >
                        {skill.skills_name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {hasRate && (
              <p className="text-xs text-gray-600">
                Price is locked at {CURRENCY_LABEL} {worker.hourly_rate}/hr when
                you book
              </p>
            )}

            <ErrorBox message={bookingError} />

            {disabledReason && (
              <p className="text-xs font-medium text-amber-700">
                {disabledReason}
              </p>
            )}

            <Button
              type="button"
              onClick={handleBook}
              loading={bookingLoading}
              disabled={!canBook}
              className="w-full"
            >
              Book now
            </Button>
          </div>
        ) : null}

        <div className="mt-6 border-t border-gray-100 pt-4">
          <h3 className="text-sm font-semibold text-gray-900">
            Reviews ({reviews.length})
          </h3>

          {loadingReviews ? (
            <div className="flex justify-center py-6">
              <Spinner className="h-6 w-6 text-emerald-600" />
            </div>
          ) : reviewsError ? (
            <div className="mt-3">
              <ErrorBox message={reviewsError} />
            </div>
          ) : reviews.length === 0 ? (
            <p className="mt-2 text-sm text-gray-500">No reviews yet</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {reviews.map((review, idx) => (
                <li
                  key={idx}
                  className="rounded-xl border border-gray-100 bg-gray-50 p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-medium text-gray-900">
                      {review.customer_name}
                    </span>
                    {review.created_at && (
                      <span className="text-xs text-gray-500">
                        {new Date(review.created_at).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <StarRating rating={review.score} />
                    <span className="text-xs font-medium text-gray-600">
                      {review.score}
                    </span>
                  </div>
                  {review.comment && (
                    <p className="mt-1.5 text-sm text-gray-700">
                      {review.comment}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

