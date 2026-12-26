/**
 * Jest configuration for the ESM backend.
 * Run with: npm test  (which passes --experimental-vm-modules).
 */
module.exports = {
  testEnvironment: "node",
  // Source files are native ESM; disable Babel transform entirely.
  transform: {},
  moduleFileExtensions: ["js", "json"],
  setupFiles: ["<rootDir>/tests/setupEnv.js"],
  testMatch: ["<rootDir>/tests/**/*.test.js"],
  clearMocks: true,
  testTimeout: 60000,
  verbose: true,
};
