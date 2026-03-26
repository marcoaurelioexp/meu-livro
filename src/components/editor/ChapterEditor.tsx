'use client'

import { useEffect, useRef, useCallback } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import { TIPTAP_EXTENSIONS } from '@/lib/tiptap-config'
import { Toolbar } from './Toolbar'
import { useEditorStore } from '@/stores/editorStore'
import { cn } from '@/lib/utils'
import { CheckCircle, AlertCircle, Loader2 } from 'lucide-react'

interface ChapterEditorProps {
  chapterId: string
  bookId: string
  initialContent: object | null
}

function countWordsFromText(text: string): number {
  return text.split(/\s+/).filter(Boolean).length
}

export function ChapterEditor({ chapterId, bookId, initialContent }: ChapterEditorProps) {
  const { setSaveStatus, saveStatus, setHasUnsavedChanges, updateWordCount } = useEditorStore()
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const latestChapterIdRef = useRef(chapterId)

  useEffect(() => {
    latestChapterIdRef.current = chapterId
  }, [chapterId])

  const saveContent = useCallback(
    async (content: object) => {
      const currentChapterId = latestChapterIdRef.current
      setSaveStatus('saving')
      try {
        const res = await fetch(`/api/books/${bookId}/chapters/${currentChapterId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content }),
        })
        if (!res.ok) {
          console.error('[ChapterEditor] PATCH falhou:', res.status)
          setSaveStatus('error')
          return
        }
        setSaveStatus('saved')
        setHasUnsavedChanges(false)
      } catch (err) {
        console.error('[ChapterEditor] Erro ao salvar:', err)
        setSaveStatus('error')
      }
    },
    [bookId, setSaveStatus, setHasUnsavedChanges]
  )

  const editor = useEditor({
    immediatelyRender: false,
    extensions: TIPTAP_EXTENSIONS,
    content: initialContent ?? undefined,
    editorProps: {
      attributes: {
        class: cn(
          'prose prose-invert max-w-none min-h-[calc(100vh-280px)]',
          'focus:outline-none px-8 py-6',
          'text-[#E8E4F0] leading-relaxed',
          '[&_h1]:text-2xl [&_h1]:font-bold [&_h1]:text-[#F0EEF8] [&_h1]:mb-4 [&_h1]:mt-6',
          '[&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-[#F0EEF8] [&_h2]:mb-3 [&_h2]:mt-5',
          '[&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-[#D0CDE0] [&_h3]:mb-2 [&_h3]:mt-4',
          '[&_p]:mb-4 [&_p]:text-[#D0CDE0]',
          '[&_blockquote]:border-l-2 [&_blockquote]:border-amber-500/50 [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-[#A8A4C0]',
          '[&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-4 [&_ul>li]:mb-1',
          '[&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-4 [&_ol>li]:mb-1',
          '[&_hr]:border-[#2A2A3E] [&_hr]:my-6',
          'font-[Georgia,serif]'
        ),
      },
    },
    onUpdate: ({ editor: ed }) => {
      setHasUnsavedChanges(true)
      setSaveStatus('saving')

      // Contagem de palavras
      const text = ed.getText()
      const words = countWordsFromText(text)
      updateWordCount(chapterId, words)

      // Debounce 2s para salvar
      if (debounceRef.current) clearTimeout(debounceRef.current)
      debounceRef.current = setTimeout(() => {
        void saveContent(ed.getJSON())
      }, 2000)
    },
  })

  // Atualizar conteúdo quando capítulo muda
  useEffect(() => {
    if (editor && initialContent) {
      editor.commands.setContent(initialContent)
    } else if (editor && !initialContent) {
      editor.commands.clearContent()
    }
    // Contagem inicial
    if (editor) {
      const text = editor.getText()
      updateWordCount(chapterId, countWordsFromText(text))
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapterId])

  // Limpar debounce ao desmontar
  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [])

  const wordCount = editor ? countWordsFromText(editor.getText()) : 0

  return (
    <div className="flex flex-col h-full">
      <Toolbar editor={editor} />

      <div className="flex-1 overflow-y-auto bg-[#0F0F14]">
        <div className="max-w-3xl mx-auto">
          <EditorContent editor={editor} />
        </div>
      </div>

      {/* Rodapé: status de salvar + contador de palavras */}
      <div className="flex items-center justify-between px-4 py-2 border-t border-[#2A2A3E] bg-[#12121A] text-xs text-[#6B667E]">
        <SaveIndicator status={saveStatus} />
        <span>{wordCount.toLocaleString('pt-BR')} palavras</span>
      </div>
    </div>
  )
}

function SaveIndicator({ status }: { status: string }) {
  if (status === 'saving') {
    return (
      <span className="flex items-center gap-1.5 text-amber-400/70">
        <Loader2 className="h-3 w-3 animate-spin" />
        Salvando...
      </span>
    )
  }
  if (status === 'saved') {
    return (
      <span className="flex items-center gap-1.5 text-green-400/70">
        <CheckCircle className="h-3 w-3" />
        Salvo
      </span>
    )
  }
  if (status === 'error') {
    return (
      <span className="flex items-center gap-1.5 text-red-400/70">
        <AlertCircle className="h-3 w-3" />
        Erro ao salvar
      </span>
    )
  }
  return <span>Editor</span>
}
