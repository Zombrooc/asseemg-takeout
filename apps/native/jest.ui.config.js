/** @type {import('jest').Config} */
module.exports = {
  preset: "jest-expo",
  roots: ["<rootDir>"],
  testMatch: ["**/__tests__/**/*.render.test.tsx"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/$1",
    "^@pickup/api/(.*)$": "<rootDir>/../../packages/api/src/$1",
  },
};
