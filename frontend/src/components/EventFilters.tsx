import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { EventSearchFilters } from '../types';

interface EventFiltersProps {
  filters: EventSearchFilters;
  onChange: (next: EventSearchFilters) => void;
  onSearch: (filters: EventSearchFilters) => void;
  onReset: () => void;
}

const CATEGORIES = [
  { value: '', label: 'All categories' },
  { value: 'concert', label: 'Concert' },
  { value: 'conference', label: 'Conference' },
  { value: 'sports', label: 'Sports' },
  { value: 'theatre', label: 'Theatre' },
];

export function EventFilters({
  filters,
  onChange,
  onSearch,
  onReset,
}: EventFiltersProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  function updateField<K extends keyof EventSearchFilters>(
    key: K,
    value: EventSearchFilters[K]
  ) {
    onChange({ ...filters, [key]: value });
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSearch(filters);
  }

  const hasActiveFilters = Object.values(filters).some((v) => v.trim() !== '');

  return (
    <search className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="md:col-span-4">
            <label htmlFor="filter-name" className="mb-1 block text-xs font-medium text-slate-600">
              Event name
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="filter-name"
                name="name"
                type="search"
                value={filters.name}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder="Search concerts, summits..."
                className="w-full rounded-xl border border-stone-300 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="filter-venue" className="mb-1 block text-xs font-medium text-slate-600">
              Venue
            </label>
            <input
              id="filter-venue"
              name="venue"
              type="text"
              value={filters.venue}
              onChange={(e) => updateField('venue', e.target.value)}
              placeholder="Any venue"
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="filter-category" className="mb-1 block text-xs font-medium text-slate-600">
              Category
            </label>
            <select
              id="filter-category"
              name="category"
              value={filters.category}
              onChange={(e) => updateField('category', e.target.value)}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end gap-2 md:col-span-3">
            <button
              type="submit"
              className="flex-1 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Search
            </button>
            <button
              type="button"
              aria-expanded={showAdvanced}
              onClick={() => setShowAdvanced((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-stone-50"
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span>Filters</span>
            </button>
            {hasActiveFilters && (
              <button
                type="button"
                aria-label="Reset filters"
                onClick={onReset}
                className="inline-flex items-center justify-center rounded-xl border border-stone-300 bg-white p-2 text-slate-600 transition hover:bg-stone-50 hover:text-slate-900"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {showAdvanced && (
          <div className="grid gap-3 border-t border-stone-100 pt-4 sm:grid-cols-2 md:grid-cols-4">
            <div>
              <label
                htmlFor="filter-start-date"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                From date
              </label>
              <input
                id="filter-start-date"
                name="startDate"
                type="date"
                value={filters.startDate}
                onChange={(e) => updateField('startDate', e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-600"
              />
            </div>

            <div>
              <label
                htmlFor="filter-end-date"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                To date
              </label>
              <input
                id="filter-end-date"
                name="endDate"
                type="date"
                value={filters.endDate}
                onChange={(e) => updateField('endDate', e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-600"
              />
            </div>

            <div>
              <label
                htmlFor="filter-min-price"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                Min price ($)
              </label>
              <input
                id="filter-min-price"
                name="minPrice"
                type="number"
                min="0"
                step="0.01"
                value={filters.minPrice}
                onChange={(e) => updateField('minPrice', e.target.value)}
                placeholder="0"
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-600"
              />
            </div>

            <div>
              <label
                htmlFor="filter-max-price"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                Max price ($)
              </label>
              <input
                id="filter-max-price"
                name="maxPrice"
                type="number"
                min="0"
                step="0.01"
                value={filters.maxPrice}
                onChange={(e) => updateField('maxPrice', e.target.value)}
                placeholder="500"
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-600"
              />
            </div>
          </div>
        )}
      </form>
    </search>
  );
}
