import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { format, parseISO } from 'date-fns'

const levelColors = {
  Beginner:  'bg-red-100 text-red-700',
  Letter:    'bg-orange-100 text-orange-700',
  Word:      'bg-yellow-100 text-yellow-700',
  Paragraph: 'bg-blue-100 text-blue-700',
  Story:     'bg-green-100 text-green-700',
}

export default function Reports() {
  const [tab, setTab]         = useState('overview')
  const [loading, setLoading] = useState(true)
  const [data, setData]       = useState({
    overdue: [], topBooks: [], topLearners: [], lost: [], tarl: []
  })

  useEffect(() => {
    loadAll()
  }, [])

  async function loadAll() {
    setLoading(true)
    const [overdueRes, transactionsRes, learnersRes, lostRes] = await Promise.all([
      // Overdue loans
      supabase.from('active_loans').select('*').gt('days_overdue', 0).order('days_overdue', { ascending: false }).limit(20),
      // All transactions for top books
      supabase.from('transactions').select('book_id, books(title, book_code, reading_level)').not('book_id', 'is', null),
      // Learner activity
      supabase.from('learner_reading_activity').select('*').order('total_borrows', { ascending: false }).limit(15),
      // Lost books
      supabase.from('books').select('*, schools(name)').eq('status', 'lost').order('created_at', { ascending: false })
    ])

    // Tally top borrowed books
    const bookCounts = {}
    ;(transactionsRes.data || []).forEach(t => {
      if (!t.books) return
      const k = t.book_id
      bookCounts[k] = bookCounts[k] || { ...t.books, count: 0 }
      bookCounts[k].count++
    })
    const topBooks = Object.values(bookCounts).sort((a, b) => b.count - a.count).slice(0, 10)

    setData({
      overdue:     overdueRes.data  || [],
      topBooks,
      topLearners: learnersRes.data || [],
      lost:        lostRes.data     || [],
    })
    setLoading(false)
  }

  const TABS = [
    { id: 'overview',  label: 'Overview'  },
    { id: 'overdue',   label: 'Overdue'   },
    { id: 'topbooks',  label: 'Top Books' },
    { id: 'learners',  label: 'Readers'   },
    { id: 'lost',      label: 'Lost'      },
    { id: 'tarl',      label: 'TaRL Link' },
  ]

  return (
    <div className="pb-6 space-y-4">
      <h1 className="page-header">Reports</h1>

      {/* Tab bar */}
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors
              ${tab === t.id ? 'bg-brand-navy text-white' : 'bg-white border border-gray-200 text-gray-600'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {loading && <div className="text-center text-gray-400 py-10">Loading reports…</div>}

      {/* Overview */}
      {!loading && tab === 'overview' && (
        <div className="space-y-3">
          <SummaryCard title="Overdue Loans"      value={data.overdue.length}     color="red"   unit="loans" />
          <SummaryCard title="Most Borrowed Book"
            value={data.topBooks[0]?.title || '—'}
            sub={data.topBooks[0] ? `${data.topBooks[0].count} borrows` : ''}
            color="blue" />
          <SummaryCard title="Most Active Reader"
            value={data.topLearners[0]?.learner_name || '—'}
            sub={data.topLearners[0] ? `${data.topLearners[0].total_borrows} books borrowed` : ''}
            color="green" />
          <SummaryCard title="Lost Books"         value={data.lost.length}         color="amber" unit="books" />
        </div>
      )}

      {/* Overdue */}
      {!loading && tab === 'overdue' && (
        <div className="space-y-2">
          {data.overdue.length === 0 && <Empty message="No overdue loans" />}
          {data.overdue.map(loan => (
            <div key={loan.id} className="card border-l-4 border-red-400">
              <div className="font-semibold text-sm text-gray-900">{loan.learner_name}</div>
              <div className="text-xs text-gray-600 mt-0.5">{loan.book_title}</div>
              <div className="flex items-center gap-3 mt-2">
                <span className="text-xs font-mono text-gray-400">{loan.transaction_code}</span>
                <span className="text-xs text-red-600 font-semibold">
                  {loan.days_overdue} day{loan.days_overdue !== 1 ? 's' : ''} overdue
                </span>
                <span className="text-xs text-gray-500">Due: {format(parseISO(loan.due_date), 'dd MMM')}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Top Books */}
      {!loading && tab === 'topbooks' && (
        <div className="space-y-2">
          {data.topBooks.length === 0 && <Empty message="No borrowing data yet" />}
          {data.topBooks.map((book, i) => (
            <div key={book.book_id || i} className="card flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-brand-navy/10 flex items-center justify-center
                text-brand-navy font-bold text-sm shrink-0">
                {i + 1}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm text-gray-900 truncate">{book.title}</div>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="font-mono text-xs text-gray-400">{book.book_code}</span>
                  {book.reading_level && (
                    <span className={`badge ${levelColors[book.reading_level] || 'bg-gray-100 text-gray-600'}`}>
                      {book.reading_level}
                    </span>
                  )}
                </div>
              </div>
              <div className="shrink-0 text-right">
                <div className="text-lg font-bold text-brand-orange">{book.count}</div>
                <div className="text-xs text-gray-400">borrows</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Top Learners */}
      {!loading && tab === 'learners' && (
        <div className="space-y-2">
          {data.topLearners.length === 0 && <Empty message="No learner data yet" />}
          {data.topLearners.map((l, i) => (
            <div key={l.learner_id} className="card flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center
                text-green-700 font-bold text-sm shrink-0">
                {i + 1}
              </div>
              <div className="flex-1">
                <div className="font-semibold text-sm text-gray-900">{l.learner_name}</div>
                <div className="text-xs text-gray-500">{l.school_name}</div>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {l.tarl_literacy_level && (
                    <span className={`badge ${levelColors[l.tarl_literacy_level] || 'bg-gray-100 text-gray-600'}`}>
                      Lit: {l.tarl_literacy_level}
                    </span>
                  )}
                  {l.tarl_numeracy_level && (
                    <span className="badge bg-gray-100 text-gray-600">Num: {l.tarl_numeracy_level}</span>
                  )}
                </div>
              </div>
              <div className="shrink-0 text-right">
                <div className="text-lg font-bold text-green-600">{l.total_borrows}</div>
                <div className="text-xs text-gray-400">borrowed</div>
                <div className="text-xs text-gray-400">{l.books_returned} returned</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Lost Books */}
      {!loading && tab === 'lost' && (
        <div className="space-y-2">
          {data.lost.length === 0 && <Empty message="No lost books" icon="✅" />}
          {data.lost.map(book => (
            <div key={book.id} className="card border-l-4 border-amber-400">
              <div className="font-semibold text-sm text-gray-900">{book.title}</div>
              <div className="text-xs text-gray-500">{book.author}</div>
              <div className="flex items-center gap-3 mt-2">
                <span className="font-mono text-xs text-gray-400">{book.book_code}</span>
                {book.schools?.name && (
                  <span className="text-xs text-gray-500">{book.schools.name}</span>
                )}
                {book.cost && (
                  <span className="text-xs text-amber-700 font-medium">MWK {book.cost}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TaRL Linkage */}
      {!loading && tab === 'tarl' && (
        <div className="space-y-3">
          <div className="card bg-brand-navy/5 border-brand-navy/10">
            <div className="font-semibold text-brand-navy text-sm mb-2">📊 Library → TaRL Impact</div>
            <p className="text-xs text-brand-navy/70 leading-relaxed">
              Learners are registered with their TaRL literacy and numeracy levels.
              Each book is tagged with a reading level matching TaRL stages.
              Track whether learners who borrow more books at their level
              progress faster in assessments.
            </p>
          </div>

          <div className="card">
            <div className="font-semibold text-sm text-gray-700 mb-3">Readers by TaRL Level</div>
            <div className="space-y-2">
              {['Beginner', 'Letter', 'Word', 'Paragraph', 'Story'].map(level => {
                const count = data.topLearners.filter(l => l.tarl_literacy_level === level).length
                return (
                  <div key={level} className="flex items-center gap-3">
                    <span className={`badge w-20 justify-center ${levelColors[level]}`}>{level}</span>
                    <div className="flex-1 bg-gray-100 rounded-full h-2">
                      <div
                        className="bg-brand-orange h-2 rounded-full transition-all"
                        style={{ width: `${Math.min(100, (count / Math.max(data.topLearners.length, 1)) * 100)}%` }}
                      />
                    </div>
                    <span className="text-xs text-gray-500 w-8 text-right">{count}</span>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="card bg-amber-50 border-amber-100">
            <div className="text-xs text-amber-800 font-medium mb-1">Coming soon</div>
            <p className="text-xs text-amber-700">
              Full TaRL progression analysis — comparing midline vs endline assessment
              scores for learners with high vs low library engagement.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

function SummaryCard({ title, value, sub, color = 'blue', unit }) {
  const colors = { blue: 'text-brand-navy', green: 'text-green-600', red: 'text-red-600', amber: 'text-amber-600' }
  return (
    <div className="card flex items-center gap-4">
      <div className="flex-1">
        <div className="text-xs text-gray-500 font-medium uppercase tracking-wide">{title}</div>
        <div className={`text-xl font-bold mt-0.5 ${colors[color]}`}>
          {value} {unit && <span className="text-sm font-normal text-gray-400">{unit}</span>}
        </div>
        {sub && <div className="text-xs text-gray-400 mt-0.5">{sub}</div>}
      </div>
    </div>
  )
}

function Empty({ message, icon = '📚' }) {
  return (
    <div className="card text-center py-10 text-gray-400">
      <div className="text-4xl mb-2">{icon}</div>
      <div className="text-sm">{message}</div>
    </div>
  )
}
