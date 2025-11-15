import { NextRequest, NextResponse } from 'next/server';
import { ENV } from '@/lib/env';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate required fields
    if (!body.name || !body.email || !body.password) {
      console.error('[Signup API] Missing required fields:', {
        hasName: !!body.name,
        hasEmail: !!body.email,
        hasPassword: !!body.password
      });
      return NextResponse.json(
        {
          error: 'Missing required fields',
          details: {
            name: !body.name ? 'required' : 'present',
            email: !body.email ? 'required' : 'present',
            password: !body.password ? 'required' : 'present'
          }
        },
        { status: 400 }
      );
    }

    const requestBody = {
      name: body.name,
      email: body.email,
      password: body.password,
      about: body.about || undefined
    };

    // Call the AWS API Gateway from the server side (no CORS issues)
    const response = await fetch(`${ENV.NEXT_PUBLIC_API_URL}/auth/signup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestBody)
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('[Signup API] AWS returned error:', data);

      // Extract meaningful error message
      let errorMessage = 'Signup failed';
      if (data.message) {
        errorMessage = data.message;
      } else if (data.error) {
        errorMessage = data.error;
      } else if (typeof data === 'string') {
        errorMessage = data;
      }

      return NextResponse.json(
        { error: errorMessage, details: data },
        { status: response.status }
      );
    }

    // Return the unwrapped data to match the existing AuthResponse format
    const result = {
      token: '', // Signup doesn't return a token
      user: data.data // Extract user from nested response
    };

    return NextResponse.json(result);
  } catch (error) {
    console.error('[Signup API] Caught error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        details: error instanceof Error ? error.message : String(error)
      },
      { status: 500 }
    );
  }
}
