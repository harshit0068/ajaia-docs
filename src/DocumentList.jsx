import { useEffect, useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from './supabaseClient'
import { useUser } from './userContext.jsx'

function DocumentList() {
  const { currentUser } = useUser()
  const [ownedDocs, setOwnedDocs] = useState([])
  const [sharedDocs, setSharedDocs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const navigate = useNavigate()
  const fileInputRef = useRef(null)

  useEffect(() => {
    if (!currentUser) return
    loadDocuments()
  }, [currentUser])

  async function loadDocuments() {
    setLoading(true)
    setError(null)

    const { data: owned, error: ownedError } = await supabase
      .from('documents')
      .select('*')
      .eq('owner_id', currentUser.id)
      .order('updated_at', { ascending: false })

    if (ownedError) {
      setError('Failed to load your documents.')
      setLoading(false)
      return
    }

    const { data: shares, error: sharesError } = await supabase
      .from('document_shares')
      .select('document_id, documents(*)')
      .eq('shared_with_id', currentUser.id)

    if (sharesError) {
      setError('Failed to load shared documents.')
      setLoading(false)
      return
    }

    setOwnedDocs(owned || [])
    setSharedDocs((shares || []).map((s) => s.documents).filter(Boolean))
    setLoading(false)
  }

  async function createDocument() {
    const { data, error } = await supabase
      .from('documents')
      .insert({ title: 'Untitled', owner_id: currentUser.id, content: {} })
      .select()
      .single()

    if (error) {
      setError('Failed to create document.')
      return
    }
    navigate(`/document/${data.id}`)
  }

  function textToTiptapJSON(text) {
    const lines = text.split('\n').filter((line) => line.length > 0)
    if (lines.length === 0) {
      return { type: 'doc', content: [{ type: 'paragraph' }] }
    }
    return {
      type: 'doc',
      content: lines.map((line) => ({
        type: 'paragraph',
        content: [{ type: 'text', text: line }],
      })),
    }
  }

  function handleFileButtonClick() {
    fileInputRef.current?.click()
  }

  async function handleFileChange(e) {
    const file = e.target.files[0]
    if (!file) return

    const allowedExtensions = ['.txt', '.md']
    const isAllowed = allowedExtensions.some((ext) => file.name.toLowerCase().endsWith(ext))
    if (!isAllowed) {
      setError('Only .txt and .md files are supported.')
      e.target.value = ''
      return
    }

    setError(null)
    const text = await file.text()
    const content = textToTiptapJSON(text)
    const titleFromFile = file.name.replace(/\.(txt|md)$/i, '')

    const { data, error } = await supabase
      .from('documents')
      .insert({ title: titleFromFile, owner_id: currentUser.id, content })
      .select()
      .single()

    e.target.value = ''

    if (error) {
      setError('Failed to import file.')
      return
    }
    navigate(`/document/${data.id}`)
  }

  if (!currentUser || loading) return <div style={{ padding: 20 }}>Loading...</div>

  return (
    <div style={{ padding: 20, maxWidth: 700, margin: '0 auto' }}>
      <h1>My Documents</h1>
      {error && <p style={{ color: 'red' }}>{error}</p>}

      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        <button onClick={createDocument}>+ New Document</button>
        <button onClick={handleFileButtonClick}>Import file</button>
        <input
          type="file"
          accept=".txt,.md"
          ref={fileInputRef}
          onChange={handleFileChange}
          style={{ display: 'none' }}
        />
      </div>
      <p style={{ fontSize: 12, color: '#888' }}>Supports .txt and .md files only.</p>

      <h2 style={{ marginTop: 30 }}>Owned by me</h2>
      {ownedDocs.length === 0 && <p>No documents yet.</p>}
      <ul>
        {ownedDocs.map((doc) => (
          <li key={doc.id}>
            <a href={`/document/${doc.id}`} onClick={(e) => { e.preventDefault(); navigate(`/document/${doc.id}`) }}>
              {doc.title}
            </a>
          </li>
        ))}
      </ul>

      <h2 style={{ marginTop: 30 }}>Shared with me</h2>
      {sharedDocs.length === 0 && <p>No shared documents.</p>}
      <ul>
        {sharedDocs.map((doc) => (
          <li key={doc.id}>
            <a href={`/document/${doc.id}`} onClick={(e) => { e.preventDefault(); navigate(`/document/${doc.id}`) }}>
              {doc.title}
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default DocumentList