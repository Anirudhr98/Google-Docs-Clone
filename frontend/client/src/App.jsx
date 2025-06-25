// src/App.jsx
import React from 'react'
import { Routes, Route } from 'react-router-dom'
import Home from './pages/Home'
import DocPage from './pages/DocPage'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/docs/:id" element={<DocPage />} />
    </Routes>
  )
}

export default App
