# 01: Adding HTTPS for local development

**What to build:** Developers can run the website behind Nginx in Compose and use `https://localhost` with the same proxy behavior planned for production, while continuing to make code changes with automatic reloads.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] The documented local Compose workflow serves the website at `https://localhost`; Nginx handles TLS and Express remains reachable only over the private Compose network.
- [ ] Local HTTP requests redirect to HTTPS, and URL-normalization redirects preserve the HTTPS origin.
- [ ] The local self-signed certificate is separate from production certificates, and its private key is not committed.
- [ ] HSTS is not applied in local development.
- [ ] Source changes continue to trigger the normal development reload behavior.
- [ ] Existing integration tests cover externally observable redirect behavior, and Compose validation plus a local HTTPS smoke test verify the complete path.
