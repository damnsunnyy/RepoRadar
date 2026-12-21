import test from "node:test";
import assert from "node:assert/strict";
import {
  escapeHtml,
  filterAndSortRepositories,
  formatCompact,
  formatMonthYear,
  getLanguageTotals,
  getRepositoryStats,
  getTopRepositories,
  languageColor,
} from "./repo-utils.js";

const repositories = [
  { name: "alpha", description: "A JavaScript tool", language: "JavaScript", stargazers_count: 2, forks_count: 1, size: 30, created_at: "2024-01-01", updated_at: "2025-01-01" },
  { name: "beta", description: "A Python API", language: "Python", stargazers_count: 10, forks_count: 3, size: 400, created_at: "2023-01-01", updated_at: "2024-01-01" },
  { name: "gamma", description: "Another JS utility", language: "JavaScript", stargazers_count: 5, forks_count: 2, size: 90, created_at: "2022-01-01", updated_at: "2026-01-01" },
];

test("escapes HTML-sensitive characters", () => {
  assert.equal(escapeHtml('<img src="x" onerror="x">'), "&lt;img src=&quot;x&quot; onerror=&quot;x&quot;&gt;");
  assert.equal(escapeHtml("O'Reilly & Co"), "O&#39;Reilly &amp; Co");
});

test("search and language filters compose", () => {
  assert.deepEqual(filterAndSortRepositories(repositories, { query: "utility", language: "JavaScript" }).map((repo) => repo.name), ["gamma"]);
  assert.deepEqual(filterAndSortRepositories(repositories, { query: "API" }).map((repo) => repo.name), ["beta"]);
});

test("repository sorting supports stars, update time, creation time, and name", () => {
  assert.deepEqual(filterAndSortRepositories(repositories, { sort: "stars" }).map((repo) => repo.name), ["beta", "gamma", "alpha"]);
  assert.deepEqual(filterAndSortRepositories(repositories, { sort: "updated" }).map((repo) => repo.name), ["gamma", "alpha", "beta"]);
  assert.deepEqual(filterAndSortRepositories(repositories, { sort: "created" }).map((repo) => repo.name), ["alpha", "beta", "gamma"]);
  assert.deepEqual(filterAndSortRepositories(repositories, { sort: "name" }).map((repo) => repo.name), ["alpha", "beta", "gamma"]);
  assert.deepEqual(filterAndSortRepositories(repositories, { sort: "forks" }).map((repo) => repo.name), ["beta", "gamma", "alpha"]);
  assert.deepEqual(filterAndSortRepositories(repositories, { sort: "size" }).map((repo) => repo.name), ["beta", "gamma", "alpha"]);
});

test("language totals ignore null languages and sort by count", () => {
  assert.deepEqual(getLanguageTotals([...repositories, { language: null }]), [["JavaScript", 2], ["Python", 1]]);
});

test("aggregate statistics sum stars and forks and count distinct languages", () => {
  assert.deepEqual(getRepositoryStats(repositories), { repositoryCount: 3, stars: 17, forks: 6, languageCount: 2 });
});

test("top repository selection does not mutate the original array", () => {
  assert.deepEqual(getTopRepositories(repositories, 2).map((repo) => repo.name), ["beta", "gamma"]);
  assert.equal(repositories[0].name, "alpha");
});

test("formatters handle compact numbers and invalid dates", () => {
  assert.equal(formatCompact(0), "0");
  assert.equal(formatMonthYear("not-a-date"), "Unknown date");
  assert.equal(typeof formatMonthYear("2025-01-01"), "string");
});

test("language colors are deterministic and valid hex colors", () => {
  assert.equal(languageColor("JavaScript"), "#f0db4f");
  assert.match(languageColor("Unlisted language"), /^#[0-9a-f]{6}$/i);
  assert.equal(languageColor("Unlisted language"), languageColor("Unlisted language"));
});
