import { Button } from "./ui";

export default function SearchBar({
  skills,
  skill,
  onSkillChange,
  locationInput,
  onLocationChange,
  availableOnly,
  onAvailableOnlyChange,
  hasActiveFilters,
  onClearFilters,
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-center">
        <div>
          <label htmlFor="skill-filter" className="sr-only">
            Skill
          </label>
          <select
            id="skill-filter"
            value={skill}
            onChange={(e) => onSkillChange(e.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="">All skills</option>
            {skills.map((s) => (
              <option key={s.id} value={s.skills_name}>
                {s.skills_name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="location-filter" className="sr-only">
            Location
          </label>
          <input
            id="location-filter"
            type="text"
            placeholder="Filter by location..."
            value={locationInput}
            onChange={(e) => onLocationChange(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1 py-1.5 text-sm font-medium text-gray-700 select-none">
          <input
            type="checkbox"
            checked={availableOnly}
            onChange={(e) => onAvailableOnlyChange(e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
          />
          Available only
        </label>

        {hasActiveFilters && (
          <div className="flex lg:justify-end">
            <Button
              variant="secondary"
              onClick={onClearFilters}
              className="w-full lg:w-auto"
            >
              Clear filters
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

