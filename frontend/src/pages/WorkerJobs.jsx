import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../api/client";
import { CURRENCY_LABEL } from "../config";
import { Button, ErrorBox, Spinner } from "../components/ui";

const STATUS_META = {
  pending: {
    label: "New request",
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
    label: "Declined",
    badge: "bg-red-50 text-red-700 ring-red-200",
  },
};

function WorkerJobCard({ job, hasActiveJob, onRefetch }) {
  const [confirmDecline, setConfirmDecline] = useState(false);
  const [busyAction, setBusyAction] = useState(null);
  const [error, setError] = useState("");

  const meta = STATUS_META[job.status] || {
    label: job.status,
    badge: "bg-gray-100 text-gray-700 ring-gray-200",
  };

  const updateStatus = async (nextStatus) => {
    setError("");
    setBusyAction(nextStatus);
    try {
      await apiFetch(`/jobs/${job.id}/status`, {
        method: "PATCH",
        json: { status: nextStatus },
      });
      setConfirmDecline(false);
      await onRefetch();
    } catch (err) {
      if (err.status === 409 && err.code === "RaceCondition") {
        await onRefetch();
        setError("This job was just updated. The list has been refreshed.");
      } else {
        setError(err.message || "Failed to update job status.");
      }
    } finally {
      setBusyAction(null);
    }
  };

  const isBusy = busyAction !== null;

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold text-gray-900">
            {job.customer_name}
          </h3>
          <p className="mt-0.5 text-sm text-gray-600">{job.skill_name}</p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${meta.badge}`}
        >
          {meta.label}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-semibold text-gray-900">
          {CURRENCY_LABEL} {job.agreed_price}/hr
        </span>
        {job.created_at && (
          <span className="text-xs text-gray-500">
            {new Date(job.created_at).toLocaleDateString()}
          </span>
        )}
      </div>

      {error && (
        <div className="mt-3">
          <ErrorBox message={error} />
        </div>
      )}

      {job.status === "pending" && (
        <div className="mt-4 space-y-2 border-t border-gray-100 pt-3">
          {hasActiveJob && (
            <p className="text-xs font-medium text-amber-700">
              Finish your current job before accepting another.
            </p>
          )}

          {confirmDecline ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm text-gray-700">
                Decline this request?
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  disabled={isBusy}
                  onClick={() => setConfirmDecline(false)}
                  className="px-3 py-1.5 text-xs"
                >
                  No
                </Button>
                <Button
                  loading={busyAction === "rejected"}
                  disabled={isBusy}
                  onClick={() => updateStatus("rejected")}
                  className="bg-red-600 px-3 py-1.5 text-xs hover:bg-red-700 focus:ring-red-500"
                >
                  Yes
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                loading={busyAction === "accepted"}
                disabled={isBusy || hasActiveJob}
                onClick={() => updateStatus("accepted")}
                className="px-3.5 py-1.5 text-xs"
              >
                Accept
              </Button>
              <Button
                variant="secondary"
                disabled={isBusy}
                onClick={() => setConfirmDecline(true)}
                className="px-3.5 py-1.5 text-xs"
              >
                Decline
              </Button>
            </div>
          )}
        </div>
      )}

      {job.status === "accepted" && (
        <div className="mt-4 border-t border-gray-100 pt-3">
          <Button
            loading={busyAction === "in_progress"}
            disabled={isBusy}
            onClick={() => updateStatus("in_progress")}
            className="px-3.5 py-1.5 text-xs"
          >
            Start job
          </Button>
        </div>
      )}

      {job.status === "in_progress" && (
        <p className="mt-3 border-t border-gray-100 pt-3 text-xs text-gray-600">
          Waiting for the customer to mark the job as completed.
        </p>
      )}
    </div>
  );
}

export default function WorkerJobs() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchJobs = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError("");
    try {
      const data = await apiFetch("/jobs/mine");
      setJobs(Array.isArray(data) ? data : []);
    } catch (err) {
      if (err.code === "ProfileMissing") {
        setJobs([]);
      } else if (!silent) {
        setError(err.message || "Failed to load jobs.");
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchJobs({ silent: true });
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [fetchJobs]);

  const newRequests = jobs.filter((j) => j.status === "pending");
  const currentJobs = jobs.filter(
    (j) => j.status === "accepted" || j.status === "in_progress"
  );
  const historyJobs = jobs.filter(
    (j) => j.status === "completed" || j.status === "rejected"
  );
  const hasActiveJob = currentJobs.length > 0;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          Incoming jobs
        </h1>
        <Button
          variant="secondary"
          onClick={() => fetchJobs()}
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
            <Button variant="secondary" onClick={() => fetchJobs()}>
              Retry
            </Button>
          </div>
        </div>
      ) : jobs.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center">
          <p className="text-base font-medium text-gray-900">
            No jobs yet. Customers will send you requests once your profile is
            complete.
          </p>
          <div className="mt-4">
            <Link
              to="/worker/profile"
              className="inline-flex items-center justify-center rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
            >
              Go to my profile
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {newRequests.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-gray-900">
                New requests
              </h2>
              <div className="space-y-3">
                {newRequests.map((job) => (
                  <WorkerJobCard
                    key={job.id}
                    job={job}
                    hasActiveJob={hasActiveJob}
                    onRefetch={() => fetchJobs({ silent: true })}
                  />
                ))}
              </div>
            </section>
          )}

          {currentJobs.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-gray-900">
                Current job
              </h2>
              <div className="space-y-3">
                {currentJobs.map((job) => (
                  <WorkerJobCard
                    key={job.id}
                    job={job}
                    hasActiveJob={hasActiveJob}
                    onRefetch={() => fetchJobs({ silent: true })}
                  />
                ))}
              </div>
            </section>
          )}

          {historyJobs.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-gray-900">History</h2>
              <div className="space-y-3">
                {historyJobs.map((job) => (
                  <WorkerJobCard
                    key={job.id}
                    job={job}
                    hasActiveJob={hasActiveJob}
                    onRefetch={() => fetchJobs({ silent: true })}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

