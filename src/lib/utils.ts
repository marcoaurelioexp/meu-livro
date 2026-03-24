import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Faz parse seguro de um campo JSON armazenado como string no SQLite.
 * Se o valor já for um objeto (ex: campo retornado de outro adapter), retorna diretamente.
 * Em caso de falha no parse, retorna o fallback fornecido.
 */
export function parseJsonField<T>(value: unknown, fallback: T): T {
  if (typeof value === 'string') {
    try {
      return JSON.parse(value) as T
    } catch {
      return fallback
    }
  }
  return (value as T) ?? fallback
}
