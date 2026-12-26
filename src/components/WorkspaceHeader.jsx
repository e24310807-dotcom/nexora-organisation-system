
import { Search } from "lucide-react";

export default function WorkspaceHeader({
  title,
  description,
  count,
  countLabel = "teams",
  searchLabel = "Search",
  searchPlaceholder = "Search...",
  searchValue,
  onSearchChange,
  filters = [],
  tabs = [],
  activeTab,
  onTabChange,
}) {
  return (
    <div className="workspace-header">
      <div className="workspace-header-top">
        <div className="workspace-header-copy">
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        <span className="workspace-header-count">{count} {countLabel}</span>
      </div>

      <div className="workspace-header-filters">
        <label className="workspace-header-field workspace-header-search-field">
          <span>{searchLabel}</span>
          <div className="workspace-header-search">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              placeholder={searchPlaceholder}
            value={searchValue}
              onChange={(event) => onSearchChange?.(event.target.value)}
              aria-label={searchLabel}
            />
          </div>
        </label>

        {filters.map((filter) => (
          <label className="workspace-header-field" key={filter.id}>
            <span>{filter.label}</span>
            <select
              value={filter.value}
              onChange={(event) => filter.onChange?.(event.target.value)}
              aria-label={filter.label}
            >
              {filter.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>

      {tabs.length > 0 && (
        <div className="workspace-header-tabs" role="tablist" aria-label={`${title} views`}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`workspace-header-tab${activeTab === tab.id ? " is-active" : ""}`}
              onClick={() => onTabChange?.(tab.id)}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && <span>{tab.count}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
