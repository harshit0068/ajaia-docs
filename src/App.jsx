import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import { useUser } from './userContext.jsx'
import DocumentList from './DocumentList.jsx'
import Editor from './Editor.jsx'
import './App.css'

function UserSwitcher() {
  const { users, currentUser, switchUser } = useUser()
  if (!currentUser) return null

  return (
    <div style={{ padding: '10px 20px', borderBottom: '1px solid #ddd' }}>
      Logged in as:{' '}
      <select
        value={currentUser.id}
        onChange={(e) => {
          const user = users.find((u) => u.id === e.target.value)
          switchUser(user)
        }}
      >
        {users.map((u) => (
          <option key={u.id} value={u.id}>
            {u.name}
          </option>
        ))}
      </select>
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <UserSwitcher />
      <Routes>
        <Route path="/" element={<DocumentList />} />
        <Route path="/document/:id" element={<Editor />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App