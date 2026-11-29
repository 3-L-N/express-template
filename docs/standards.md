# Code Conventions

- Use ECMAScript, not CommonJS.
- In test files, use arrow-function callbacks for `describe`, `it`, `beforeEach`, and `afterEach`; use named functions for nested callbacks.
- Use `async`/`await`, not `.then()`/`.catch()` chains.
- Document exported functions and nontrivial internal functions with JSDoc.
