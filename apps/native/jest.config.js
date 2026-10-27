/** @type {import('jest').Config} */
module.exports = {
  roots: ["<rootDir>"],
  // Product sources are TypeScript-only. JS remains available here because Jest
  // and third-party packages legitimately use it, never as a sibling source.
  testMatch: ["**/__tests__/**/*.test.(ts|tsx)"],
  testPathIgnorePatterns: ["\\.render\\.test\\.tsx$"],
  moduleFileExtensions: ["ts", "tsx", "js", "jsx", "json", "node"],
  testEnvironment: "node",
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/$1",
    "^@pickup/api/(.*)$": "<rootDir>/../../packages/api/src/$1",
    "^expo-crypto$": "<rootDir>/__tests__/mocks/expo-crypto.ts",
  },
  transform: {
    "^.+\\.tsx?$": ["ts-jest", { useESM: false, tsconfig: { module: "commonjs", esModuleInterop: true } }],
  },
  collectCoverageFrom: ["**/*.{ts,tsx}", "!**/__tests__/**", "!**/node_modules/**"],
};
