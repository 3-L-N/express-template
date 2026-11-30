# 02: Enabling production HTTPS with managed certificates

**What to build:** A public VPS serves the website over HTTPS through Nginx, while visitors using HTTP are redirected to the secure origin and production certificates renew without manual recurring steps.

**Blocked by:** 01: Adding HTTPS for local development.

**Status:** ready-for-agent

- [ ] Deployment instructions explain the real-domain DNS setup and the need for public inbound ports 80 and 443.
- [ ] Nginx is the only service published on production ports 80 and 443; Express remains private on the Compose network and continues to use HTTP.
- [ ] Certbot obtains a browser-trusted Let's Encrypt certificate through HTTP-01 validation.
- [ ] The ACME challenge path remains available on port 80, while ordinary HTTP requests redirect to HTTPS.
- [ ] Certificate data persists across container replacement, and renewal is automated.
- [ ] HSTS is enabled only in production with a conservative initial policy that does not enforce subdomain HTTPS or advertise preload.
- [ ] Deployment documentation explains certificate renewal and keeps local development certificate material separate.
- [ ] Production acceptance checks cover initial issuance and renewal with the configured domain, without making the ordinary automated test suite depend on external DNS or Let's Encrypt.
