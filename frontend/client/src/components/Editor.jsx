// src/components/Editor.jsx
import React, { useEffect, useRef } from 'react'
import Quill from 'quill'
import * as Y from 'yjs'
import { Buffer } from 'buffer'
import { WebsocketProvider } from 'y-websocket'
import { QuillBinding } from 'y-quill'
import axios from 'axios'

import 'quill/dist/quill.snow.css'

// Simple debounce: delays fn until `delay` ms have passed since last call
function debounce(fn, delay) {
  let timer = null
  function debounced(...args) {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), delay)
  }
  debounced.cancel = () => clearTimeout(timer)
  return debounced
}

// Simple throttle: ensures fn runs at most once every `interval` ms
function throttle(fn, interval) {
  let last = 0
  let timer = null

  return function throttled(...args) {
    const now = Date.now()
    const remaining = interval - (now - last)

    clearTimeout(timer)
    if (remaining <= 0) {
      // time elapsed → call immediately
      last = now
      fn(...args)
    } else {
      // schedule for when interval passes
      timer = setTimeout(() => {
        last = Date.now()
        fn(...args)
      }, remaining)
    }
  }
}

const Editor = ({ docId }) => {
  const editorRef = useRef(null)

  useEffect(() => {
    // 1) Set up Yjs & WebSocket
    const ydoc = new Y.Doc()
    const provider = new WebsocketProvider('ws://localhost:1234', docId, ydoc)
    const ytext = ydoc.getText('quill')
    const quill = new Quill(editorRef.current, {
      theme: 'snow',
      placeholder: 'Start typing...',
    })
    new QuillBinding(ytext, quill)

    // 2) Define the actual save function
    const saveSnapshot = async () => {
      try {
        const update = Y.encodeStateAsUpdate(ydoc)
        const content = Buffer.from(update).toString('base64')
        await axios.put(
          `http://localhost:4000/api/documents/${docId}/content`,
          { content }
        )
        console.log('✅ Snapshot saved')
      } catch (err) {
        console.error('❌ Snapshot failed', err)
      }
    }

    // 3) Wrap it in debounce (500ms) and throttle (5s)
    const debouncedSave  = debounce(saveSnapshot,  500)
    const throttledSave  = throttle(saveSnapshot, 5000)

    // 4) On every local update, invoke both
    ydoc.on('update', () => {
      debouncedSave()
      throttledSave()
    })

    // Optional: log connection status
    provider.on('status', ({ status }) =>
      console.log(`🟢 WebSocket status: ${status}`)
    )

    // 5) Cleanup on unmount
    return () => {
      ydoc.off('update', debouncedSave)
      debouncedSave.cancel()
      // no cancel on throttledSave needed since it schedules itself only via setTimeout
      provider.disconnect()
      ydoc.destroy()
    }
  }, [docId])

  return <div ref={editorRef} className="h-[90vh] bg-white" />
}

export default Editor
