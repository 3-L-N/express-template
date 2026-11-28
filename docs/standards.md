# Code Conventions

- Use ECMAScript modules (`import`/`export`), not CommonJS.
- Do not use anonymous functions except as callbacks in test `describe`/`it` sections.
- Use `async`/`await` instead of `.then()`/`.catch()` chains.
- Document exported functions and nontrivial internal functions with JSDoc.
- JSDoc should explain purpose or non-obvious behavior; include `@param`, `@returns`, `@throws`, and `@this` tags when applicable. Do not add comments that merely restate the function name or code.
