import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch } from "../api/client";
import Pagination from "../components/Pagination";
import SearchBar from "../components/SearchBar";
import { Button, ErrorBox, Spinner } from "../components/ui";
import WorkerCard from "../components/WorkerCard";
import WorkerModal from "../components/WorkerModal";

const PAGE_SIZE = 6;

export default function Home() {
  const [skills, setSkills] = useState([]);
  const [topRated, setTopRated] = useState([]);

  const [skill, setSkill] = useState("");
  const [locationInput, setLocationInput] = useState("");
  const [debouncedLocation, setDebouncedLocation] = useState("");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [workers, setWorkers] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedWorker, setSelectedWorker] = useState(null);

  const requestIdRef = useRef(0);
  const resultsRef = useRef(null);

  useEffect(() => {
    apiFetch("/skills", { auth: false })
      .then((data) => setSkills(Array.isArray(data) ? data : []))
      .catch(() => setSkills([]));

    apiFetch("/jobs/top-rated", { auth: false })
      .then((data) => setTopRated(Array.isArray(data) ? data : []))
      .catch(() => setTopRated([]));
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = locationInput.trim();
      setDebouncedLocation((prev) => {
        if (prev !== trimmed) setPage(1);
        return trimmed;
      });
    }, 400);
    return () => clearTimeout(timer);
  }, [locationInput]);

  const fetchWorkers = useCallback(() => {
    const currentId = ++requestIdRef.current;
    setLoading(true);
    setError("");

    const params = new URLSearchParams({
      page: String(page),
      size: String(PAGE_SIZE),
      available_only: String(availableOnly),
    });
    if (debouncedLocation) params.set("location", debouncedLocation);
    if (skill) params.set("skill", skill);

    apiFetch(`/workers/?${params.toString()}`, { auth: false })
      .then((res) => {
        if (currentId !== requestIdRef.current) return;
        setWorkers(Array.isArray(res?.data) ? res.data : []);
        setTotal(Number(res?.total) || 0);
      })
      .catch((err) => {
        if (currentId !== requestIdRef.current) return;
        setError(err.message || "Failed to load workers.");
      })
      .finally(() => {
        if (currentId === requestIdRef.current) {
          setLoading(false);
        }
      });
  }, [page, skill, debouncedLocation, availableOnly]);

  useEffect(() => {
    fetchWorkers();
  }, [fetchWorkers]);

  const handleSkillChange = (value) => {
    setSkill(value);
    setPage(1);
  };

  const handleAvailableOnlyChange = (checked) => {
    setAvailableOnly(checked);
    setPage(1);
  };

  const handleClearFilters = () => {
    setSkill("");
    setLocationInput("");
    setDebouncedLocation("");
    setAvailableOnly(false);
    setPage(1);
  };

  const handlePageChange = (nextPage) => {
    setPage(nextPage);
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const hasActiveFilters = Boolean(
    skill || locationInput.trim() || debouncedLocation || availableOnly
  );
  const showTopRated =
    page === 1 && !hasActiveFilters && topRated.length > 0;

  return (
    <div className="space-y-8">
      <section className="pt-2">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
          Find trusted workers near you
        </h1>
        <p className="mt-1.5 text-sm text-gray-600 sm:text-base">
          Browse skilled professionals by trade, location, and availability.
        </p>
      </section>

      <SearchBar
        skills={skills}
        skill={skill}
        onSkillChange={handleSkillChange}
        locationInput={locationInput}
        onLocationChange={setLocationInput}
        availableOnly={availableOnly}
        onAvailableOnlyChange={handleAvailableOnlyChange}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={handleClearFilters}
      />

      {showTopRated && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-gray-900">
            Top rated workers
          </h2>
          <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
            {topRated.map((worker) => (
              <div key={worker.id} className="w-[260px] shrink-0">
                <WorkerCard
                  worker={worker}
                  onClick={setSelectedWorker}
                  compact
                />
              </div>
            ))}
          </div>
        </section>
      )}

      <section ref={resultsRef} className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Workers</h2>
          {!loading && !error && total > 0 && (
            <span className="text-sm text-gray-500">
              {total} {total === 1 ? "result" : "results"}
            </span>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <Spinner className="h-8 w-8 text-emerald-600" />
          </div>
        ) : error ? (
          <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-6 text-center">
            <ErrorBox message={error} />
            <div>
              <Button variant="secondary" onClick={fetchWorkers}>
                Retry
              </Button>
            </div>
          </div>
        ) : workers.length === 0 ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center">
            <p className="text-base font-medium text-gray-900">
              No workers match your search
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Try adjusting your skill, location, or availability filters.
            </p>
            <div className="mt-4">
              <Button variant="secondary" onClick={handleClearFilters}>
                Clear filters
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {workers.map((worker) => (
                <WorkerCard
                  key={worker.id}
                  worker={worker}
                  onClick={setSelectedWorker}
                />
              ))}
            </div>
            <Pagination
              page={page}
              total={total}
              size={PAGE_SIZE}
              onPageChange={handlePageChange}
            />
          </>
        )}
      </section>

      <WorkerModal
        worker={selectedWorker}
        onClose={() => setSelectedWorker(null)}
      />
    </div>
  );
}
