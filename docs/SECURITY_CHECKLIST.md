# Check 6 security checklist

| Control | Evidence or finding |
| --- | --- |
| Credential storage | PostgreSQL stores bcrypt hashes. Registration and profile response tests check that hashes are omitted. |
| JWT | Bearer tokens expire after 30 minutes. The API pins HS256 and rejects missing, expired, and invalid tokens. A token issued by one API instance works on a second with the same signing secret. |
| Roles and ownership | API tests check 401, 403 and ownership 404, including administrator booking and key routes. Router guards and role-based navigation cover the UI. |
| Input validation | Whitelisted DTOs reject unknown fields, invalid statuses and list limits. Prisma handles query parameters. |
| CORS and secrets | CORS tests check allowed and disallowed origins. Runtime hosts, passwords and signing secrets use environment variables. Secret-bearing environment files are ignored by Git. |
| Browser credentials | The token is held in memory and cleared on sign-out or reload. In-page scripts could still send authenticated requests. Stolen bearer tokens can be replayed until expiry. |
| Authentication throttling | Open. No account or IP throttling is implemented. |
| Transport and response headers | Open for deployment. Test services use loopback HTTP. HTTPS and browser security headers require verification in the deployment environment. |
| Dependency audit | Open. The production scan reported zero frontend findings and five high-severity entries in the backend Prisma dependency chain. The full frontend dependency install reported six moderate entries. |

Checklist based on SRS 07.1. The course's standalone week 9 checklist was unavailable in the repository.
