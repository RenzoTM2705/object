import { useRef, useState, type DragEvent } from 'react'
import { handleModelFile } from './importStore'

const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer.types).includes('Files')

/** Soltar un archivo GLB sobre una zona; `dragging` mientras se arrastra encima. */
export function useFileDrop() {
  const [dragging, setDragging] = useState(false)
  const depth = useRef(0)

  const props = {
    onDragEnter: (e: DragEvent) => {
      if (!hasFiles(e)) return
      e.preventDefault()
      depth.current += 1
      setDragging(true)
    },
    onDragOver: (e: DragEvent) => {
      if (!hasFiles(e)) return
      e.preventDefault()
      e.dataTransfer.dropEffect = 'copy'
    },
    onDragLeave: (e: DragEvent) => {
      if (!hasFiles(e)) return
      depth.current = Math.max(0, depth.current - 1)
      if (depth.current === 0) setDragging(false)
    },
    onDrop: (e: DragEvent) => {
      if (!hasFiles(e)) return
      e.preventDefault()
      depth.current = 0
      setDragging(false)
      const file = e.dataTransfer.files[0]
      if (file) void handleModelFile(file)
    },
  }
  return { dragging, props }
}
