// middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

export async function middleware(request: NextRequest) {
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
    '/books/:path*',
    '/chat/:path*', // This will now only protect /chat/[sessionId] but allow /chat
    // Add more protected paths here as needed
  ],
};