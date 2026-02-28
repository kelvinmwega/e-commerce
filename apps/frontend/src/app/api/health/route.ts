import { NextResponse } from 'next/server';

const healthResponse = () =>
  NextResponse.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: process.env.NEXT_PUBLIC_VERSION || 'unknown'
  });

// GET is used by ALB health checks
export async function GET() {
  return healthResponse();
}

// HEAD is used by wget --spider in the ECS/Docker container health check
export async function HEAD() {
  return new NextResponse(null, { status: 200 });
}
