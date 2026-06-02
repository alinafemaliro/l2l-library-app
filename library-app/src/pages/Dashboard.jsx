import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Users, AlertTriangle, BookMarked, Undo2, Plus, ClipboardList } from 'lucide-react'
import { getDashboardStats, getRecentTransactions } from '../lib/db'
import { format, parseISO } from 'date-fns'

function StatCard({ icon: Icon, label, value, color = 'blue', sub }) {
  const colors = {
    blue:   'bg-brand-navy/10 text-brand-navy',
    green:  'bg-green-100 text-green-600',
    amber:  'bg-amber-100 text-amber-600',
    red:    'bg-red-100 text-red-600',
    orange: 'bg-brand-orange/10 text-brand-orange',
  }
  return (
    <div className="stat-card">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${colors[color]}`}>
        <Icon size={20} />
      </div>
      <div className="text-2xl font-bold text-gray-900 mt-1">{value ?? '—'}</div>
      <div className="text-xs text-gray-500 font-medium">{label}</div>
      {sub && <div className="text-xs text-gray-400">{sub}</div>}
    </div>
  )
}

function LevelBadge({ level }) {
  const map = {
    Beginner:  'level-badge-beginner',
    Letter:    'level-badge-letter',
    Word:      'level-badge-word',
    Paragraph: 'level-badge-paragraph',
    Story:     'level-badge-story',
  }
  if (!level) return null
  return <span className={map[level] || 'badge bg-gray-100 text-gray-600'}>{level}</span>
}

export default function Dashboard() {
  const [stats, setStats]       = useState(null)
  const [recent, setRecent]     = useState([])
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    Promise.all([getDashboardStats(), getRecentTransactions(6)])
      .then(([s, r]) => { setStats(s); setRecent(r) })
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <LoadingSkeleton />

  return (
    <div className="space-y-5 pb-4">
      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard icon={BookOpen}      label="Total Books"     value={stats?.totalBooks}      color="blue" />
        <StatCard icon={Users}         label="Learners"        value={stats?.totalLearners}   color="green" />
        <StatCard icon={ClipboardList} label="Today's Visits"  value={stats?.todayAttendance} color="orange" />
        <StatCard icon={BookMarked}    label="Active Loans"    value={stats?.activeLoans}     color="blue"
          sub={`${stats?.availableBooks} available`} />
        <StatCard icon={AlertTriangle} label="Overdue"         value={stats?.overdueLoans}    color="red"
          sub={`${stats?.lostBooks} lost`} />
      </div>

      {/* Quick actions */}
      <div>
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Quick Actions</h2>
        <div className="grid grid-cols-2 gap-3">
          <Link to="/checkout" className="card flex items-center gap-3 active:bg-brand-navy/5">
            <div className="w-10 h-10 bg-brand-navy/10 rounded-xl flex items-center justify-center">
              <BookMarked size={18} className="text-brand-navy" />
            </div>
            <span className="font-semibold text-sm text-gray-800">Checkout</span>
          </Link>
          <Link to="/return" className="card flex items-center gap-3 active:bg-green-50">
            <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
              <Undo2 size={18} className="text-green-600" />
            </div>
            <span className="font-semibold text-sm text-gray-800">Return</span>
          </Link>
          <Link to="/attendance" className="card flex items-center gap-3 active:bg-brand-orange/5">
            <div className="w-10 h-10 bg-brand-orange/10 rounded-xl flex items-center justify-center">
              <ClipboardList size={18} className="text-brand-orange" />
            </div>
            <span className="font-semibold text-sm text-gray-800">Attendance</span>
          </Link>
          <Link to="/learners/new" className="card flex items-center gap-3 active:bg-amber-50">
            <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center">
              <Users size={18} className="text-amber-600" />
            </div>
            <span className="font-semibold text-sm text-gray-800">Add Learner</span>
          </Link>
        </div>
      </div>

      {/* Recent activity */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Recent Activity</h2>
        </div>
        <div className="space-y-2">
          {recent.length === 0 && (
            <div className="card text-center text-sm text-gray-400 py-6">No transactions yet</div>
          )}
          {recent.map(txn => (
            <div key={txn.id} className="card flex items-start gap-3">
              <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 mt-0.5
                ${txn.return_date ? 'bg-green-100' : 'bg-brand-navy/10'}`}>
                {txn.return_date
                  ? <Undo2 size={15} className="text-green-600" />
                  : <BookMarked size={15} className="text-brand-navy" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm text-gray-900 truncate">
                  {txn.learners?.name}
                </div>
                <div className="text-xs text-gray-500 truncate">{txn.books?.title}</div>
                <div className="flex items-center gap-2 mt-1">
                  <LevelBadge level={txn.books?.reading_level} />
                  <span className="text-xs text-gray-400">
                    {txn.return_date
                      ? `Returned ${format(parseISO(txn.return_date), 'd MMM')}`
                      : `Borrowed ${format(parseISO(txn.checkout_date), 'd MMM')}`}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function LoadingSkeleton() {
  return (
    <div className="space-y-5 animate-pulse">
      <div className="grid grid-cols-2 gap-3">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="card h-24 bg-gray-100" />
        ))}
      </div>
      <div className="space-y-2">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="card h-16 bg-gray-100" />
        ))}
      </div>
    </div>
  )
}
