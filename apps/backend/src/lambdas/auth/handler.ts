import {
  APIGatewayProxyEvent,
  APIGatewayProxyResult,
  Context
} from 'aws-lambda';
import middy from '@middy/core';
import httpJsonBodyParser from '@middy/http-json-body-parser';
import httpErrorHandler from '@middy/http-error-handler';
import { z } from 'zod';
import { OAuth2Client } from 'google-auth-library';

import { getMongoClient } from '@layer/db-client';
import {
  ok,
  created,
  badRequest,
  unauthorized,
  serverError,
  corsPreflightResponse
} from '@layer/http';
import { createContextLogger } from '@layer/logger';
import {
  validateBody,
  isValidationError,
  EmailSchema,
  PasswordSchema
} from '@layer/validation';
import { signToken } from '@layer/jwt';
import { hashPassword, comparePassword } from '@layer/bcrypt';
import { jsonParseErrorHandler } from '@layer/middleware';

const googleClient = new OAuth2Client();

// Validation Schemas
const SignupSchema = z.object({
  name: z.string().min(1).max(32),
  email: EmailSchema,
  password: PasswordSchema,
  about: z.string().optional(),
  role: z.number().int().min(0).max(1).optional() // 0 = regular user, 1 = admin
});

const SigninSchema = z.object({
  email: EmailSchema,
  password: z.string().min(1)
});

type SignupInput = z.infer<typeof SignupSchema>;
type SigninInput = z.infer<typeof SigninSchema>;

const baseHandler = async (
  event: APIGatewayProxyEvent,
  context: Context
): Promise<APIGatewayProxyResult> => {
  const log = createContextLogger(context);
  const method = event.requestContext.httpMethod;
  const path = event.path; // Use event.path instead of resourcePath for actual path

  log.info({ method, path }, 'Auth request received');

  if (method === 'OPTIONS') {
    return corsPreflightResponse();
  }

  try {
    const db = await getMongoClient();
    const usersCollection = db.collection('users');

    // POST /auth/signup
    if (method === 'POST' && path.includes('/signup')) {
      const body = event.body;
      const validated = validateBody(SignupSchema, body);

      if (isValidationError(validated)) {
        return validated;
      }

      const { name, email, password, about, role } = validated as SignupInput;

      // Check if user exists
      const existingUser = await usersCollection.findOne({
        email: email.toLowerCase()
      });
      if (existingUser) {
        return badRequest('User already exists with that email');
      }

      // Hash password
      const hashedPassword = await hashPassword(password);

      // Create user
      const result = await usersCollection.insertOne({
        name,
        email: email.toLowerCase(),
        password: hashedPassword,
        about: about || '',
        role: role ?? 0, // Accept role from request, default to 0
        history: [],
        createdAt: new Date(),
        updatedAt: new Date()
      });

      const user = await usersCollection.findOne({ _id: result.insertedId });

      if (!user) {
        return serverError('User creation failed');
      }

      // Log the role for debugging
      log.info(
        { userId: user._id, email, requestedRole: role, actualRole: user.role },
        'User signed up successfully'
      );

      // Remove password from response
      const { password: _, ...userResponse } = user;

      return created(userResponse, 'User registered successfully');
    }

    // POST /auth/signin
    if (method === 'POST' && path.includes('/signin')) {
      const body = event.body;
      const validated = validateBody(SigninSchema, body);

      if (isValidationError(validated)) {
        return validated;
      }

      const { email, password } = validated as SigninInput;

      // Find user
      const user = await usersCollection.findOne({
        email: email.toLowerCase()
      });

      if (!user) {
        log.warn({ email }, 'Signin failed - user not found');
        return unauthorized('Invalid email or password');
      }

      // Compare password
      const isValidPassword = await comparePassword(
        password,
        user.password as string
      );

      if (!isValidPassword) {
        log.warn({ email }, 'Signin failed - invalid password');
        return unauthorized('Invalid email or password');
      }

      // Generate JWT
      const token = await signToken({
        sub: user._id.toString(),
        email: user.email as string,
        role: (user.role as number).toString()
      });

      // Remove password from response
      const { password: _, ...userResponse } = user;

      log.info(
        { userId: user._id, email, userRole: user.role },
        'User signed in successfully'
      );

      return ok(
        {
          token,
          user: userResponse
        },
        'Login successful'
      );
    }

    // POST /auth/google
    if (method === 'POST' && path.includes('/google')) {
      const body = event.body as unknown as Record<string, unknown>;
      const idToken = body?.idToken;

      if (!idToken || typeof idToken !== 'string') {
        return badRequest('idToken is required');
      }

      // Verify Google ID token
      let googlePayload: {
        sub: string;
        email: string;
        name: string;
        picture: string;
      };
      try {
        const ticket = await googleClient.verifyIdToken({
          idToken,
          audience: process.env.GOOGLE_CLIENT_ID
        });
        const payload = ticket.getPayload();
        if (!payload || !payload.sub || !payload.email) {
          return unauthorized('Invalid Google token');
        }
        googlePayload = {
          sub: payload.sub,
          email: payload.email,
          name: payload.name || '',
          picture: payload.picture || ''
        };
      } catch (err) {
        log.warn({ err }, 'Google token verification failed');
        return unauthorized('Invalid or expired Google token');
      }

      const { sub: googleId, email, name, picture } = googlePayload;

      // Upsert user: find by googleId OR email
      let user = await usersCollection.findOne({
        $or: [{ googleId }, { email: email.toLowerCase() }]
      });

      if (user) {
        // Attach googleId if legacy user doesn't have it
        if (!user.googleId) {
          await usersCollection.updateOne(
            { _id: user._id },
            { $set: { googleId, picture, updatedAt: new Date() } }
          );
          user = await usersCollection.findOne({ _id: user._id });
        }
      } else {
        // Create new user
        const result = await usersCollection.insertOne({
          name,
          email: email.toLowerCase(),
          googleId,
          picture,
          password: null,
          about: '',
          role: 0,
          history: [],
          createdAt: new Date(),
          updatedAt: new Date()
        });
        user = await usersCollection.findOne({ _id: result.insertedId });
      }

      if (!user) {
        return serverError('User upsert failed');
      }

      // Sign JWT
      const token = await signToken({
        sub: user._id.toString(),
        email: user.email as string,
        role: (user.role as number).toString()
      });

      // Strip password from response
      const { password: _pw, ...userResponse } = user;

      log.info({ userId: user._id, email }, 'Google sign-in successful');

      return ok({ token, user: userResponse }, 'Login successful');
    }

    return badRequest('Unsupported route');
  } catch (error) {
    log.error({ error }, 'Auth handler error');
    return serverError('An error occurred processing your request');
  }
};

export const handler = middy(baseHandler)
  .use(httpJsonBodyParser({ disableContentTypeError: true }))
  .use(jsonParseErrorHandler())
  .use(httpErrorHandler());
