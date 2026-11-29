# Express.js Website Template

A Minimal Express website that is easy to add to, especialy when making a new project.

## Features

### Optimised Front end

- Build static and dynamic pages with reusable parts (EJS)
- Minified HTML, CSS, and JavaScript output and compression
- Pages load very quickly with HTML, CSS, and minimal Javascript and work nearly everywhere

### Easy development

- Automaticly reload when you make changes (nodemon)
- Find and fix code, spelling and style issues before commiting changes (ESLint, Prettier, husky, and more)
- Log visited pages (morgan)
- Existing unit and intergration tests with mandatory coverage requirements make sure changes dont silently break things

### AI Agent Compatability

This project has been set up so AI can understand it and make good code at a lower cost:

- Short [AGENTS.md file](AGENTS.md) linking to coding standards to reduce context window use
- [GLOSSARY.md file](GLOSSARY.md) to get AI to use and understand language unique to your project
- Tools I found usefull [from here](https://github.com/mattpocock/skills), including:
  - `/grill-with-docs` Find out exactly what to create from a vauge prompt
  - `/implement` to create code using Test Driven Development, and review it once completed
  - `/improve-codebase-architecture` to suggest improvments

## Set up development environment

In VS Code, install the recommended extensions, including `Dev Containers` and reopen this folder in its container, or if you use another editor:

install Node.js 26 and npm.

1. Install extensions for ESLint and Prettier and set them up to automatically show errors and format code.

2. Install dependencies. This first requires Node 26 and npm:

   ```sh
   npm ci
   ```

3. Copy `.env.example` to `website/.env` and then modify it if you need to

4. Start in development mode so that it will restart once you change files.

   ```sh
   npm run dev
   ```

Once changs are made, you can check them:

```sh
npm run lint
npm test
```

## Set up deployment

This requires you to install Docker to your machine. It is used to quickly install dependencies and works on any platform

1. Set `HOST=0.0.0.0`, `PORT=80`, and `DOMAIN` in `website/.env` for the deployed host.

2. Copy `.env.example` to `website/.env` and use the following values

   ```bash
   PORT=80
   HOST=0.0.0.0
   NODE_ENV=production

   # If you do not have a domain, use 'localhost' instead
   DOMAIN=yourwebsitehere.com

   ```

3. Build and run it

   ```sh
   docker compose up --build
   ```
