// src/components/Editor.jsx
import React, { useEffect, useRef } from 'react'
import Quill from 'quill'
import * as Y from 'yjs'
import { WebsocketProvider } from 'y-websocket'
import { QuillBinding } from 'y-quill'

import 'quill/dist/quill.snow.css'

const Editor = ({ docId }) => {
  const editorRef = useRef(null)

  useEffect(() => {
    const ydoc = new Y.Doc()

   const provider = new WebsocketProvider('ws://localhost:1234', docId, ydoc)
    const ytext = ydoc.getText('quill')

    const quill = new Quill(editorRef.current, {
      theme: 'snow',
      placeholder: 'Start typing...',
    })

    const binding = new QuillBinding(ytext, quill)

    // Optional: Logging sync status
    provider.on('status', event => {
      console.log(`🟢 WebSocket status: ${event.status}`) // "connected" or "disconnected"
    })

    return () => {
      provider.disconnect()
      ydoc.destroy()
    }
  }, [docId])

  return <div ref={editorRef} className="h-[90vh] bg-white" />
}

export default Editor
