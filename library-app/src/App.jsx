import { useEffect, useState } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { supabase } from './lib/supabase'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Books from './pages/Books'
import BookForm from './pages/BookForm'
import Learners from './pages/Learners'
import LearnerForm from './pages/LearnerForm'
import Checkout from './pages/Checkout'
import Return from './pages/Return'
import Reports from './pages/Reports'
import Attendance from './pages/Attendance'

function AuthGuard({ session, children }) {
  if (!session) return <Navigate to="/login" replace />
  return children
}

export default function App() {
  const [session, setSession] = useState(undefined) // undefined = loading

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, s) => setSession(s))
    return () => subscription.unsubscribe()
  }, [])

  if (session === undefined) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-brand-navy">
        <div className="text-white text-center">
          <img src="/icons/icon-192.png" alt="L2L" className="h-16 w-auto mx-auto mb-2" />
          <div className="text-lg font-semibold">L2L Library</div>
          <div className="text-white/50 text-sm mt-1">Loading…</div>
        </div>
      </div>
    )
  }

  return (
    <Router>
      <Routes>
        <Route path="/login" element={
          session ? <Navigate to="/" replace /> : <Login onLogin={setSession} />
        } />
        <Route path="/*" element={
          <AuthGuard session={session}>
            <Layout>
              <Routes>
                <Route path="/"                  element={<Dashboard />} />
                <Route path="/books"              element={<Books />} />
                <Route path="/books/new"          element={<BookForm />} />
                <Route path="/books/:id/edit"     element={<BookForm />} />
                <Route path="/learners"           element={<Learners />} />
                <Route path="/learners/new"       element={<LearnerForm />} />
                <Route path="/learners/:id/edit"  element={<LearnerForm />} />
                <Route path="/checkout"           element={<Checkout />} />
                <Route path="/return"             element={<Return />} />
                <Route path="/attendance"         element={<Attendance />} />
                <Route path="/reports"            element={<Reports />} />
                <Route path="*"                   element={<Navigate to="/" replace />} />
              </Routes>
            </Layout>
          </AuthGuard>
        } />
      </Routes>
    </Router>
  )
}
