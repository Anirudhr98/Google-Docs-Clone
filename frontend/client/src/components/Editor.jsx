import React, { useEffect, useRef } from 'react';
import Quill from 'quill';
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import { QuillBinding } from 'y-quill';

import 'quill/dist/quill.snow.css';

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:4000';

const Editor = ({ docId }) => {
  const editorRef = useRef(null);

  useEffect(() => {
    if (!editorRef.current || !docId) return undefined;

    const ydoc = new Y.Doc();
    const ytext = ydoc.getText('quill');
    const quill = new Quill(editorRef.current, {
      theme: 'snow',
      placeholder: 'Start typing...',
    });

    const binding = new QuillBinding(ytext, quill);
    const provider = new WebsocketProvider(WS_URL, docId, ydoc);

    provider.on('status', ({ status }) => {
      console.log(`WebSocket status: ${status}`);
    });

    provider.on('connection-error', (event) => {
      console.error('Collaborative connection failed:', event);
    });

    return () => {
      provider.destroy();
      binding.destroy();
      ydoc.destroy();
      // Quill owns DOM listeners on the editor element. Clear it before
      // another document is mounted into the same React component.
      if (editorRef.current) {
        const toolbar = editorRef.current.previousElementSibling;
        if (toolbar?.classList.contains('ql-toolbar')) {
          toolbar.remove();
        }
        editorRef.current.innerHTML = '';
        editorRef.current.classList.remove('ql-container', 'ql-snow');
      }
    };
  }, [docId]);

  return <div ref={editorRef} className="h-[90vh] bg-white" />;
};

export default Editor;
