import { useState } from 'react'
import { CheckCircle, X, Search, AlertTriangle } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { returnBook } from '../lib/db'
import { format, parseISO, isPast } from 'date-fns'

const CONDITIONS = ['good', 'fair', 'poor', 'damaged']

export default function Return() {
  const [search, setSearch]       = useState('')
  const [results, setResults]     = useState([])
  const [selected, setSelected]   = useState(null)
  const [conditionIn, setCondIn]  = useState('good')
  const [isLost, setIsLost]       = useState(false)
  const [isDamaged, setIsDamaged] = useState(false)
  const [notes, setNotes]         = useState('')
  const [saving, setSaving]       = useState(false)
  const [error, setError]         = useState('')
  const [success, setSuccess]     = useState(null)
  const [searching, setSearching] = useState(false)

  async function handleSearch() {
    if (!search.trim()) return
    setSearching(true)
    const { data } = await supabase
      .from('transactions')
      .select(`
        id, transaction_code, checkout_date, due_date, status,
        learners(id, name, learner_code),
        books(id, title, book_code, reading_level)
      `)
      .is('return_date', null)
      .ilike('learners.name', `%${search}%`)
      .order('checkout_date', { ascending: false })
      .limit(10)

    setResults((data || []).filter(d => d.learners))
    setSearching(false)
  }

  async function handleReturn(e) {
    e.preventDefault()
    if (!selected) return
    setError('')
    setSaving(true)
    try {
      await returnBook({
        transactionId: selected.id,
        conditionIn,
        isLost,
        isDamaged,
        notes
      })
      setSuccess({
        code:    selected.transaction_code,
        learner: selected.learners?.name,
        book:    selected.books?.title,
        isLost
      })
      setSelected(null)
      setResults([])
      setSearch('')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
        <div className={`w-20 h-20 rounded-full flex items-center justify-center mb-4
          ${success.isLost ? 'bg-red-100' : 'bg-green-100'}`}>
          {success.isLost
            ? <AlertTriangle size={40} className="text-red-600" />
            : <CheckCircle size={40} className="text-green-600" />}
        </div>
        <h2 className="text-xl font-bold text-gray-900">
          {success.isLost ? 'Marked as Lost' : 'Book Returned!'}
        </h2>
        <div className="mt-3 card w-full text-left space-y-2">
          <Row label="Transaction" value={success.code} mono />
          <Row label="Learner"     value={success.learner} />
          <Row label="Book"        value={success.book} />
        </div>
        <button className="btn-primary mt-5 max-w-xs" onClick={() => setSuccess(null)}>
          Process Another Return
        </button>
      </div>
    )
  }

  return (
    <div className="pb-6 space-y-5">
      <h1 className="page-header">Return a Book</h1>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-red-700 text-sm">
          {error}
        </div>
      )}

      {/* Search */}
      {!selected && (
        <div className="card space-y-3">
          <div className="font-semibold text-sm text-gray-700">Search by Learner Name</div>
          <div className="flex gap-2">
            <input
              className="input flex-1"
              placeholder="Type learner name…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
            />
            <button
              type="button"
              onClick={handleSearch}
              disabled={searching}
              className="shrink-0 p-3 bg-brand-navy text-white rounded-xl"
            >
              <Search size={20} />
            </button>
          </div>

          {results.length > 0 && (
            <div className="space-y-2">
              {results.map(txn => {
                const overdue = isPast(parseISO(txn.due_date))
                return (
                  <button
                    key={txn.id}
                    onClick={() => setSelected(txn)}
                    className={`w-full text-left rounded-xl p-3 border transition-colors
                      ${overdue
                        ? 'bg-red-50 border-red-200 hover:bg-red-100'
                        : 'bg-gray-50 border-gray-100 hover:bg-brand-navy/5'}`}
                  >
                    <div className="font-semibold text-sm text-gray-900">{txn.learners?.name}</div>
                    <div className="text-xs text-gray-600 mt-0.5">{txn.books?.title}</div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="font-mono text-xs text-gray-400">{txn.transaction_code}</span>
                      <span className={`text-xs font-medium ${overdue ? 'text-red-600' : 'text-gray-500'}`}>
                        Due: {format(parseISO(txn.due_date), 'dd MMM yyyy')}
                        {overdue && ' — OVERDUE'}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          )}

          {searching && (
            <div className="text-center text-sm text-gray-400 py-2">Searching…</div>
          )}
        </div>
      )}

      {/* Return form */}
      {selected && (
        <form onSubmit={handleReturn} className="space-y-4">
          {/* Transaction summary */}
          <div className="card bg-brand-navy/5 border-brand-navy/10">
            <div className="flex items-start justify-between">
              <div>
                <div className="font-bold text-gray-900">{selected.books?.title}</div>
                <div className="text-xs text-gray-500 mt-0.5">
                  {selected.books?.book_code} · {selected.books?.reading_level}
                </div>
                <div className="text-sm text-gray-700 mt-1">
                  Borrowed by <strong>{selected.learners?.name}</strong>
                </div>
                <div className="text-xs text-gray-500 mt-0.5">
                  Checked out: {format(parseISO(selected.checkout_date), 'dd MMM yyyy')}
                </div>
                {isPast(parseISO(selected.due_date)) && (
                  <div className="mt-1 text-xs text-red-600 font-medium">
                    ⚠ Overdue since {format(parseISO(selected.due_date), 'dd MMM yyyy')}
                  </div>
                )}
              </div>
              <button type="button" onClick={() => setSelected(null)} className="text-gray-400">
                <X size={18} />
              </button>
            </div>
          </div>

          <div className="card space-y-4">
            <div className="font-semibold text-sm text-gray-700">Return Details</div>

            <div>
              <label className="label">Book Condition on Return</label>
              <select className="input" value={conditionIn}
                onChange={e => {
                  setCondIn(e.target.value)
                  setIsDamaged(e.target.value === 'damaged')
                }}>
                {CONDITIONS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-xl border border-red-200 bg-red-50">
              <input
                type="checkbox"
                id="lost"
                checked={isLost}
                onChange={e => setIsLost(e.target.checked)}
                className="w-5 h-5 rounded text-red-600"
              />
              <label htmlFor="lost" className="text-sm font-medium text-red-800">
                Book is lost (cannot be returned)
              </label>
            </div>

            <div>
              <label className="label">Notes</label>
              <textarea className="input" rows={2} value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="e.g. pages torn, cover missing…" />
            </div>
          </div>

          <button type="submit" disabled={saving} className={saving ? 'btn-primary opacity-50' : 'btn-primary'}>
            {saving ? 'Processing…' : isLost ? 'Mark as Lost' : 'Confirm Return'}
          </button>
        </form>
      )}
    </div>
  )
}

function Row({ label, value, mono }) {
  return (
    <div className="flex justify-between items-center py-1 border-b border-gray-50 last:border-0">
      <span className="text-xs text-gray-500">{label}</span>
      <span className={`text-sm font-medium text-gray-900 ${mono ? 'font-mono' : ''}`}>{value}</span>
    </div>
  )
}
