Status: ready-for-agent

## Problem Statement

The template currently serves HTTP directly. The deployment setup publishes the Express container on port 80, so there is no production TLS endpoint or certificate lifecycle. The developer also wants local development to use HTTPS so browser-facing behavior matches production.

## Solution

Use Nginx as the public TLS-terminating reverse proxy in Docker Compose for both production and local development. Nginx is the only service exposed on ports 80 and 443; it forwards requests to Express over the private Compose network using HTTP.

For production, use a real domain pointed at the VPS and Certbot with Let's Encrypt HTTP-01 validation. Persist certificates and automate renewal. Redirect ordinary HTTP traffic to HTTPS while allowing the ACME challenge path. For local development, use the same Nginx proxy behavior at `https://localhost` with a separate self-signed certificate. Keep local private keys out of version control and preserve source watching.

Ensure application-generated redirects do not downgrade HTTPS to HTTP. Apply HSTS only in production with a conservative initial policy; do not enforce it for subdomains or advertise preload until the domain and relevant subdomains have been verified.

## User Stories

1. As a website visitor, I want to use the production site over HTTPS, so that traffic between my browser and the VPS is encrypted.
2. As a website visitor, I want HTTP requests to redirect to HTTPS, so that I consistently use the secure canonical origin.
3. As a website visitor, I want ordinary HTTP-to-HTTPS redirection not to interfere with certificate validation, so that certificate renewal can complete.
4. As a website operator, I want to use a real domain pointed at my VPS, so that visitors can receive a browser-trusted production certificate.
5. As a website operator, I want production certificates to be issued and renewed automatically, so that HTTPS remains available without manual recurring steps.
6. As a website operator, I want certificate data to persist across container replacement, so that routine deployments do not lose the production certificate.
7. As a website operator, I want only Nginx exposed publicly, so that the Express listener cannot be reached directly from the internet.
8. As a website maintainer, I want Express to continue using HTTP on the private Compose network, so that TLS configuration and private keys remain outside the application process.
9. As a website visitor, I want canonical URL redirects to preserve HTTPS, so that URL normalization never sends my browser back to HTTP.
10. As a website operator, I want HSTS to be enabled only in production, so that local development does not create persistent browser transport policy.
11. As a website operator, I want the initial HSTS policy to avoid subdomain enforcement and preload, so that unverified subdomains are not accidentally made inaccessible.
12. As a developer, I want to reach the local site at `https://localhost`, so that I can test secure browser-facing behavior during development.
13. As a developer, I want local development to use the same Nginx proxy behavior as production, so that routing and HTTPS redirects are exercised before deployment.
14. As a developer, I want local HTTPS to use a separate self-signed certificate, so that the production certificate is never used for local development.
15. As a developer, I want local certificate keys to remain untracked, so that private key material is not committed to the repository.
16. As a developer, I want source watching and the normal edit/reload workflow to continue working, so that local HTTPS does not make development cumbersome.
17. As a maintainer, I want deployment instructions to explain domain, DNS, firewall, certificate, and renewal prerequisites, so that a new VPS can be configured reliably.
18. As a maintainer, I want development instructions to explain how to create and use the local certificate, so that contributors can start the HTTPS setup without obtaining a public certificate.
19. As a maintainer, I want tests to cover externally observable redirect and HSTS behavior, so that HTTPS-related application behavior does not regress.

## Implementation Decisions

- Nginx terminates public TLS and forwards plain HTTP to Express on a private Compose network. The Node HTTP listener remains in place.
- Nginx is the only service published on production ports 80 and 443. The Express service has no public port mapping.
- Production uses a real DNS name and Certbot with Let's Encrypt HTTP-01 validation. Certificate storage is persistent and shared with Nginx; renewal is automated.
- Production requests on port 80 redirect to HTTPS except for the ACME challenge path.
- Local development runs the application and Nginx through Compose, using the same proxy behavior and the `localhost` hostname. Source watching remains available.
- Local HTTPS uses a self-signed certificate separate from production certificates. Its private key is not committed.
- Application URL normalization must preserve the HTTPS scheme for externally visible redirects.
- HSTS is production-only at first. The initial policy does not include subdomains or preload; any later expansion requires confirming the selected domain and all relevant subdomains support HTTPS.
- Nginx/Compose behavior and Express behavior are verified at their appropriate boundaries; the application does not implement TLS itself.

## Testing Decisions

- Tests should assert externally observable behavior rather than internal implementation details.
- Use the existing Express integration-test seam with Supertest to verify URL-normalization redirects and HSTS behavior under the relevant environment settings.
- Validate the Compose configuration and run a local HTTPS smoke test that checks `https://localhost`, the HTTP-to-HTTPS redirect, and successful proxying to Express.
- Keep ordinary tests independent of public DNS and Let's Encrypt. Once the real domain and VPS are available, perform acceptance checks for initial certificate issuance, renewal, and the HTTP-01 exception.
- Prior art: the repository uses Node's test runner for unit tests and Supertest for Express HTTP integration tests.

## Out of Scope

- Adding TLS handling or certificate loading to the Express process.
- Using Caddy or a managed hosting platform instead of the selected Nginx-on-VPS setup.
- Obtaining a domain or provisioning the VPS on the user's behalf.
- Making the local self-signed certificate publicly trusted or configuring LAN access.
- Enabling HSTS preload or subdomain enforcement before the domain and all relevant subdomains are verified.

## Further Notes

- The public domain has not yet been selected. Examples should use a placeholder and explain the required DNS records and inbound ports.
- The production certificate and local self-signed certificate must remain separate.
- The current application URL-normalization behavior uses an HTTP origin; the HTTPS setup must address this before production use.
