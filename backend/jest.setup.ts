import dotenv from "dotenv";

// Loaded via jest.config.js "setupFiles", which Jest guarantees runs
// BEFORE any test file (and anything it imports, like db.ts) executes.
// This forces tests to always use .env.test — a completely separate
// database from dev — so `npm test` can never delete real data again.
dotenv.config({ path: ".env.test", override: true });
