# Express.js Website Template

A Minimal Express website that is easy to add to, especialy when making a new project.

## Features

- Automaticlly build static and dynamic pages with reusable parts (EJS) and minify them
- Pages load very quickly with minimal Javascript and work (nearly) everywhere
- nginx allows for HTTPS with custom domains, redirects from HTTP and compressing traffic
- TODO: Save data in PostgreSQL

## Development featuers

- Automaticly reload when you make changes (nodemon)
- Enforced code style and linting with ESLint, Prettier and Husky
- Short [AGENTS.md file](AGENTS.md) linking to coding standards and project language to reduce context window use
- VSCode; install recommended extensions, including `Dev Containers` and reopen this folder in its dev container.

```sh
# Run webssite in development mode
npm run dev
```

## Set up deployment

Deploying requires Docker to be installed

1. Foward the ports 80 and 443 on your router
2. Set up enviroment variables and secrets:
   - in `.env`, change 'DOMAIN` to your website name if you have one
   - Put your private key in `nginx/privkey.pem` and your public key in `nginx/fullchain.pem`. These are used for TLS (HTTPS)
3. Run the server
   ```sh
   docker compose up -d --build
   ```
