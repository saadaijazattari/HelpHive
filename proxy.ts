import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyToken } from '@/lib/auth';

export function proxy(request: NextRequest) {
  const token = request.cookies.get('auth-token')?.value;
  const { pathname } = request.nextUrl;

  // Public routes (bina login ke allowed)
  const publicRoutes = ['/login', '/signup', '/'];
  const isPublicRoute = publicRoutes.includes(pathname);

  // Admin routes - sirf admin access kar sakta hai
  const isAdminRoute = pathname.startsWith('/admin');

  // Agar login nahi hai aur public route nahi hai, toh login pe bhejo
  if (!token && !isPublicRoute) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('from', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Agar login hai aur public route pe hai (except root), toh dashboard pe bhejo
  if (token && isPublicRoute && pathname !== '/') {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  // Admin route protection - sirf admin role wale access kar sakte hain
  if (token && isAdminRoute) {
    try {
      const decoded = verifyToken(token);
      
      // Agar token invalid hai toh login pe bhejo
      if (!decoded) {
        return NextResponse.redirect(new URL('/login', request.url));
      }
      
      // Agar admin nahi hai toh dashboard pe bhejo
      if (decoded.role !== 'admin') {
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }
    } catch (error) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/admin/:path*',
    '/login',
    '/signup',
    '/profile/:path*',
    '/explore/:path*',
    '/create-request/:path*',
    '/messages/:path*',
    '/leaderboard/:path*',
    '/ai-center/:path*',
    '/notifications/:path*',
  ],
};