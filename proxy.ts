import { NextRequest, NextResponse } from 'next/server'

const MUTATION_METHODS = new Set(['POST', 'PUT', 'DELETE', 'PATCH'])

/**
 * CSRF protection middleware.
 * For state-changing requests (POST/PUT/DELETE/PATCH) to /api routes,
 * verifies the Origin header matches the server's host.
 *
 * This is a simple same-origin CSRF guard. It blocks cross-site form submissions
 * and AJAX requests that don't include the correct Origin.
 */
export default function proxy(request: NextRequest) {
  const { pathname, origin: requestOrigin } = request.nextUrl
  const method = request.method

  // Only enforce CSRF on API mutation routes
  if (pathname.startsWith('/api/') && MUTATION_METHODS.has(method)) {
    const originHeader = request.headers.get('origin')
    const hostHeader = request.headers.get('host')

    // If no Origin header — block (browsers always send Origin for cross-origin requests)
    if (!originHeader) {
      return NextResponse.json(
        { error: 'Origin header ausente' },
        { status: 403 }
      )
    }

    // Build expected origin from the request's host
    const expectedOrigin = `${requestOrigin.startsWith('https') ? 'https' : 'http'}://${hostHeader}`

    // Allow requests from the same origin
    if (originHeader !== expectedOrigin) {
      // Allow localhost variations in development
      if (process.env.NODE_ENV === 'development') {
        const isLocalhost =
          originHeader.startsWith('http://localhost') ||
          originHeader.startsWith('http://127.0.0.1')
        if (isLocalhost) {
          return NextResponse.next()
        }
      }

      return NextResponse.json(
        { error: 'Requisição inválida: origem não autorizada' },
        { status: 403 }
      )
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/api/(.*)',
  ],
}
