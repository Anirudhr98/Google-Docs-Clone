// src/pages/Home.jsx
import React from 'react'
import { useEffect, useState } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'

const Home = () => {
  const [documents, setDocuments] = useState([])
  const [title, setTitle] = useState('')
  const navigate = useNavigate()

  const fetchDocs = async () => {
    const res = await axios.get('http://localhost:4000/api/documents')
    setDocuments(res.data)
  }

  const createDoc = async () => {
    const res = await axios.post('http://localhost:4000/api/documents', { title })
    navigate(`/docs/${res.data._id}`)
  }

  useEffect(() => {
    fetchDocs()
  }, [])

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold mb-4">My Documents</h1>

      <div className="flex gap-2 mb-4">
        <input
          className="border px-2 py-1 rounded"
          placeholder="Document title"
          value={title}
          onChange={e => setTitle(e.target.value)}
        />
        <button onClick={createDoc} className="bg-blue-500 text-white px-4 py-1 rounded">
          Create
        </button>
      </div>

      <ul className="list-disc pl-5">
        {documents.map(doc => (
          <li key={doc._id}>
            <a href={`/docs/${doc._id}`} className="text-blue-600 underline">
              {doc.title}
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default Home
