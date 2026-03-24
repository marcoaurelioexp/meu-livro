'use client'
import { useState } from 'react'
import { BookCard } from './BookCard'

type BookMode = 'create' | 'improve'
type BookStatus = 'draft' | 'generating' | 'ready' | 'exported'

interface BookItem {
  id: string
  title: string
  mode: BookMode
  status: BookStatus
  wordCount: number
  createdAt: string
  updatedAt: string
}

interface BookCardWrapperProps {
  books: BookItem[]
}

export function BookCardWrapper({ books: initialBooks }: BookCardWrapperProps) {
  const [books, setBooks] = useState<BookItem[]>(initialBooks)

  function handleDelete(id: string) {
    setBooks((prev) => prev.filter((b) => b.id !== id))
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {books.map((book) => (
        <BookCard key={book.id} {...book} onDelete={handleDelete} />
      ))}
    </div>
  )
}
