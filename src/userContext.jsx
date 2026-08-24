import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from './supabaseClient'

const UserContext = createContext()

export function UserProvider({ children }) {
  const [users, setUsers] = useState([])
  const [currentUser, setCurrentUser] = useState(null)

  useEffect(() => {
    async function loadUsers() {
      const { data, error } = await supabase.from('users').select('*')
      if (error) {
        console.error('Failed to load users:', error)
        return
      }
      setUsers(data)
      const savedId = localStorage.getItem('currentUserId')
      const found = data.find((u) => u.id === savedId)
      setCurrentUser(found || data[0])
    }
    loadUsers()
  }, [])

  function switchUser(user) {
    setCurrentUser(user)
    localStorage.setItem('currentUserId', user.id)
  }

  return (
    <UserContext.Provider value={{ users, currentUser, switchUser }}>
      {children}
    </UserContext.Provider>
  )
}

export function useUser() {
  return useContext(UserContext)
}