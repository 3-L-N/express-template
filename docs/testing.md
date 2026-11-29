# Testing

- Tests use Node's test runner with `describe`, `it`, `beforeEach`, and `afterEach` from `node:test`.
- Use arrow-function callbacks for test `describe`, `it`, `beforeEach`, and `afterEach` blocks.
- Use Supertest for integration tests that exercise HTTP behavior.
- Put tests that use Express over HTTP in `website/test/integration/`. Keep `website/test/unit/` for isolated module behavior.
- Add or update tests when changing behavior.
- Run the full test suite with `npm test`.
- The project targets 100% test coverage.
