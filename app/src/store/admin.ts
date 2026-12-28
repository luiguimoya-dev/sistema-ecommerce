import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { api, setAuthToken, setOnUnauthorized } from '../lib/api'

export interface AdminUser { sub: string; email: string; username?: string; name: string; role: 'ADMIN' | 'STAFF' }

interface AdminState {
  token: string | null
  user: AdminUser | null
  login: (usuario: string, password: string) => Promise<void>
  setUsername: (username: string) => void
  setToken: (token: string) => void
  logout: () => void
}

/** Sesión del panel. El token caduca a las 12 h; ante un 401 se cierra la sesión sola. */
export const useAdmin = create<AdminState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      login: async (usuario, password) => {
        const res = await api<{ token: string; user: AdminUser }>('/api/auth/login', { method: 'POST', json: { usuario, password } })
        setAuthToken(res.token)
        set({ token: res.token, user: res.user })
      },
      setUsername: (username) => set((st) => (st.user ? { user: { ...st.user, username } } : st)),
      setToken: (token) => {
        setAuthToken(token)
        set({ token })
      },
      logout: () => {
        setAuthToken(null)
        set({ token: null, user: null })
      },
    }),
    {
      name: 'admin-session',
      onRehydrateStorage: () => (state) => setAuthToken(state?.token ?? null),
    },
  ),
)

setOnUnauthorized(() => useAdmin.getState().logout())
