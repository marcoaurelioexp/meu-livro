import 'server-only'
import createDOMPurify from 'isomorphic-dompurify'

const DOMPurify = createDOMPurify()

// ─── HTML sanitizer ───────────────────────────────────────────────────────────

/**
 * Sanitizes HTML content for safe rendering in the browser.
 * Removes XSS vectors while preserving safe formatting tags.
 */
export function sanitizeHtml(html: string): string {
  if (!html || typeof html !== 'string') return ''

  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [
      'p', 'br', 'strong', 'em', 'u', 's', 'del',
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'ul', 'ol', 'li',
      'blockquote', 'hr',
      'a', 'span',
      'table', 'thead', 'tbody', 'tr', 'th', 'td',
    ],
    ALLOWED_ATTR: ['href', 'target', 'rel', 'class', 'id'],
    ALLOW_DATA_ATTR: false,
    FORCE_BODY: false,
    RETURN_DOM: false,
    RETURN_DOM_FRAGMENT: false,
    // Force safe link attributes
    ADD_ATTR: ['target'],
    FORBID_ATTR: ['style', 'onerror', 'onload', 'onclick', 'onmouseover'],
  })
}

// ─── Export sanitizer ─────────────────────────────────────────────────────────

/**
 * Sanitizes content for export to PDF/DOCX/EPUB.
 * More permissive than web rendering (allows more structure),
 * but still strips script tags and event handlers.
 */
export function sanitizeForExport(content: string): string {
  if (!content || typeof content !== 'string') return ''

  return DOMPurify.sanitize(content, {
    ALLOWED_TAGS: [
      'p', 'br', 'strong', 'em', 'u', 's', 'del', 'b', 'i',
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'ul', 'ol', 'li',
      'blockquote', 'hr', 'pre', 'code',
      'figure', 'figcaption', 'img',
      'table', 'thead', 'tbody', 'tr', 'th', 'td',
      'div', 'span', 'section', 'article',
    ],
    ALLOWED_ATTR: ['src', 'alt', 'width', 'height', 'class', 'id', 'align'],
    ALLOW_DATA_ATTR: false,
    FORBID_ATTR: ['style', 'onerror', 'onload', 'onclick'],
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form', 'input'],
  })
}

// ─── Text sanitizer (no HTML allowed) ────────────────────────────────────────

/**
 * Strips all HTML from a string — returns plain text only.
 */
export function stripHtml(input: string): string {
  if (!input || typeof input !== 'string') return ''
  return DOMPurify.sanitize(input, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] })
}
