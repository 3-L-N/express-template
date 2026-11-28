# Project Layout

- `website/config/` contains server configuration and the static-site build.
- `website/config/index.mjs` is the server entry point.
- `website/routes.mjs` registers routes; `website/controllers/` handles route behavior.
- `website/test/unit/` and `website/test/intergration/` contain unit and integration tests.
- `website/views/public/` and `website/views/private/` are source directories built into `dist/public/` and `dist/private/`. The build renders `.ejs` files as `.html`.
- Public output is served by Express static middleware, including extensionless `.html` paths. Private output is served by controllers when appropriate.
- `website/views/dynamic/` contains EJS templates rendered by controllers with request-specific locals.
