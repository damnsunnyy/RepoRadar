# Security policy

Report vulnerabilities privately to **shubham.meghani.work@gmail.com**. Do not include credentials or private repository data.

RepoRadar uses GitHub's unauthenticated public REST API. It must not request private repository information, ask visitors for personal access tokens, or send profile data to a separate backend.

All API-derived text inserted through `innerHTML` must pass through `escapeHtml`. Keep external links restricted to GitHub-provided repository/profile URLs and retain `rel="noreferrer"` for new tabs.
