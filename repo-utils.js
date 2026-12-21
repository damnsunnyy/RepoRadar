const languageColors = {
  JavaScript: "#f0db4f", TypeScript: "#4b9ad6", Python: "#66a9d6",
  Java: "#e78c51", HTML: "#e77652", CSS: "#8769df", Go: "#75c9cf",
  Rust: "#d88b5a", JupyterNotebook: "#e8a35b", Shell: "#89b36d",
  Vue: "#62ba8b", Swift: "#ed8eaa", Kotlin: "#b995e5", Ruby: "#dd6e70",
  PHP: "#8e9de1",
};
const fallbackColors = ["#c2ef66", "#7cced6", "#ec9a68", "#c596d5", "#85b6ec", "#e2ca68", "#88ce8e"];

export function formatCompact(value) {
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 })
    .format(Number.isFinite(Number(value)) ? Number(value) : 0);
}

export function formatMonthYear(value, locale) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  return new Intl.DateTimeFormat(locale, { month: "short", year: "numeric" }).format(date);
}

export function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

export function languageColor(language) {
  if (languageColors[language]) return languageColors[language];
  const hash = [...String(language ?? "")].reduce((sum, character) => sum + character.charCodeAt(0), 0);
  return fallbackColors[hash % fallbackColors.length];
}

export function getLanguageTotals(repositories) {
  const totals = new Map();
  for (const repository of repositories) {
    if (repository.language) {
      totals.set(repository.language, (totals.get(repository.language) || 0) + 1);
    }
  }
  return [...totals].sort((left, right) => right[1] - left[1]);
}

export function getRepositoryStats(repositories) {
  const stars = repositories.reduce((sum, repository) => sum + (Number(repository.stargazers_count) || 0), 0);
  const forks = repositories.reduce((sum, repository) => sum + (Number(repository.forks_count) || 0), 0);
  const languages = new Set(repositories.map((repository) => repository.language).filter(Boolean));
  return {
    repositoryCount: repositories.length,
    stars,
    forks,
    languageCount: languages.size,
  };
}

export function filterAndSortRepositories(repositories, { query = "", language = "", sort = "stars" } = {}) {
  const normalizedQuery = String(query).trim().toLowerCase();
  const filtered = repositories.filter((repository) => {
    const matchesLanguage = !language || repository.language === language;
    const searchable = [repository.name, repository.description, repository.language]
      .map((value) => String(value ?? "").toLowerCase());
    return matchesLanguage && (!normalizedQuery || searchable.some((value) => value.includes(normalizedQuery)));
  });

  return filtered.sort((left, right) => {
    if (sort === "updated" || sort === "created") {
      const key = sort === "updated" ? "updated_at" : "created_at";
      return new Date(right[key]).getTime() - new Date(left[key]).getTime();
    }
    if (sort === "name") return String(left.name ?? "").localeCompare(String(right.name ?? ""));
    if (sort === "forks") return (Number(right.forks_count) || 0) - (Number(left.forks_count) || 0)
      || (Number(right.stargazers_count) || 0) - (Number(left.stargazers_count) || 0);
    if (sort === "size") return (Number(right.size) || 0) - (Number(left.size) || 0)
      || (Number(right.stargazers_count) || 0) - (Number(left.stargazers_count) || 0);
    return (Number(right.stargazers_count) || 0) - (Number(left.stargazers_count) || 0);
  });
}

export function getTopRepositories(repositories, limit = 12) {
  return [...repositories]
    .sort((left, right) => (Number(right.stargazers_count) || 0) - (Number(left.stargazers_count) || 0))
    .slice(0, Math.max(0, limit));
}
