import { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { supabase } from './supabaseClient'
import { useUser } from './userContext.jsx'

function Toolbar({ editor }) {
  if (!editor) return null

  return (
    <div style={{ borderBottom: '1px solid #ddd', padding: '8px 0', marginBottom: 10, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
      <button onClick={() => editor.chain().focus().toggleBold().run()} style={{ fontWeight: editor.isActive('bold') ? 'bold' : 'normal' }}>B</button>
      <button onClick={() => editor.chain().focus().toggleItalic().run()} style={{ fontStyle: 'italic' }}>I</button>
      <button onClick={() => editor.chain().focus().toggleUnderline().run()} style={{ textDecoration: 'underline' }}>U</button>
      <button onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}>H1</button>
      <button onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>H2</button>
      <button onClick={() => editor.chain().focus().toggleBulletList().run()}>• List</button>
      <button onClick={() => editor.chain().focus().toggleOrderedList().run()}>1. List</button>
    </div>
  )
}

function ShareModal({ documentId, onClose }) {
  const { users, currentUser } = useUser()
  const [shares, setShares] = useState([])
  const [error, setError] = useState(null)

  useEffect(() => {
    loadShares()
  }, [])

  async function loadShares() {
    const { data, error } = await supabase
      .from('document_shares')
      .select('shared_with_id')
      .eq('document_id', documentId)
    if (error) {
      setError('Failed to load current shares.')
      return
    }
    setShares(data.map((s) => s.shared_with_id))
  }

  async function shareWith(userId) {
    const { error } = await supabase
      .from('document_shares')
      .insert({ document_id: documentId, shared_with_id: userId })
    if (error) {
      setError('Failed to share document.')
      return
    }
    setShares([...shares, userId])
  }

  const otherUsers = users.filter((u) => u.id !== currentUser.id)

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ background: 'white', padding: 20, borderRadius: 8, minWidth: 300 }}>
        <h3>Share this document</h3>
        {error && <p style={{ color: 'red' }}>{error}</p>}
        {otherUsers.map((u) => (
          <div key={u.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}>
            <span>{u.name}</span>
            {shares.includes(u.id) ? (
              <span style={{ color: 'green' }}>Shared</span>
            ) : (
              <button onClick={() => shareWith(u.id)}>Share</button>
            )}
          </div>
        ))}
        <button onClick={onClose} style={{ marginTop: 15 }}>Close</button>
      </div>
    </div>
  )
}

function Editor() {
  const { id } = useParams()
  const { currentUser } = useUser()
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [saveStatus, setSaveStatus] = useState('saved')
  const [showShare, setShowShare] = useState(false)
  const saveTimeout = useRef(null)
  const hasLoadedContent = useRef(false)

  const editor = useEditor({
    extensions: [StarterKit],
    content: '',
    onUpdate: ({ editor }) => {
      setSaveStatus('unsaved')
      if (saveTimeout.current) clearTimeout(saveTimeout.current)
      saveTimeout.current = setTimeout(() => {
        saveContent(editor.getJSON())
      }, 800)
    },
  })

  useEffect(() => {
    if (!currentUser || !editor) return
    hasLoadedContent.current = false
    loadDocument()
  }, [id, currentUser, editor])

  async function loadDocument() {
    setLoading(true)
    setError(null)
    const { data, error } = await supabase
      .from('documents')
      .select('*')
      .eq('id', id)
      .single()

    if (error) {
      setError('Document not found or you do not have access.')
      setLoading(false)
      return
    }

    setTitle(data.title)
    if (editor && !hasLoadedContent.current) {
      if (data.content && Object.keys(data.content).length > 0) {
        editor.commands.setContent(data.content)
      }
      hasLoadedContent.current = true
    }
    setLoading(false)
  }

  async function saveContent(json) {
    const { error } = await supabase
      .from('documents')
      .update({ content: json, updated_at: new Date().toISOString() })
      .eq('id', id)
    setSaveStatus(error ? 'error' : 'saved')
  }

  async function saveTitle() {
    const { error } = await supabase
      .from('documents')
      .update({ title, updated_at: new Date().toISOString() })
      .eq('id', id)
    if (error) setError('Failed to save title.')
  }

  if (!currentUser || loading) return <div style={{ padding: 20 }}>Loading...</div>
  if (error) return <div style={{ padding: 20, color: 'red' }}>{error}</div>

  return (
    <div style={{ padding: 20, maxWidth: 700, margin: '0 auto' }}>
      <button onClick={() => navigate('/')} style={{ marginBottom: 10 }}>&larr; Back</button>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={saveTitle}
          style={{ fontSize: 22, fontWeight: 'bold', border: 'none', outline: 'none', width: '70%' }}
        />
        <div>
          <span style={{ marginRight: 10, fontSize: 12, color: '#888' }}>
            {saveStatus === 'saved' ? 'Saved' : saveStatus === 'unsaved' ? 'Saving...' : 'Error saving'}
          </span>
          <button onClick={() => setShowShare(true)}>Share</button>
        </div>
      </div>
      <Toolbar editor={editor} />
      <EditorContent editor={editor} style={{ minHeight: 300, border: '1px solid #ddd', padding: 10 }} />
      {showShare && <ShareModal documentId={id} onClose={() => setShowShare(false)} />}
    </div>
  )
}

export default Editor