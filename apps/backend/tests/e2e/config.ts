/**
 * E2E Test Configuration
 *
 * Handles environment detection and API URL resolution for e2e tests.
 * Supports both local execution and CI/CD pipelines.
 */

import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

export interface E2EConfig {
  apiUrl: string;
  environment: 'test' | 'prod' | 'local';
  timeout: number;
}

/**
 * Get API URL from Terraform outputs
 * @param environment - Target environment (test or prod)
 * @returns API Gateway URL
 */
function getApiUrlFromTerraform(environment: string): string | null {
  try {
    const deploymentDir = path.join(process.cwd(), 'deployment');

    // Check if deployment directory exists
    if (!fs.existsSync(deploymentDir)) {
      console.warn('⚠️  Deployment directory not found');
      return null;
    }

    // Initialize Terraform if needed
    const terraformDir = path.join(deploymentDir, '.terraform');
    if (!fs.existsSync(terraformDir)) {
      console.log('📦 Initializing Terraform...');
      execSync(
        `terraform init -backend-config="key=car-parts-${environment}.tfstate"`,
        {
          cwd: deploymentDir,
          stdio: 'pipe'
        }
      );
    }

    // Get API URL from Terraform output
    console.log(`🔍 Fetching API URL from Terraform (${environment})...`);
    const output = execSync('terraform output -raw api_gateway_url', {
      cwd: deploymentDir,
      encoding: 'utf-8',
      stdio: 'pipe'
    });

    const apiUrl = output.trim();

    if (!apiUrl || apiUrl === '') {
      throw new Error('Terraform output is empty');
    }

    console.log(`✓ API URL retrieved: ${apiUrl}`);
    return apiUrl;
  } catch (error) {
    console.warn(
      `⚠️  Failed to get API URL from Terraform: ${error instanceof Error ? error.message : String(error)}`
    );
    return null;
  }
}

/**
 * Detect environment from various sources
 */
function detectEnvironment(): 'test' | 'prod' | 'local' {
  // Explicit environment variable
  if (process.env.TEST_ENV) {
    return process.env.TEST_ENV as 'test' | 'prod' | 'local';
  }

  // CI environment
  if (process.env.CI) {
    // Check GitHub branch
    const branch = process.env.GITHUB_REF_NAME;
    if (branch === 'main') return 'prod';
    if (branch === 'develop') return 'test';
  }

  // Default to test
  return 'test';
}

/**
 * Load E2E test configuration
 *
 * Priority order:
 * 1. API_URL environment variable (explicit override)
 * 2. Terraform outputs (for deployed environments)
 * 3. Default test environment URL (fallback)
 */
export function loadE2EConfig(): E2EConfig {
  console.log('\n========================================');
  console.log('  E2E Test Configuration');
  console.log('========================================\n');

  const environment = detectEnvironment();
  console.log(`📍 Environment: ${environment}`);

  let apiUrl: string | null = null;

  // 1. Check for explicit API_URL override
  if (process.env.API_URL) {
    apiUrl = process.env.API_URL;
    console.log(`✓ Using API_URL from environment: ${apiUrl}`);
  }
  // 2. Try to get from Terraform outputs
  else {
    apiUrl = getApiUrlFromTerraform(environment);
  }

  // 3. Fallback to default test URL
  if (!apiUrl) {
    console.warn('⚠️  Could not determine API URL, using default test URL');
    apiUrl = 'https://mi5fsg3160.execute-api.us-east-1.amazonaws.com/test';
  }

  const config: E2EConfig = {
    apiUrl,
    environment,
    timeout: parseInt(process.env.TEST_TIMEOUT || '30000', 10)
  };

  console.log('\n📋 Configuration Summary:');
  console.log(`   API URL: ${config.apiUrl}`);
  console.log(`   Environment: ${config.environment}`);
  console.log(`   Timeout: ${config.timeout}ms`);
  console.log('========================================\n');

  return config;
}

/**
 * Validate that the API is reachable
 */
export async function validateApiConnection(apiUrl: string): Promise<boolean> {
  try {
    console.log(`🔌 Testing connection to ${apiUrl}/health...`);

    // Use dynamic import for supertest to avoid bundling issues
    const request = (await import('supertest')).default;

    const response = await request(apiUrl).get('/health').timeout(10000); // 10 second timeout

    if (response.status === 200) {
      console.log('✓ API is reachable\n');
      return true;
    }

    console.warn(`⚠️  API returned status ${response.status}\n`);
    return false;
  } catch (error) {
    console.error(
      `❌ Failed to connect to API: ${error instanceof Error ? error.message : String(error)}\n`
    );
    return false;
  }
}
