import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, BookOpen, BookMarked, Undo2, Users, BarChart3, LogOut, ClipboardList
} from 'lucide-react'
import { supabase } from '../lib/supabase'

const NAV = [
  { to: '/',           icon: LayoutDashboard, label: 'Home'    },
  { to: '/books',      icon: BookOpen,        label: 'Books'   },
  { to: '/checkout',   icon: BookMarked,      label: 'Checkout', primary: true },
  { to: '/attendance', icon: ClipboardList,   label: 'Attend'  },
  { to: '/learners',   icon: Users,           label: 'Learners'},
]

export default function Layout({ children }) {
  const location = useLocation()
  const title = pageTitles[location.pathname] || 'L2L Library'

  return (
    <div className="flex flex-col h-screen max-w-lg mx-auto bg-gray-50">
      {/* Top bar */}
      <header className="bg-brand-navy text-white px-4 py-3 flex items-center justify-between shrink-0 shadow-sm">
        <div className="flex items-center gap-3">
          <img src="/icons/icon-192.png" alt="L2L Logo" className="h-10 w-auto" />
          <div>
            <div className="text-base font-bold leading-tight">{title}</div>
            <div className="text-white/50 text-xs">Ladder to Learning</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <NavLink to="/reports" className="p-2 rounded-lg hover:bg-brand-navy-dark transition-colors">
            <BarChart3 size={20} />
          </NavLink>
          <button
            onClick={() => supabase.auth.signOut()}
            className="p-2 rounded-lg hover:bg-brand-navy-dark transition-colors"
          >
            <LogOut size={20} />
          </button>
        </div>
      </header>

      {/* Page content */}
      <main className="flex-1 overflow-y-auto scroll-area px-4 pt-4 pb-2">
        {children}
      </main>

      {/* Bottom navigation */}
      <nav className="shrink-0 bg-white border-t border-gray-100 shadow-lg pb-safe">
        <div className="flex items-end justify-around px-2 pt-1 pb-2">
          {NAV.map(({ to, icon: Icon, label, primary }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                primary
                  ? `flex flex-col items-center -mt-5 ${isActive ? 'opacity-100' : 'opacity-90'}`
                  : `flex flex-col items-center px-3 py-1 rounded-xl transition-colors
                     ${isActive ? 'text-brand-orange' : 'text-gray-400'}`
              }
            >
              {({ isActive }) =>
                primary ? (
                  <>
                    <div className={`w-14 h-14 rounded-full flex items-center justify-center shadow-lg
                      ${isActive ? 'bg-brand-orange-dark' : 'bg-brand-orange'}`}>
                      <Icon size={24} className="text-white" />
                    </div>
                    <span className="text-xs mt-1 text-brand-orange font-medium">{label}</span>
                  </>
                ) : (
                  <>
                    <Icon size={22} />
                    <span className="text-xs mt-0.5 font-medium">{label}</span>
                  </>
                )
              }
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}

const pageTitles = {
  '/':           'Dashboard',
  '/books':      'Books',
  '/books/new':  'Add Book',
  '/learners':   'Learners',
  '/learners/new': 'Add Learner',
  '/checkout':   'Checkout',
  '/return':     'Return',
  '/attendance': 'Attendance',
  '/reports':    'Reports',
}
