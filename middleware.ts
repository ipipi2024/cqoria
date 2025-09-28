// middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

export async function middleware(request: NextRequest) {
  // Check for maintenance mode first
  const isMaintenanceMode = process.env.MAINTENANCE_MODE === 'true';
  const isMaintenancePage = request.nextUrl.pathname === '/maintenance';

  if (isMaintenanceMode && !isMaintenancePage) {
    return NextResponse.redirect(new URL('/maintenance', request.url));
  }

  // If not in maintenance mode but accessing maintenance page, redirect to home
  if (!isMaintenanceMode && isMaintenancePage) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  // Skip authentication checks if in maintenance mode
  if (isMaintenanceMode) {
    return NextResponse.next();
  }

  // Protected routes - add more as needed
  const protectedPaths = ['/books'];
  const isProtectedPath = protectedPaths.some(path =>
    request.nextUrl.pathname.startsWith(path)
  );

  // Protect specific chat routes that need authentication (existing sessions)
  const chatSessionPattern = /^\/chat\/[^\/]+/;
  const isChatSessionPath = chatSessionPattern.test(request.nextUrl.pathname);

  if (isProtectedPath || isChatSessionPath) {
    const token = await getToken({ req: request });

    if (!token) {
      const url = new URL('/auth/signin', request.url);
      url.searchParams.set('callbackUrl', request.url);
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Maintenance mode should check all routes except API routes
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};