# JavaScript Code Conventions

- Use ES6, not CommonJS.
- Use named functions for nested callbacks. For trivial nested callbacks, use arrow functions
- Use default function paramaters when appropriate
- Use `async`/`await`, not `.then()`/`.catch()` chains.
- Document exported functions and nontrivial internal functions with JSDoc.
- Enviroment constants must be stored in `.env`. Constants repeated across multilpe modules must be stored in `constants.mjs`.
- [Follow the rules for testing](testing.md)
