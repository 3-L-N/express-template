# JavaScript Code Conventions

- Use ECMAScript, not CommonJS.
- Use named functions for nested callbacks.
- Use `async`/`await`, not `.then()`/`.catch()` chains.
- Document exported functions and nontrivial internal functions with JSDoc.
- Enviroment constants must be stored in `.env`. Constants repeated across multilpe modules must be stored in `constants.mjs`.
- [Follow the rules for testing](testing.md)
