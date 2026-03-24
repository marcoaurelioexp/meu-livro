'use client'
import { useState, useRef, useCallback } from 'react'
import { Upload, X, FileAudio, FileText, File } from 'lucide-react'

interface FileUploaderProps {
  accept: string
  maxSizeMB: number
  onUpload: (file: File) => void
  label?: string
  hint?: string
  className?: string
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function getFileIcon(file: File) {
  if (file.type.startsWith('audio/')) return FileAudio
  if (
    file.type === 'application/pdf' ||
    file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    file.type === 'text/plain'
  )
    return FileText
  return File
}

function validateFile(file: File, accept: string, maxSizeMB: number): string | null {
  // Size check
  if (file.size > maxSizeMB * 1024 * 1024) {
    return `Arquivo muito grande. Máximo permitido: ${maxSizeMB}MB.`
  }

  // MIME / extension check against accept string
  const accepted = accept
    .split(',')
    .map((s) => s.trim().toLowerCase())

  const mimeOk = accepted.some((a) => {
    if (a.startsWith('.')) {
      // extension match
      return file.name.toLowerCase().endsWith(a)
    }
    if (a.endsWith('/*')) {
      // wildcard MIME
      return file.type.startsWith(a.slice(0, -1))
    }
    return file.type === a
  })

  if (!mimeOk) {
    return 'Formato de arquivo não suportado.'
  }

  return null
}

export function FileUploader({
  accept,
  maxSizeMB,
  onUpload,
  label,
  hint,
  className = '',
}: FileUploaderProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFile = useCallback(
    (file: File) => {
      const validationError = validateFile(file, accept, maxSizeMB)
      if (validationError) {
        setError(validationError)
        setSelectedFile(null)
        return
      }
      setError(null)
      setSelectedFile(file)
      onUpload(file)
    },
    [accept, maxSizeMB, onUpload]
  )

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
    // Reset input value so same file can be re-selected
    e.target.value = ''
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault()
    setIsDragging(true)
  }

  function handleDragLeave(e: React.DragEvent) {
    e.preventDefault()
    setIsDragging(false)
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) handleFile(file)
  }

  function handleRemove() {
    setSelectedFile(null)
    setError(null)
    if (inputRef.current) inputRef.current.value = ''
  }

  const FileIcon = selectedFile ? getFileIcon(selectedFile) : File

  return (
    <div className={className}>
      {label && (
        <p className="text-[#F0EEF8] text-sm font-medium mb-2">{label}</p>
      )}

      {selectedFile ? (
        <div className="flex items-center gap-3 rounded-xl border border-[#3A3A58] bg-[#16161E] px-4 py-4">
          <div className="h-10 w-10 rounded-lg bg-amber-500/10 flex items-center justify-center flex-shrink-0">
            <FileIcon className="h-5 w-5 text-amber-400" aria-hidden="true" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[#F0EEF8] text-sm font-medium truncate">{selectedFile.name}</p>
            <p className="text-[#6B667E] text-xs mt-0.5">{formatBytes(selectedFile.size)}</p>
          </div>
          <button
            type="button"
            onClick={handleRemove}
            aria-label={`Remover arquivo ${selectedFile.name}`}
            className="text-[#6B667E] hover:text-red-400 transition-colors p-1 rounded"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <label
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          aria-label={label ?? 'Área de upload de arquivo'}
          className={[
            'flex flex-col items-center gap-4 rounded-xl border-2 border-dashed bg-[#16161E] p-10 cursor-pointer transition-colors',
            isDragging
              ? 'border-amber-400/70 bg-[#1E1E2C]'
              : 'border-[#3A3A58] hover:border-amber-400/50 hover:bg-[#1E1E2C]',
          ].join(' ')}
        >
          <div
            className={[
              'h-14 w-14 rounded-xl flex items-center justify-center transition-colors',
              isDragging ? 'bg-amber-500/20' : 'bg-amber-500/10',
            ].join(' ')}
          >
            <Upload
              className={[
                'h-7 w-7 transition-colors',
                isDragging ? 'text-amber-300' : 'text-amber-400',
              ].join(' ')}
              aria-hidden="true"
            />
          </div>
          <div className="text-center">
            <p className="text-[#A8A4C0] text-sm font-medium">
              Clique para selecionar ou arraste o arquivo
            </p>
            {hint && (
              <p className="text-[#6B667E] text-xs mt-1">{hint}</p>
            )}
            <p className="text-[#6B667E] text-xs mt-1">Máximo {maxSizeMB}MB</p>
          </div>
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            onChange={handleInputChange}
            className="sr-only"
            aria-label={label ?? 'Selecionar arquivo'}
          />
        </label>
      )}

      {error && (
        <p className="text-red-400 text-xs mt-2" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
