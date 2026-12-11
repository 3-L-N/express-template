# Glossary

Contains the domain language for operating the website

## Pages

**Static page**: Pages rendered in the build step before the server starts. `.ejs` and `.md` are rendered into `.html`

**Public page**: A static page that can be requested without an access check. Public HTML pages served extensionless - `/about` will return `aboout.html

**Private page**: A static page that is available only through an explicitly access-controlled route.

**URL origin**: The scheme and host portion of a URL, such as `https://website.com`.

**URL path**: The normalized, extensionless path used to request a page, excluding the origin and query string. For a private page, this is its access-controlled route path rather than its generated file path.
