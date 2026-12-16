import React, { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

const Home = () => {
  const [documents, setDocuments] = useState([]);
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const navigate = useNavigate();

  const fetchDocs = useCallback(async () => {
    try {
      const response = await axios.get(`${API_URL}/api/documents`);
      setDocuments(response.data);
      setError('');
    } catch (requestError) {
      console.error('Failed to load documents:', requestError);
      setError('Could not load documents. Check that the backend is running.');
    }
  }, []);

  const createDoc = async (event) => {
    event.preventDefault();
    if (isCreating) return;

    setIsCreating(true);
    setError('');

    try {
      const response = await axios.post(`${API_URL}/api/documents`, {
        title: title.trim() || 'Untitled Document',
      });
      navigate(`/docs/${response.data._id}`);
    } catch (requestError) {
      console.error('Failed to create document:', requestError);
      setError('Could not create the document. Please try again.');
    } finally {
      setIsCreating(false);
    }
  };

  useEffect(() => {
    fetchDocs();
  }, [fetchDocs]);

  return (
    <main className="p-8">
      <h1 className="mb-4 text-3xl font-bold">My Documents</h1>

      <form onSubmit={createDoc} className="mb-4 flex gap-2">
        <input
          className="rounded border px-2 py-1"
          placeholder="Document title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={120}
        />
        <button
          type="submit"
          disabled={isCreating}
          className="rounded bg-blue-500 px-4 py-1 text-white disabled:opacity-50"
        >
          {isCreating ? 'Creating…' : 'Create'}
        </button>
      </form>

      {error && <p role="alert" className="mb-4 text-red-600">{error}</p>}

      <ul className="list-disc pl-5">
        {documents.map((document) => (
          <li key={document._id}>
            <Link to={`/docs/${document._id}`} className="text-blue-600 underline">
              {document.title}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
};

export default Home;
