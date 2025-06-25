// src/pages/DocPage.jsx
import React from 'react'
import { useParams } from 'react-router-dom'
import Editor from '../components/Editor'

const DocPage = () => {
  const { id } = useParams()

  return (
    <div className="p-4">
      <h2 className="text-2xl font-semibold mb-4">Collaborative Editor</h2>
      <Editor docId={id} />
    </div>
  )
}

export default DocPage
