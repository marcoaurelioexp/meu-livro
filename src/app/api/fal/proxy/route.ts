import 'server-only'
import { NextRequest, NextResponse } from 'next/server'

/**
 * Proxy route para o fal.ai SDK.
 * Permite que o client-side use o fal SDK sem expor a API key.
 * Todas as requests são encaminhadas para api.fal.run com a chave do servidor.
 */

const FAL_API_BASE = 'https://rest.alpha.fal.ai'

function checkOrigin(request: NextRequest): boolean {
  const origin = request.headers.get('origin')
  const host = request.headers.get('host')
  return !(origin && host && !origin.includes(host))
}

async function proxyRequest(request: NextRequest): Promise<NextResponse> {
  const apiKey = process.env.FAL_API_KEY
  if (!apiKey) {
    return NextResponse.json({ error: 'FAL_API_KEY não configurada' }, { status: 500 })
  }

  // Build target URL — strip /api/fal/proxy prefix and forward the rest
  const url = new URL(request.url)
  const targetPath = url.pathname.replace('/api/fal/proxy', '') || '/'
  const targetUrl = `${FAL_API_BASE}${targetPath}${url.search}`

  const headers = new Headers(request.headers)
  headers.set('Authorization', `Key ${apiKey}`)
  headers.delete('host')
  headers.delete('cookie')

  const response = await fetch(targetUrl, {
    method: request.method,
    headers,
    body: request.method !== 'GET' && request.method !== 'HEAD'
      ? await request.arrayBuffer()
      : undefined,
  })

  const responseBody = await response.arrayBuffer()
  const responseHeaders = new Headers(response.headers)
  responseHeaders.delete('content-encoding')

  return new NextResponse(responseBody, {
    status: response.status,
    headers: responseHeaders,
  })
}

export async function GET(request: NextRequest) {
  return proxyRequest(request)
}

export async function POST(request: NextRequest) {
  if (!checkOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  return proxyRequest(request)
}

export async function PUT(request: NextRequest) {
  return proxyRequest(request)
}
