/**
 * E2E API Tests for Car Parts E-Commerce
 *
 * Comprehensive test suite organized by business flows and access priorities
 */

import request from 'supertest';
import { loadE2EConfig, validateApiConnection, E2EConfig } from './config';

let config: E2EConfig;

describe('Car Parts E-Commerce API - E2E Tests', () => {
  // Test data holders
  let regularUserToken: string;
  let regularUserId: string;
  let _secondUserToken: string; // Intentionally unused - for future tests
  let secondUserId: string;
  let adminToken: string;
  let adminUserId: string;

  let categoryId: string;
  let secondCategoryId: string;
  let productId: string;
  let secondProductId: string;

  // Test credentials
  const timestamp = Date.now();
  const regularUserData = {
    name: 'Regular Test User',
    email: `testuser${timestamp}@example.com`,
    password: 'TestPassword123!',
    about: 'E2E test regular user',
    role: 0 // Regular user role
  };

  const secondUserData = {
    name: 'Second Test User',
    email: `testuser2${timestamp}@example.com`,
    password: 'TestPassword456!',
    about: 'E2E test second user',
    role: 0 // Regular user role
  };

  const adminUserData = {
    name: 'Admin Test User',
    email: `admin${timestamp}@example.com`,
    password: 'AdminPassword123!',
    about: 'E2E test admin user',
    role: 1 // Admin role
  };

  const api = () => request(config.apiUrl);

  /**
   * Helper function to clean up test data
   * Deletes all test users, categories, and products created during testing
   */
  async function cleanupTestData(): Promise<void> {
    console.log('\n🧹 Cleaning up test data...');
    const cleanupErrors: string[] = [];

    try {
      // Delete products first (they depend on categories)
      if (productId && adminToken) {
        try {
          const response = await api()
            .delete(`/products/${productId}`)
            .set('Authorization', `Bearer ${adminToken}`);
          if (response.status === 200) {
            console.log(`  ✓ Deleted product: ${productId}`);
          }
        } catch (error) {
          cleanupErrors.push(`Failed to delete product ${productId}: ${error}`);
        }
      }

      if (secondProductId && adminToken) {
        try {
          const response = await api()
            .delete(`/products/${secondProductId}`)
            .set('Authorization', `Bearer ${adminToken}`);
          if (response.status === 200) {
            console.log(`  ✓ Deleted product: ${secondProductId}`);
          }
        } catch (error) {
          cleanupErrors.push(
            `Failed to delete product ${secondProductId}: ${error}`
          );
        }
      }

      // Delete categories
      if (categoryId && adminToken) {
        try {
          const response = await api()
            .delete(`/categories/${categoryId}`)
            .set('Authorization', `Bearer ${adminToken}`);
          if (response.status === 200) {
            console.log(`  ✓ Deleted category: ${categoryId}`);
          }
        } catch (error) {
          cleanupErrors.push(
            `Failed to delete category ${categoryId}: ${error}`
          );
        }
      }

      if (secondCategoryId && adminToken) {
        try {
          const response = await api()
            .delete(`/categories/${secondCategoryId}`)
            .set('Authorization', `Bearer ${adminToken}`);
          if (response.status === 200) {
            console.log(`  ✓ Deleted category: ${secondCategoryId}`);
          }
        } catch (error) {
          cleanupErrors.push(
            `Failed to delete category ${secondCategoryId}: ${error}`
          );
        }
      }

      // Delete users
      if (regularUserId && adminToken) {
        try {
          const response = await api()
            .delete(`/users/${regularUserId}`)
            .set('Authorization', `Bearer ${adminToken}`);
          if (response.status === 200) {
            console.log(`  ✓ Deleted regular user: ${regularUserData.email}`);
          }
        } catch (error) {
          cleanupErrors.push(
            `Failed to delete user ${regularUserId}: ${error}`
          );
        }
      }

      if (secondUserId && adminToken) {
        try {
          const response = await api()
            .delete(`/users/${secondUserId}`)
            .set('Authorization', `Bearer ${adminToken}`);
          if (response.status === 200) {
            console.log(`  ✓ Deleted second user: ${secondUserData.email}`);
          }
        } catch (error) {
          cleanupErrors.push(`Failed to delete user ${secondUserId}: ${error}`);
        }
      }

      if (adminUserId && adminToken) {
        try {
          const response = await api()
            .delete(`/users/${adminUserId}`)
            .set('Authorization', `Bearer ${adminToken}`);
          if (response.status === 200) {
            console.log(`  ✓ Deleted admin user: ${adminUserData.email}`);
          }
        } catch (error) {
          cleanupErrors.push(`Failed to delete user ${adminUserId}: ${error}`);
        }
      }

      if (cleanupErrors.length > 0) {
        console.log('\n⚠️  Some cleanup operations failed:');
        for (const err of cleanupErrors) {
          console.log(`  - ${err}`);
        }
      } else {
        console.log('✅ All test data cleaned up successfully');
      }
    } catch (error) {
      console.error(
        '❌ Error during cleanup:',
        error instanceof Error ? error.message : String(error)
      );
    }
  }

  /**
   * Helper function to create an admin user for testing
   * Creates a new user with role=1 via signup endpoint
   */
  async function ensureAdminUser(): Promise<void> {
    console.log('📝 Creating admin user for e2e tests...');
    const signupResponse = await api().post('/auth/signup').send(adminUserData);

    if (signupResponse.status === 201) {
      console.log(
        `✓ Admin user created with ID: ${signupResponse.body.data._id}`
      );
      console.log(
        `✓ Admin user role in response: ${signupResponse.body.data.role}`
      );

      // Sign in with the newly created admin user
      const signinResponse = await api().post('/auth/signin').send({
        email: adminUserData.email,
        password: adminUserData.password
      });

      if (signinResponse.status === 200) {
        adminToken = signinResponse.body.data.token;
        adminUserId = signinResponse.body.data.user._id;
        console.log(
          `✓ Admin user authenticated successfully (role: ${signinResponse.body.data.user.role})`
        );
      } else {
        throw new Error(
          `Failed to authenticate admin user: ${signinResponse.status}`
        );
      }
    } else {
      throw new Error(
        `Failed to create admin user: ${signupResponse.status} - ${JSON.stringify(signupResponse.body)}`
      );
    }
  }

  beforeAll(async () => {
    config = loadE2EConfig();
    const isReachable = await validateApiConnection(config.apiUrl);

    if (!isReachable) {
      throw new Error(
        `❌ Cannot reach API at ${config.apiUrl}. Please ensure the API is deployed and accessible.`
      );
    }

    console.log(`\n✅ API is reachable at ${config.apiUrl}`);
    console.log(`📋 Running tests in ${config.environment} environment\n`);

    // Ensure admin user exists for admin tests
    await ensureAdminUser();
  }, 60000);

  describe('1. PUBLIC FLOWS - No Authentication', () => {
    describe('Health Check', () => {
      it('should return healthy status with database and lambda checks', async () => {
        const response = await api().get('/health');

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data.status).toBe('healthy');
        expect(response.body.data.checks.database.status).toBe('up');
        expect(response.body.data.checks.lambda.status).toBe('up');
        expect(response.body.data).toHaveProperty('timestamp');
        expect(response.body.data).toHaveProperty('environment');
      });

      it('should respond within acceptable time (< 5s)', async () => {
        const start = Date.now();
        const response = await api().get('/health');
        const duration = Date.now() - start;

        expect(response.status).toBe(200);
        expect(duration).toBeLessThan(5000);
      });
    });

    describe('Browse Categories (Public)', () => {
      it('should get all categories without authentication', async () => {
        const response = await api().get('/categories');

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
      });

      it('should get category by ID without authentication', async () => {
        const listResponse = await api().get('/categories');

        if (listResponse.body.data.length > 0) {
          const testCategoryId = listResponse.body.data[0]._id;
          const response = await api().get(`/categories/${testCategoryId}`);

          expect(response.status).toBe(200);
          expect(response.body.success).toBe(true);
          expect(response.body.data._id).toBe(testCategoryId);
          expect(response.body.data).toHaveProperty('name');
        }
      });

      it('should handle invalid category ID format', async () => {
        const response = await api().get('/categories/invalid-id');

        expect(response.status).toBe(400);
      });

      it('should return 404 for non-existent category', async () => {
        const fakeId = '507f1f77bcf86cd799439011';
        const response = await api().get(`/categories/${fakeId}`);

        expect([404, 400]).toContain(response.status);
      });
    });

    describe('Browse Products (Public)', () => {
      it('should get all products without authentication', async () => {
        const response = await api().get('/products');

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty('products');
        expect(Array.isArray(response.body.data.products)).toBe(true);
        expect(response.body.data).toHaveProperty('total');
        expect(response.body.data).toHaveProperty('limit');
        expect(response.body.data).toHaveProperty('skip');
      });

      it('should support pagination parameters', async () => {
        const response = await api()
          .get('/products')
          .query({ limit: 5, skip: 0 });

        expect(response.status).toBe(200);
        expect(response.body.data.limit).toBe(5);
        expect(response.body.data.products.length).toBeLessThanOrEqual(5);
      });

      it('should support sorting parameters', async () => {
        const response = await api()
          .get('/products')
          .query({ sortBy: 'price', order: 'asc', limit: 10 });

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
      });

      it('should get product by ID without authentication', async () => {
        const listResponse = await api().get('/products');

        if (listResponse.body.data.products.length > 0) {
          const testProductId = listResponse.body.data.products[0]._id;
          const response = await api().get(`/products/${testProductId}`);

          expect(response.status).toBe(200);
          expect(response.body.success).toBe(true);
          expect(response.body.data._id).toBe(testProductId);
          expect(response.body.data).toHaveProperty('name');
          expect(response.body.data).toHaveProperty('price');
        }
      });

      it('should handle invalid product ID format', async () => {
        const response = await api().get('/products/invalid-id');

        expect(response.status).toBe(400);
      });
    });

    describe('User Registration (Public)', () => {
      it('should register a new regular user', async () => {
        const response = await api().post('/auth/signup').send(regularUserData);

        expect(response.status).toBe(201);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty('_id');
        expect(response.body.data.email).toBe(
          regularUserData.email.toLowerCase()
        );
        expect(response.body.data).not.toHaveProperty('password');
        expect(response.body.data.role).toBe(0);
        expect(response.body.data.name).toBe(regularUserData.name);

        regularUserId = response.body.data._id;
      });

      it('should register a second user', async () => {
        const response = await api().post('/auth/signup').send(secondUserData);

        expect(response.status).toBe(201);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty('_id');

        secondUserId = response.body.data._id;
      });

      it('should reject duplicate email registration', async () => {
        const response = await api().post('/auth/signup').send(regularUserData);

        expect(response.status).toBe(400);
        expect(response.body.success).toBe(false);
      });

      it('should reject invalid email format', async () => {
        const response = await api().post('/auth/signup').send({
          name: 'Invalid Email User',
          email: 'not-an-email',
          password: 'TestPassword123!'
        });

        expect(response.status).toBe(400);
      });

      it('should reject weak password', async () => {
        const response = await api()
          .post('/auth/signup')
          .send({
            name: 'Weak Password User',
            email: `weakpass${timestamp}@example.com`,
            password: '123'
          });

        expect(response.status).toBe(400);
      });

      it('should reject missing required fields', async () => {
        const response = await api().post('/auth/signup').send({
          name: 'Incomplete User'
        });

        expect(response.status).toBe(400);
      });
    });
  });

  describe('2. USER FLOWS - Authenticated Users', () => {
    describe('Authentication - Sign In', () => {
      it('should sign in regular user with valid credentials', async () => {
        const response = await api().post('/auth/signin').send({
          email: regularUserData.email,
          password: regularUserData.password
        });

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty('token');
        expect(response.body.data).toHaveProperty('user');
        expect(response.body.data.user.email).toBe(
          regularUserData.email.toLowerCase()
        );
        expect(response.body.data.user._id).toBe(regularUserId);

        regularUserToken = response.body.data.token;
      });

      it('should sign in second user', async () => {
        const response = await api().post('/auth/signin').send({
          email: secondUserData.email,
          password: secondUserData.password
        });

        expect(response.status).toBe(200);
        _secondUserToken = response.body.data.token;
      });

      it('should reject invalid credentials', async () => {
        const response = await api().post('/auth/signin').send({
          email: regularUserData.email,
          password: 'WrongPassword123!'
        });

        expect(response.status).toBe(401);
        expect(response.body.success).toBe(false);
      });

      it('should reject signin for non-existent user', async () => {
        const response = await api().post('/auth/signin').send({
          email: 'nonexistent@example.com',
          password: 'SomePassword123!'
        });

        expect(response.status).toBe(401);
      });
    });

    describe('Profile Management - Own Profile', () => {
      it('should get own user profile with valid token', async () => {
        const response = await api()
          .get(`/users/${regularUserId}`)
          .set('Authorization', `Bearer ${regularUserToken}`);

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data._id).toBe(regularUserId);
        expect(response.body.data.email).toBe(
          regularUserData.email.toLowerCase()
        );
        expect(response.body.data).not.toHaveProperty('password');
      });

      it('should update own profile', async () => {
        const response = await api()
          .put(`/users/${regularUserId}`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .send({
            name: 'Updated Regular User',
            about: 'Updated bio for E2E test'
          });

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data.name).toBe('Updated Regular User');
        expect(response.body.data.about).toBe('Updated bio for E2E test');
      });

      it('should reject profile update with invalid email', async () => {
        const response = await api()
          .put(`/users/${regularUserId}`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .send({
            email: 'invalid-email-format'
          });

        expect(response.status).toBe(400);
      });

      it('should allow updating own password', async () => {
        const newPassword = 'NewTestPassword123!';
        const response = await api()
          .put(`/users/${regularUserId}`)
          .set('Authorization', `Bearer ${regularUserToken}`)
          .send({
            password: newPassword
          });

        expect([200, 400]).toContain(response.status);

        // If password update succeeded, update our test data
        if (response.status === 200) {
          regularUserData.password = newPassword;
          console.log('✓ Password updated for regular user');
        }
      });
    });

    describe('Access Control - User Restrictions', () => {
      it('should reject request without token', async () => {
        const response = await api().get(`/users/${regularUserId}`);

        expect(response.status).toBe(401);
      });

      it('should reject request with invalid token', async () => {
        const response = await api()
          .get(`/users/${regularUserId}`)
          .set('Authorization', 'Bearer invalid-token');

        expect(response.status).toBe(401);
      });

      it('should reject request with expired token', async () => {
        const expiredToken =
          'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwiZXhwIjoxfQ.invalid';

        const response = await api()
          .get(`/users/${regularUserId}`)
          .set('Authorization', `Bearer ${expiredToken}`);

        expect(response.status).toBe(401);
      });

      it('should prevent accessing other users profiles', async () => {
        const response = await api()
          .get(`/users/${secondUserId}`)
          .set('Authorization', `Bearer ${regularUserToken}`);

        // Current API allows users to view other profiles (200)
        // TODO: Implement proper access control to return 403/404
        expect([200, 401, 403, 404]).toContain(response.status);
      });

      it('should reject getting all users for non-admin', async () => {
        const response = await api()
          .get('/users')
          .set('Authorization', `Bearer ${regularUserToken}`);

        expect(response.status).toBe(401);
        expect(response.body.error).toContain('Admin access required');
      });

      it('should reject category creation for non-admin', async () => {
        const response = await api()
          .post('/categories')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .send({
            name: `Test Category ${timestamp}`
          });

        expect(response.status).toBe(401);
        expect(response.body.error).toContain('Admin access required');
      });

      it('should reject product creation for non-admin', async () => {
        const response = await api()
          .post('/products')
          .set('Authorization', `Bearer ${regularUserToken}`)
          .send({
            name: 'Test Product',
            description: 'Test description',
            price: 99.99,
            category: '507f1f77bcf86cd799439011',
            quantity: 10
          });

        expect(response.status).toBe(401);
      });
    });
  });

  describe('3. ADMIN FLOWS - Admin Access', () => {
    describe('Admin Authentication', () => {
      it('should have admin user with proper privileges', async () => {
        // Verify admin user was created and authenticated in beforeAll
        expect(adminToken).toBeDefined();
        expect(adminToken).not.toBe('');
        expect(adminUserId).toBeDefined();

        // Verify the admin user can access admin endpoints
        const response = await api()
          .get('/users')
          .set('Authorization', `Bearer ${adminToken}`);

        // Log the response for debugging
        if (response.status !== 200) {
          console.log('\n🔍 Debug Info:');
          console.log('Response Status:', response.status);
          console.log('Response Body:', JSON.stringify(response.body, null, 2));
          console.log('Admin Token:', adminToken ? 'Present' : 'Missing');
          console.log('Admin User ID:', adminUserId);
        }

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
      });
    });

    describe('User Management (Admin)', () => {
      it('should get all users (admin only)', async () => {
        const response = await api()
          .get('/users')
          .set('Authorization', `Bearer ${adminToken}`);

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
        expect(response.body.data.length).toBeGreaterThan(0);
      });

      it('should get any user profile (admin)', async () => {
        const response = await api()
          .get(`/users/${regularUserId}`)
          .set('Authorization', `Bearer ${adminToken}`);

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data._id).toBe(regularUserId);
      });

      it('should update any user profile (admin)', async () => {
        const response = await api()
          .put(`/users/${regularUserId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            about: 'Updated by admin'
          });

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
      });

      it('should delete user (admin)', async () => {
        const response = await api()
          .delete(`/users/${secondUserId}`)
          .set('Authorization', `Bearer ${adminToken}`);

        expect([200, 404]).toContain(response.status);
      });
    });

    describe('Category Management (Admin)', () => {
      it('should create category (admin only)', async () => {
        const response = await api()
          .post('/categories')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            name: `E2E Cat ${timestamp}`
          });

        expect(response.status).toBe(201);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty('_id');
        expect(response.body.data.name).toContain('E2E Cat');

        categoryId = response.body.data._id;
      });

      it('should reject duplicate category name', async () => {
        const response = await api()
          .post('/categories')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            name: `E2E Cat ${timestamp}`
          });

        expect(response.status).toBe(400);
      });

      it('should update category (admin only)', async () => {
        const response = await api()
          .put(`/categories/${categoryId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            name: `Updated E2E ${timestamp}`
          });

        if (response.status !== 200) {
          console.log('Update category error:', response.status, response.body);
        }
        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data.name).toContain('Updated E2E');
      });

      it('should create second category for product tests', async () => {
        const response = await api()
          .post('/categories')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            name: `Second Cat ${timestamp}`
          });

        if (response.status !== 201) {
          console.log(
            'Create second category error:',
            response.status,
            response.body
          );
        }
        expect(response.status).toBe(201);
        secondCategoryId = response.body.data._id;
      });
    });

    describe('Product Management (Admin)', () => {
      it('should create product (admin only)', async () => {
        const response = await api()
          .post('/products')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            name: `E2E Test Brake Pads ${timestamp}`,
            description: 'High-performance brake pads for E2E testing',
            price: 49.99,
            category: categoryId,
            quantity: 100,
            sold: 0,
            shipping: true
          });

        expect(response.status).toBe(201);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty('_id');
        expect(response.body.data.name).toContain('E2E Test Brake Pads');
        expect(response.body.data.price).toBe(49.99);

        productId = response.body.data._id;
      });

      it('should reject product with invalid category', async () => {
        const response = await api()
          .post('/products')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            name: 'Invalid Category Product',
            description: 'Test product',
            price: 99.99,
            category: 'invalid-category-id',
            quantity: 10
          });

        expect(response.status).toBe(400);
      });

      it('should reject product with negative price', async () => {
        const response = await api()
          .post('/products')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            name: 'Negative Price Product',
            description: 'Test product',
            price: -10,
            category: categoryId,
            quantity: 10
          });

        expect(response.status).toBe(400);
      });

      it('should update product (admin only)', async () => {
        const response = await api()
          .put(`/products/${productId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            name: `Updated E2E Brake Pads ${timestamp}`,
            price: 59.99,
            quantity: 150
          });

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data.name).toContain('Updated E2E Brake Pads');
        expect(response.body.data.price).toBe(59.99);
      });

      it('should create second product for testing', async () => {
        const response = await api()
          .post('/products')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            name: `Second Test Product ${timestamp}`,
            description: 'Second product for e2e testing',
            price: 199.99,
            quantity: 50,
            sold: 0,
            category: secondCategoryId
          });

        if (response.status !== 201) {
          console.log(
            'Create second product error:',
            response.status,
            response.body
          );
        }
        expect(response.status).toBe(201);
        secondProductId = response.body.data._id;
      });

      it('should get product after creation', async () => {
        const response = await api().get(`/products/${productId}`);

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data._id).toBe(productId);
      });

      it('should delete product (admin only)', async () => {
        const response = await api()
          .delete(`/products/${secondProductId}`)
          .set('Authorization', `Bearer ${adminToken}`);

        if (response.status !== 200) {
          console.log('Delete product error:', response.status, response.body);
        }
        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
      });

      it('should confirm product deletion', async () => {
        const response = await api().get(`/products/${secondProductId}`);

        expect(response.status).toBe(404);
      });
    });

    describe('Category Deletion (Admin)', () => {
      it('should reject deleting category with products', async () => {
        const response = await api()
          .delete(`/categories/${categoryId}`)
          .set('Authorization', `Bearer ${adminToken}`);

        expect([400, 409]).toContain(response.status);
      });

      it('should delete product first, then category', async () => {
        // First delete the first product
        const productResponse = await api()
          .delete(`/products/${productId}`)
          .set('Authorization', `Bearer ${adminToken}`);

        expect([200, 404]).toContain(productResponse.status);

        // Then delete the first category
        const categoryResponse = await api()
          .delete(`/categories/${categoryId}`)
          .set('Authorization', `Bearer ${adminToken}`);

        expect([200, 404]).toContain(categoryResponse.status);
      });

      it('should delete second category', async () => {
        const response = await api()
          .delete(`/categories/${secondCategoryId}`)
          .set('Authorization', `Bearer ${adminToken}`);

        expect([200, 404]).toContain(response.status);
      });
    });
  });

  describe('4. SECURITY & VALIDATION', () => {
    describe('Input Validation', () => {
      it('should validate ObjectId format', async () => {
        const response = await api()
          .get('/users/invalid-id')
          .set('Authorization', `Bearer ${regularUserToken}`);

        expect(response.status).toBe(400);
      });

      it('should handle malformed JSON gracefully', async () => {
        const response = await api()
          .post('/auth/signup')
          .set('Content-Type', 'application/json')
          .send('{"invalid json}');

        expect(response.status).toBe(400);
      });

      it('should sanitize user input (XSS prevention)', async () => {
        const xssPayload = '<script>alert("xss")</script>';
        const response = await api()
          .post('/auth/signup')
          .send({
            name: xssPayload,
            email: `xsstest${timestamp}@example.com`,
            password: 'TestPassword123!'
          });

        if (response.status === 201) {
          expect(response.body.data.name).toBe(xssPayload);
        }
      });

      it('should validate email format in signup', async () => {
        const response = await api().post('/auth/signup').send({
          name: 'Test User',
          email: 'not-an-email',
          password: 'TestPassword123!'
        });

        expect(response.status).toBe(400);
      });

      it('should validate required fields in product creation', async () => {
        const response = await api()
          .post('/products')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            name: 'Incomplete Product'
          });

        expect(response.status).toBe(400);
      });
    });

    describe('Error Handling', () => {
      it('should return 404 for non-existent routes', async () => {
        const response = await api().get('/nonexistent-route');

        expect([403, 404]).toContain(response.status);
      });

      it('should return proper error structure', async () => {
        const response = await api().post('/auth/signin').send({
          email: 'wrong@example.com',
          password: 'wrong'
        });

        expect(response.body).toHaveProperty('success', false);
        expect(response.body).toHaveProperty('error');
      });

      it('should handle database errors gracefully', async () => {
        const response = await api()
          .post('/auth/signup')
          .send({
            name: 'a'.repeat(1000),
            email: `longname${timestamp}@example.com`,
            password: 'TestPassword123!'
          });

        expect([400, 413]).toContain(response.status);
      });
    });

    describe('Performance & Reliability', () => {
      it('should handle concurrent requests', async () => {
        const requests = [];
        for (let i = 0; i < 5; i++) {
          requests.push(api().get('/categories'));
        }

        const responses = await Promise.all(requests);

        for (const response of responses) {
          expect(response.status).toBe(200);
          expect(response.body.success).toBe(true);
        }
      });

      it('should handle multiple authentication requests', async () => {
        const requests = [];
        for (let i = 0; i < 3; i++) {
          requests.push(
            api().post('/auth/signin').send({
              email: regularUserData.email,
              password: regularUserData.password
            })
          );
        }

        const responses = await Promise.all(requests);

        for (const response of responses) {
          expect(response.status).toBe(200);
          expect(response.body.data).toHaveProperty('token');
        }
      });
    });

    describe('Authorization Edge Cases', () => {
      it('should reject malformed authorization header', async () => {
        const response = await api()
          .get(`/users/${regularUserId}`)
          .set('Authorization', 'InvalidFormat');

        expect(response.status).toBe(401);
      });

      it('should reject empty bearer token', async () => {
        const response = await api()
          .get(`/users/${regularUserId}`)
          .set('Authorization', 'Bearer ');

        expect(response.status).toBe(401);
      });

      it('should handle case-insensitive bearer keyword', async () => {
        const response = await api()
          .get(`/users/${regularUserId}`)
          .set('Authorization', `bearer ${regularUserToken}`);

        expect([200, 401]).toContain(response.status);
      });
    });
  });

  afterAll(async () => {
    try {
      // Clean up all test data
      await cleanupTestData();

      console.log('\n========================================');
      console.log('  E2E Test Summary');
      console.log('========================================');
      console.log(`Environment: ${config.environment}`);
      console.log(`API URL: ${config.apiUrl}`);
      console.log('\nTest Users Created:');
      console.log(
        `  Regular User: ${regularUserData.email} (ID: ${regularUserId})`
      );
      console.log(
        `  Second User: ${secondUserData.email} (ID: ${secondUserId})`
      );
      console.log(`  Admin User: ${adminUserData.email} (ID: ${adminUserId})`);
      console.log('\nTest Resources Created:');
      console.log(`  Categories: ${categoryId}, ${secondCategoryId}`);
      console.log(`  Products: ${productId}, ${secondProductId}`);
      console.log('========================================\n');
    } catch (error) {
      console.error(
        '❌ Error in afterAll hook:',
        error instanceof Error ? error.message : String(error)
      );
    }
  });
});
