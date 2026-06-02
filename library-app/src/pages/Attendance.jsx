import { useState, useEffect } from 'react'
import { CheckCircle, UserCheck, X, CalendarDays, Users } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { searchLearners, markAttendance, getTodayAttendance, getAttendanceByDate, removeAttendance } from '../lib/db'
import SearchInput from '../components/SearchInput'

export default function Attendance() {
  const [todayList, setTodayList]   = useState([])
  const [loading, setLoading]       = useState(true)
  const [checking, setChecking]     = useState(false)
  const [flash, setFlash]           = useState(null) // { name, alreadyIn }
  const [error, setError]           = useState('')
  const [viewDate, setViewDate]     = useState(format(new Date(), 'yyyy-MM-dd'))
  const [isToday, setIsToday]       = useState(true)

  const today = format(new Date(), 'yyyy-MM-dd')

  useEffect(() => {
    loadAttendance(viewDate)
  }, [viewDate])

  async function loadAttendance(date) {
    setLoading(true)
    setError('')
    try {
      const data = await getAttendanceByDate(date)
      setTodayList(data || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleCheckIn(learner) {
    if (checking) return
    setChecking(true)
    setError('')
    try {
      const already = todayList.some(a => a.learner_id === learner.id)
      if (!already) {
        const record = await markAttendance({ learnerId: learner.id })
        if (record) setTodayList(prev => [record, ...prev])
      }
      setFlash({ name: learner.name, alreadyIn: already })
      setTimeout(() => setFlash(null), 3000)
    } catch (err) {
      setError(err.message || 'Check-in failed. Is the attendance table created in Supabase?')
    } finally {
      setChecking(false)
    }
  }

  async function handleRemove(id) {
    await removeAttendance(id)
    setTodayList(prev => prev.filter(a => a.id !== id))
  }

  function handleDateChange(e) {
    const d = e.target.value
    setViewDate(d)
    setIsToday(d === today)
  }

  return (
    <div className="space-y-4 pb-6">
      {/* Header row */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-header">Attendance</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            {format(parseISO(viewDate), 'EEEE, d MMMM yyyy')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1 bg-brand-navy/10 text-brand-navy text-sm font-bold px-3 py-1.5 rounded-full">
            <Users size={14} />
            {todayList.length}
          </span>
        </div>
      </div>

      {/* Date picker */}
      <div className="card flex items-center gap-3 py-2.5">
        <CalendarDays size={16} className="text-gray-400 shrink-0" />
        <input
          type="date"
          value={viewDate}
          max={today}
          onChange={handleDateChange}
          className="flex-1 text-sm text-gray-700 bg-transparent outline-none"
        />
        {!isToday && (
          <button
            onClick={() => { setViewDate(today); setIsToday(true) }}
            className="text-xs text-brand-orange font-medium shrink-0"
          >
            Today
          </button>
        )}
      </div>

      {/* Error banner */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-red-700 text-sm flex items-start gap-2">
          <X size={16} className="shrink-0 mt-0.5" />
          {error}
        </div>
      )}

      {/* Check-in — only for today */}
      {isToday && (
        <div className="card space-y-3">
          <div className="font-semibold text-sm text-gray-700">Check in a learner</div>
          <SearchInput
            placeholder="Search learner name…"
            onSearch={q => searchLearners(q)}
            onSelect={handleCheckIn}
            renderItem={l => (
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-gray-900">{l.name}</div>
                  <div className="text-xs text-gray-500">{l.schools?.name} · {l.learner_code}</div>
                </div>
                {todayList.some(a => a.learner_id === l.id) && (
                  <span className="text-xs text-green-600 font-medium shrink-0 ml-2">✓ In</span>
                )}
              </div>
            )}
          />
        </div>
      )}

      {/* Flash confirmation */}
      {flash && (
        <div className={`flex items-center gap-3 rounded-xl p-3 text-sm font-medium
          ${flash.alreadyIn ? 'bg-amber-50 text-amber-800' : 'bg-green-50 text-green-800'}`}>
          <CheckCircle size={18} className={flash.alreadyIn ? 'text-amber-500' : 'text-green-500'} />
          {flash.alreadyIn
            ? `${flash.name} is already checked in today`
            : `${flash.name} checked in!`}
        </div>
      )}

      {/* Attendee list */}
      <div>
        <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
          {isToday ? "Today's visitors" : 'Visitors'}
        </div>

        {loading ? (
          <div className="space-y-2">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="card h-14 bg-gray-100 animate-pulse" />
            ))}
          </div>
        ) : todayList.length === 0 ? (
          <div className="card text-center py-10 text-gray-400">
            <UserCheck size={36} className="mx-auto mb-2 opacity-30" />
            <div className="text-sm">
              {isToday ? 'No check-ins yet today' : 'No visitors on this day'}
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {todayList.map((a, i) => (
              <div key={a.id} className="card flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-brand-navy/10 flex items-center justify-center
                  text-brand-navy font-bold text-xs shrink-0">
                  {i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm text-gray-900">{a.learners?.name}</div>
                  <div className="text-xs text-gray-500">
                    {a.learners?.schools?.name}
                    {a.learners?.tarl_literacy_level && ` · Lit: ${a.learners.tarl_literacy_level}`}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs text-gray-400">
                    {format(parseISO(a.created_at), 'HH:mm')}
                  </div>
                  {isToday && (
                    <button
                      onClick={() => handleRemove(a.id)}
                      className="text-gray-300 hover:text-red-400 mt-0.5"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
