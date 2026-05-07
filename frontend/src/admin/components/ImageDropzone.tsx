import { useRef, useState, useEffect, useCallback } from 'react'
import { Upload, X, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { ProductImage } from '@/interfaces'

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/x-icon']
const MAX_SIZE_BYTES = 5 * 1024 * 1024

export interface PendingFileImage {
  _tempId: string
  file: File
  previewUrl: string
  primary: boolean
}

interface ImageDropzoneProps {
  pendingFiles?: PendingFileImage[]
  onAddFiles?: (files: File[]) => void
  onRemovePending?: (tempId: string) => void
  savedImages?: ProductImage[]
  onDeleteSaved?: (imageId: string) => void
  isUploading?: boolean
}

function validateFiles(files: File[]): File[] {
  const valid: File[] = []
  for (const file of files) {
    if (!ACCEPTED_TYPES.includes(file.type)) {
      toast.error(`Tipo de archivo no permitido: ${file.name}`)
      continue
    }
    if (file.size > MAX_SIZE_BYTES) {
      toast.error(`El archivo excede 5 MB: ${file.name}`)
      continue
    }
    valid.push(file)
  }
  return valid
}

export function ImageDropzone({
  pendingFiles = [],
  onAddFiles,
  onRemovePending,
  savedImages = [],
  onDeleteSaved,
  isUploading = false,
}: ImageDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isDragOver, setIsDragOver] = useState(false)

  useEffect(() => {
    return () => {
      for (const pending of pendingFiles) {
        URL.revokeObjectURL(pending.previewUrl)
      }
    }
    // Only run on unmount — pendingFiles is intentionally excluded so we
    // don't revoke URLs while they're still displayed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleFiles = useCallback(
    (files: FileList | null) => {
      if (!files || !onAddFiles) return
      const valid = validateFiles(Array.from(files))
      if (valid.length > 0) onAddFiles(valid)
    },
    [onAddFiles]
  )

  function handleDragOver(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setIsDragOver(true)
  }

  function handleDragLeave(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setIsDragOver(false)
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setIsDragOver(false)
    handleFiles(e.dataTransfer.files)
  }

  function handleClick() {
    inputRef.current?.click()
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    handleFiles(e.target.files)
    e.target.value = ''
  }

  const hasThumbnails = savedImages.length > 0 || pendingFiles.length > 0

  return (
    <div className="space-y-3">
      {hasThumbnails && (
        <div className="flex flex-wrap gap-2">
          {savedImages.map((img) => (
            <div key={img.id} className="relative w-20 h-20 shrink-0">
              <img
                src={img.imageUrl}
                alt="Imagen guardada"
                className="w-full h-full object-cover rounded-lg border border-gray-200"
              />
              {img.primary && (
                <Badge className="absolute bottom-0.5 left-0.5 text-[10px] px-1 py-0 bg-blue-500 hover:bg-blue-500">
                  Principal
                </Badge>
              )}
              <button
                type="button"
                aria-label="Eliminar imagen"
                onClick={() => onDeleteSaved?.(img.id)}
                className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-white border border-gray-200 shadow-sm flex items-center justify-center hover:bg-red-50 hover:border-red-300 transition-colors"
              >
                <X className="h-3 w-3 text-gray-500 hover:text-red-500" />
              </button>
            </div>
          ))}

          {pendingFiles.map((img) => (
            <div key={img._tempId} className="relative w-20 h-20 shrink-0">
              <img
                src={img.previewUrl}
                alt="Vista previa"
                className="w-full h-full object-cover rounded-lg border border-gray-200"
              />
              {img.primary && (
                <Badge className="absolute bottom-0.5 left-0.5 text-[10px] px-1 py-0 bg-blue-500 hover:bg-blue-500">
                  Principal
                </Badge>
              )}
              <button
                type="button"
                aria-label="Quitar imagen"
                onClick={() => onRemovePending?.(img._tempId)}
                className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-white border border-gray-200 shadow-sm flex items-center justify-center hover:bg-red-50 hover:border-red-300 transition-colors"
              >
                <X className="h-3 w-3 text-gray-500 hover:text-red-500" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div
        role="button"
        tabIndex={0}
        aria-label="Área de carga de imágenes"
        onClick={handleClick}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleClick() }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          'relative flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 cursor-pointer transition-colors',
          isDragOver
            ? 'border-blue-400 bg-blue-50'
            : 'border-gray-200 bg-gray-50 hover:bg-blue-50 hover:border-blue-300'
        )}
      >
        {isUploading ? (
          <Loader2 className="h-6 w-6 text-blue-500 animate-spin" />
        ) : (
          <Upload className="h-6 w-6 text-gray-400" />
        )}
        <p className="text-sm text-gray-500 text-center">
          {isUploading
            ? 'Subiendo imagen...'
            : 'Arrastra imágenes aquí o haz clic para seleccionar'}
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/x-icon"
          className="hidden"
          onChange={handleInputChange}
        />
      </div>

      <p className="text-xs text-gray-400">JPEG, PNG, WEBP, ICO — máx. 5 MB</p>
    </div>
  )
}
