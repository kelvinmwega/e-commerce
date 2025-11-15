export default {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests/e2e'],
  testMatch: ['**/*.test.ts'],
  moduleFileExtensions: ['ts', 'js', 'json'],
  extensionsToTreatAsEsm: ['.ts'],
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1'
  },
  transform: {
    '^.+\\.ts$': [
      'ts-jest',
      {
        useESM: true,
        isolatedModules: true,
        tsconfig: {
          esModuleInterop: true,
          allowSyntheticDefaultImports: true,
          moduleResolution: 'node',
          module: 'esnext',
          target: 'ES2021',
          lib: ['ES2021'],
          skipLibCheck: true,
          resolveJsonModule: true,
          types: ['jest', 'node']
        }
      }
    ]
  },
  collectCoverageFrom: ['tests/e2e/**/*.ts', '!tests/e2e/**/*.test.ts'],
  coverageDirectory: 'coverage/e2e',
  testTimeout: 30000, // 30 seconds for API calls
  verbose: true,
  bail: true // Stop on first test failure
};
