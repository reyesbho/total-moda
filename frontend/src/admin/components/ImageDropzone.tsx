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
        <ul className="grid grid-cols-3 gap-2" aria-label="Imágenes del producto">
          {savedImages.map((img) => (
            <li key={img.id} className="group relative aspect-square">
              <img
                src={img.imageUrl}
                alt={img.primary ? 'Imagen principal' : 'Imagen del producto'}
                className="size-full rounded-lg border object-cover"
              />
              {img.primary && (
                <Badge variant="default" className="absolute bottom-1 left-1 px-1.5 text-[11px]">
                  Principal
                </Badge>
              )}
              <button
                type="button"
                aria-label="Eliminar imagen"
                onClick={() => onDeleteSaved?.(img.id)}
                className="absolute right-1 top-1 flex size-6 items-center justify-center rounded-full border bg-card/95 text-muted-foreground shadow-sm transition-colors hover:border-destructive/30 hover:bg-destructive-soft hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}

          {pendingFiles.map((img) => (
            <li key={img._tempId} className="group relative aspect-square">
              <img
                src={img.previewUrl}
                alt="Vista previa"
                className="size-full rounded-lg border object-cover"
              />
              {img.primary && (
                <Badge variant="default" className="absolute bottom-1 left-1 px-1.5 text-[11px]">
                  Principal
                </Badge>
              )}
              <button
                type="button"
                aria-label="Quitar imagen"
                onClick={() => onRemovePending?.(img._tempId)}
                className="absolute right-1 top-1 flex size-6 items-center justify-center rounded-full border bg-card/95 text-muted-foreground shadow-sm transition-colors hover:border-destructive/30 hover:bg-destructive-soft hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div
        role="button"
        tabIndex={0}
        aria-label="Agregar imágenes: arrastra archivos o pulsa para elegirlos"
        aria-busy={isUploading || undefined}
        onClick={handleClick}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleClick() }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          'relative flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-6 transition-colors',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          isDragOver
            ? 'border-brand bg-brand-soft'
            : 'border-input bg-canvas hover:border-foreground/40 hover:bg-muted'
        )}
      >
        {isUploading ? (
          <Loader2 className="size-5 animate-spin text-muted-foreground" />
        ) : (
          <Upload className="size-5 text-muted-foreground" aria-hidden="true" />
        )}
        <p className="text-center text-sm text-muted-foreground">
          {isUploading ? (
            'Subiendo imagen…'
          ) : (
            <>
              <span className="font-medium text-foreground">Elige imágenes</span> o arrástralas aquí
            </>
          )}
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

      <p className="text-xs text-muted-foreground">JPEG, PNG, WEBP o ICO, hasta 5 MB cada una.</p>
    </div>
  )
}
