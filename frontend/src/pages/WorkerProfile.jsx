import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../api/client";
import { CURRENCY_LABEL } from "../config";
import { Button, ErrorBox, Input, Spinner } from "../components/ui";
import WorkerCard from "../components/WorkerCard";

export default function WorkerProfile() {
  const [skills, setSkills] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [phoneNo, setPhoneNo] = useState("");
  const [location, setLocation] = useState("");
  const [hourlyRate, setHourlyRate] = useState("");
  const [skillIds, setSkillIds] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [createdNow, setCreatedNow] = useState(false);

  const [isAvailable, setIsAvailable] = useState(true);
  const [togglingAvailability, setTogglingAvailability] = useState(false);
  const [availabilityError, setAvailabilityError] = useState("");

  const applyProfile = (data) => {
    setProfile(data);
    setPhoneNo(data.phone_no || "");
    setLocation(data.location || "");
    setHourlyRate(data.hourly_rate != null ? String(data.hourly_rate) : "");
    setSkillIds(Array.isArray(data.skills) ? data.skills.map((s) => s.id) : []);
    setIsAvailable(Boolean(data.is_available));
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const [skillsData, profileData] = await Promise.all([
        apiFetch("/skills", { auth: false }),
        apiFetch("/workers/me").catch((err) => {
          if (err.status === 404) return null;
          throw err;
        }),
      ]);
      setSkills(Array.isArray(skillsData) ? skillsData : []);
      if (profileData) {
        applyProfile(profileData);
      } else {
        setProfile(null);
      }
    } catch (err) {
      setLoadError(err.message || "Failed to load profile.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const toggleSkill = (id) => {
    setSkillIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
    setFieldErrors((prev) => ({ ...prev, skill_ids: undefined }));
  };

  const validate = () => {
    const errors = {};
    if (phoneNo.trim().length < 10) {
      errors.phone_no = "Phone number must be at least 10 characters.";
    }
    if (!location.trim()) {
      errors.location = "Location is required.";
    }
    const rateNum = Number(hourlyRate);
    if (
      hourlyRate === "" ||
      !Number.isInteger(rateNum) ||
      rateNum <= 0
    ) {
      errors.hourly_rate = "Enter a whole number greater than 0.";
    }
    if (skillIds.length === 0) {
      errors.skill_ids = "Select at least one skill.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaveError("");
    setSaveSuccess(false);
    if (!validate()) return;

    const payload = {
      phone_no: phoneNo.trim(),
      location: location.trim(),
      hourly_rate: parseInt(hourlyRate, 10),
      skill_ids: skillIds,
    };

    setSaving(true);
    const wasCreate = !profile;
    try {
      if (profile) {
        await apiFetch("/workers/", { method: "PATCH", json: payload });
      } else {
        await apiFetch("/workers/", { method: "POST", json: payload });
      }
      const refreshed = await apiFetch("/workers/me");
      applyProfile(refreshed);
      setCreatedNow(wasCreate);
      setSaveSuccess(true);
    } catch (err) {
      setSaveError(err.message || "Failed to save profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleAvailabilityToggle = async () => {
    const previous = isAvailable;
    const next = !previous;
    setIsAvailable(next);
    setAvailabilityError("");
    setTogglingAvailability(true);
    try {
      await apiFetch("/workers/", {
        method: "PATCH",
        json: { is_available: next },
      });
      setProfile((prev) => (prev ? { ...prev, is_available: next } : prev));
    } catch (err) {
      setIsAvailable(previous);
      setAvailabilityError(err.message || "Failed to update availability.");
    } finally {
      setTogglingAvailability(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner className="h-8 w-8 text-emerald-600" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto mt-6 max-w-lg space-y-3 rounded-2xl border border-gray-200 bg-white p-6 text-center">
        <ErrorBox message={loadError} />
        <div>
          <Button variant="secondary" onClick={loadData}>
            Retry
          </Button>
        </div>
      </div>
    );
  }

  const isEdit = Boolean(profile);

  return (
    <div className="mx-auto max-w-xl space-y-6">
      {isEdit && (
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-gray-900">
                Available for new jobs
              </p>
              <p className="text-xs text-gray-500">
                {isAvailable
                  ? "Customers can find and book you"
                  : "Hidden from available-only searches"}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {togglingAvailability && (
                <Spinner className="h-4 w-4 text-emerald-600" />
              )}
              <button
                type="button"
                role="switch"
                aria-checked={isAvailable}
                aria-label="Available for new jobs"
                disabled={togglingAvailability}
                onClick={handleAvailabilityToggle}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60 ${
                  isAvailable ? "bg-emerald-600" : "bg-gray-300"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    isAvailable ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          </div>

          {availabilityError && (
            <div className="mt-3">
              <ErrorBox message={availabilityError} />
            </div>
          )}
        </div>
      )}

      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
        <h1 className="text-xl font-semibold text-gray-900">
          {isEdit ? "Your profile" : "Set up your worker profile"}
        </h1>
        {!isEdit && (
          <p className="mt-1 text-sm text-gray-600">
            You won&apos;t appear in search until you save your profile.
          </p>
        )}

        {saveError && (
          <div className="mt-4">
            <ErrorBox message={saveError} />
          </div>
        )}

        {saveSuccess && (
          <div
            role="status"
            className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-800"
          >
            <span>Profile saved</span>
            {createdNow && (
              <Link
                to="/worker/jobs"
                className="underline hover:text-emerald-900"
              >
                View incoming jobs
              </Link>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <Input
            id="worker-phone"
            label="Phone number"
            type="tel"
            placeholder="03001234567"
            value={phoneNo}
            error={fieldErrors.phone_no}
            onChange={(e) => {
              setPhoneNo(e.target.value);
              setFieldErrors((prev) => ({ ...prev, phone_no: undefined }));
            }}
          />

          <Input
            id="worker-location"
            label="Location"
            type="text"
            placeholder="Lahore"
            value={location}
            error={fieldErrors.location}
            onChange={(e) => {
              setLocation(e.target.value);
              setFieldErrors((prev) => ({ ...prev, location: undefined }));
            }}
          />

          <Input
            id="worker-rate"
            label={`Rate per hour (${CURRENCY_LABEL})`}
            type="number"
            step="1"
            min="1"
            placeholder="1000"
            value={hourlyRate}
            error={fieldErrors.hourly_rate}
            onChange={(e) => {
              setHourlyRate(e.target.value);
              setFieldErrors((prev) => ({ ...prev, hourly_rate: undefined }));
            }}
          />

          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-gray-700">
              Skills
            </span>
            <div className="flex flex-wrap gap-2">
              {skills.map((skill) => {
                const selected = skillIds.includes(skill.id);
                return (
                  <button
                    key={skill.id}
                    type="button"
                    onClick={() => toggleSkill(skill.id)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition sm:text-sm ${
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
            {fieldErrors.skill_ids && (
              <p className="text-xs text-red-600">{fieldErrors.skill_ids}</p>
            )}
          </div>

          <Button type="submit" loading={saving} className="w-full">
            Save profile
          </Button>
        </form>
      </div>

      {isEdit && (
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-gray-900">
            How customers see you
          </h2>
          <WorkerCard worker={profile} onClick={() => {}} />
        </section>
      )}
    </div>
  );
}

