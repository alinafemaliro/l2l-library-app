import { useState, useEffect } from 'react'
import { ScanLine, CheckCircle, X } from 'lucide-react'
import { searchLearners, getBookByCode, getStaff, checkout } from '../lib/db'
import SearchInput from '../components/SearchInput'
import QRScanner from '../components/QRScanner'
import { format, addDays } from 'date-fns'

const CONDITIONS = ['good', 'fair', 'poor']

export default function Checkout() {
  const [learner, setLearner]   = useState(null)
  const [bookCode, setBookCode] = useState('')
  const [book, setBook]         = useState(null)
  const [bookError, setBookError] = useState('')
  const [staff, setStaff]       = useState([])
  const [staffId, setStaffId]   = useState('')
  const [condition, setCondition] = useState('good')
  const [daysLoan, setDaysLoan] = useState(14)
  const [notes, setNotes]       = useState('')
  const [scanning, setScanning] = useState(false)
  const [saving, setSaving]     = useState(false)
  const [success, setSuccess]   = useState(null)
  const [error, setError]       = useState('')

  useEffect(() => { getStaff().then(setStaff) }, [])

  async function lookupBook(code) {
    if (!code.trim()) { setBook(null); return }
    setBookError('')
    const found = await getBookByCode(code.trim())
    if (!found) {
      setBook(null)
      setBookError(`Book "${code.toUpperCase()}" not found`)
    } else if (found.available_copies < 1) {
      setBook(found)
      setBookError(`"${found.title}" has no available copies`)
    } else {
      setBook(found)
    }
  }

  function handleQRScan(code) {
    setBookCode(code)
    lookupBook(code)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!learner) { setError('Please select a learner'); return }
    if (!book)    { setError('Please enter a valid book code'); return }
    if (book.available_copies < 1) { setError('This book is not available'); return }

    setError('')
    setSaving(true)
    try {
      const txn = await checkout({
        learnerId: learner.id,
        bookId:    book.id,
        staffId:   staffId || null,
        daysLoan:  parseInt(daysLoan),
        conditionOut: condition,
        notes
      })
      setSuccess({
        code:      txn.transaction_code,
        learner:   learner.name,
        book:      book.title,
        dueDate:   format(addDays(new Date(), parseInt(daysLoan)), 'dd MMM yyyy')
      })
      // Reset form
      setLearner(null); setBook(null); setBookCode(''); setNotes('')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-4">
          <CheckCircle size={40} className="text-green-600" />
        </div>
        <h2 className="text-xl font-bold text-gray-900">Checkout Successful!</h2>
        <div className="mt-3 card w-full text-left space-y-2">
          <Row label="Transaction" value={success.code} mono />
          <Row label="Learner"     value={success.learner} />
          <Row label="Book"        value={success.book} />
          <Row label="Due Date"    value={success.dueDate} />
        </div>
        <button className="btn-primary mt-5 max-w-xs" onClick={() => setSuccess(null)}>
          Checkout Another
        </button>
      </div>
    )
  }

  return (
    <div className="pb-6 space-y-5">
      <h1 className="page-header">Borrow a Book</h1>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-red-700 text-sm flex items-start gap-2">
          <X size={16} className="shrink-0 mt-0.5" />
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Step 1 — Learner */}
        <div className="card space-y-3">
          <div className="font-semibold text-sm text-gray-700">1. Select Learner</div>

          {learner ? (
            <div className="flex items-center gap-3 bg-brand-navy/5 rounded-xl p-3">
              <div className="w-10 h-10 rounded-full bg-brand-navy/20 flex items-center justify-center
                text-brand-navy font-bold text-sm shrink-0">
                {learner.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm text-gray-900">{learner.name}</div>
                <div className="text-xs text-gray-500">{learner.schools?.name} · {learner.learner_code}</div>
                {learner.tarl_literacy_level && (
                  <div className="text-xs text-brand-navy mt-0.5">
                    Lit: {learner.tarl_literacy_level} · Num: {learner.tarl_numeracy_level || '—'}
                  </div>
                )}
              </div>
              <button type="button" onClick={() => setLearner(null)} className="text-gray-400">
                <X size={18} />
              </button>
            </div>
          ) : (
            <SearchInput
              placeholder="Type learner name to search…"
              onSearch={q => searchLearners(q)}
              onSelect={setLearner}
              renderItem={l => (
                <div>
                  <div className="font-medium text-gray-900">{l.name}</div>
                  <div className="text-xs text-gray-500">{l.schools?.name} · {l.learner_code}</div>
                </div>
              )}
            />
          )}
        </div>

        {/* Step 2 — Book */}
        <div className="card space-y-3">
          <div className="font-semibold text-sm text-gray-700">2. Enter or Scan Book</div>

          <div className="flex gap-2">
            <input
              className="input flex-1"
              placeholder="Book code e.g. BK0001"
              value={bookCode}
              onChange={e => {
                setBookCode(e.target.value.toUpperCase())
                setBook(null)
                setBookError('')
              }}
              onBlur={() => lookupBook(bookCode)}
            />
            <button
              type="button"
              onClick={() => setScanning(true)}
              className="shrink-0 p-3 bg-brand-navy text-white rounded-xl"
            >
              <ScanLine size={20} />
            </button>
          </div>

          {bookError && <p className="text-red-600 text-xs">{bookError}</p>}

          {book && !bookError && (
            <div className="bg-green-50 rounded-xl p-3 flex items-start gap-2">
              <CheckCircle size={16} className="text-green-600 mt-0.5 shrink-0" />
              <div>
                <div className="font-semibold text-sm text-gray-900">{book.title}</div>
                <div className="text-xs text-gray-500">{book.author} · {book.reading_level}</div>
                <div className="text-xs text-green-700 mt-0.5">
                  {book.available_copies} of {book.total_copies} copies available
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Step 3 — Details */}
        <div className="card space-y-3">
          <div className="font-semibold text-sm text-gray-700">3. Loan Details</div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Loan Period</label>
              <select className="input" value={daysLoan} onChange={e => setDaysLoan(e.target.value)}>
                <option value="7">7 days</option>
                <option value="14">14 days</option>
                <option value="21">21 days</option>
                <option value="30">30 days</option>
              </select>
            </div>
            <div>
              <label className="label">Book Condition</label>
              <select className="input" value={condition} onChange={e => setCondition(e.target.value)}>
                {CONDITIONS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="label">Community Champion</label>
            <select className="input" value={staffId} onChange={e => setStaffId(e.target.value)}>
              <option value="">Select champion</option>
              {staff.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>

          <div>
            <label className="label">Notes (optional)</label>
            <input className="input" value={notes} onChange={e => setNotes(e.target.value)}
              placeholder="Any notes" />
          </div>

          <div className="text-xs text-gray-500 bg-gray-50 rounded-lg p-2">
            Due date: <strong>{format(addDays(new Date(), parseInt(daysLoan)), 'dd MMM yyyy')}</strong>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving || !learner || !book || !!bookError}
          className="btn-primary"
        >
          {saving ? 'Processing…' : 'Complete Checkout'}
        </button>
      </form>

      {scanning && (
        <QRScanner onScan={handleQRScan} onClose={() => setScanning(false)} />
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
