# Contributing to RepoRadar

RepoRadar reads public GitHub profile and repository data through the unauthenticated REST API. Keep it public-data-only and avoid introducing tokens or private-data access.

## Local checks

```bash
npm run check
npm test
bash test_structure.sh
python -m http.server 4173
```

## Engineering guidelines

- Escape every API-derived string before inserting it into HTML.
- Keep API requests unauthenticated and public-repository-only.
- Preserve pagination and session caching to reduce duplicate API calls.
- Handle rate limits and missing users with clear status messages.
- Prevent stale scans from replacing a more recent username search.
- Respect reduced-motion preferences and keyboard interaction.

## Pull requests

Describe the affected API flow, data rendering, and tests performed.
