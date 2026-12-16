
import React, { useEffect, useRef } from 'react'
import Quill from 'quill'
import * as Y from 'yjs'
import { Buffer } from 'buffer'
import { WebsocketProvider } from 'y-websocket'
import { QuillBinding } from 'y-quill'
import axios from 'axios'

import 'quill/dist/quill.snow.css'

function debounce(fn, delay) {
  let timer

  const debounced = (...args) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), delay)
  }

  debounced.cancel = () => clearTimeout(timer)

  return debounced
}

const Editor = ({ docId }) => {
  const editorRef = useRef(null)

  useEffect(() => {
    let cancelled = false
    let ydoc
    let provider
    let binding
    let debouncedSave
    let handleUpdate

    const initializeEditor = async () => {
      try {
        // 1. Fetch the saved snapshot from MongoDB
        const response = await axios.get(
          `http://localhost:4000/api/documents/${docId}/content`
        )

        if (cancelled) return

        // 2. Create the Yjs document
        ydoc = new Y.Doc()

        // 3. Restore the saved snapshot before WebSocket connection
        const savedContent = response.data.content

        if (savedContent) {
          const update = Buffer.from(savedContent, 'base64')
          Y.applyUpdate(ydoc, new Uint8Array(update))
          console.log('Document restored from MongoDB')
        }

        // 4. Initialize Quill
        const ytext = ydoc.getText('quill')

        const quill = new Quill(editorRef.current, {
          theme: 'snow',
          placeholder: 'Start typing...',
        })

        // 5. Bind Quill to Yjs
        binding = new QuillBinding(ytext, quill)

        // 6. Connect to WebSocket after restoring the snapshot
        provider = new WebsocketProvider(
          'ws://localhost:1234',
          docId,
          ydoc
        )

        provider.on('status', ({ status }) => {
          console.log(`WebSocket status: ${status}`)
        })

        // 7. Save updated Yjs snapshots to MongoDB
        const saveSnapshot = async () => {
          try {
            const update = Y.encodeStateAsUpdate(ydoc)
            const content = Buffer.from(update).toString('base64')

            await axios.put(
              `http://localhost:4000/api/documents/${docId}/content`,
              { content }
            )

            console.log('Snapshot saved')
          } catch (err) {
            console.error('Snapshot save failed:', err)
          }
        }

        debouncedSave = debounce(saveSnapshot, 1000)

        handleUpdate = () => {
          debouncedSave()
        }

        ydoc.on('update', handleUpdate)

      } catch (err) {
        console.error('Editor initialization failed:', err)
      }
    }

    initializeEditor()

    return () => {
      cancelled = true

      if (ydoc && handleUpdate) {
        ydoc.off('update', handleUpdate)
      }

      if (debouncedSave) {
        debouncedSave.cancel()
      }

      if (binding) {
        binding.destroy()
      }

      if (provider) {
        provider.destroy()
      }

      if (ydoc) {
        ydoc.destroy()
      }
    }
  }, [docId])

  return <div ref={editorRef} className="h-[90vh] bg-white" />
}

export default Editor
