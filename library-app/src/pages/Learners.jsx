import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Search } from 'lucide-react'
import { getLearners } from '../lib/db'

const levelColors = {
  Beginner:  'bg-red-100 text-red-700',
  Letter:    'bg-orange-100 text-orange-700',
  Word:      'bg-yellow-100 text-yellow-700',
  Paragraph: 'bg-blue-100 text-blue-700',
  Story:     'bg-green-100 text-green-700',
  Addition:       'bg-yellow-100 text-yellow-700',
  Subtraction:    'bg-blue-100 text-blue-700',
  Multiplication: 'bg-purple-100 text-purple-700',
  Division:       'bg-green-100 text-green-700',
}

export default function Learners() {
  const [learners, setLearners] = useState([])
  const [loading, setLoading]   = useState(true)
  const [search, setSearch]     = useState('')

  useEffect(() => {
    setLoading(true)
    getLearners({ search: search || undefined })
      .then(setLearners)
      .finally(() => setLoading(false))
  }, [search])

  return (
    <div className="space-y-4 pb-4">
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          className="input pl-9"
          placeholder="Search learners by name…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <div className="flex items-center justify-between">
        <span className="text-sm text-gray-500">{learners.length} learner{learners.length !== 1 ? 's' : ''}</span>
        <Link to="/learners/new" className="flex items-center gap-1.5 bg-brand-navy text-white
          text-sm font-semibold px-4 py-2 rounded-xl">
          <Plus size={16} />
          Add Learner
        </Link>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="card h-18 bg-gray-100 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {learners.map(l => (
            <Link key={l.id} to={`/learners/${l.id}/edit`} className="card flex items-start gap-3 block">
              <div className="w-10 h-10 rounded-full bg-brand-navy/10 flex items-center justify-center
                text-brand-navy font-bold text-sm shrink-0">
                {l.name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm text-gray-900">{l.name}</div>
                <div className="text-xs text-gray-500">{l.schools?.name} {l.grade ? `· ${l.grade}` : ''}</div>
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  <span className="text-xs font-mono text-gray-400">{l.learner_code}</span>
                  {l.tarl_literacy_level && (
                    <span className={`badge ${levelColors[l.tarl_literacy_level] || 'bg-gray-100 text-gray-600'}`}>
                      Lit: {l.tarl_literacy_level}
                    </span>
                  )}
                  {l.tarl_numeracy_level && (
                    <span className={`badge ${levelColors[l.tarl_numeracy_level] || 'bg-gray-100 text-gray-600'}`}>
                      Num: {l.tarl_numeracy_level}
                    </span>
                  )}
                </div>
              </div>
              <span className={`badge shrink-0 ${l.gender === 'Female' ? 'bg-pink-100 text-pink-700' : 'bg-brand-navy/10 text-brand-navy'}`}>
                {l.gender || '—'}
              </span>
            </Link>
          ))}

          {learners.length === 0 && (
            <div className="card text-center py-10 text-gray-400">
              <div className="text-4xl mb-2">👥</div>
              <div className="text-sm">No learners found</div>
              <Link to="/learners/new" className="text-brand-orange text-sm font-medium mt-1 block">
                + Register first learner
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
