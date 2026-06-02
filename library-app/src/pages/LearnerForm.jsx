import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { createLearner, updateLearner, getSchools } from '../lib/db'

const LIT_LEVELS = ['Beginner', 'Letter', 'Word', 'Paragraph', 'Story']
const NUM_LEVELS = ['Beginner', 'Addition', 'Subtraction', 'Multiplication', 'Division']
const GRADES     = ['Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8', 'Other']

export default function LearnerForm() {
  const { id }   = useParams()
  const navigate = useNavigate()
  const isEdit   = Boolean(id)

  const [schools, setSchools] = useState([])
  const [saving, setSaving]   = useState(false)
  const [error, setError]     = useState('')

  const [form, setForm] = useState({
    name: '', gender: '', age: '', grade: '', school_id: '',
    tarl_literacy_level: '', tarl_numeracy_level: '', community: ''
  })

  useEffect(() => {
    getSchools().then(setSchools)
    if (isEdit) {
      supabase.from('learners').select('*').eq('id', id).single()
        .then(({ data }) => { if (data) setForm({ ...form, ...data, age: data.age || '' }) })
    }
  }, [id])

  const set = field => e => setForm(f => ({ ...f, [field]: e.target.value }))

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      const payload = {
        ...form,
        age: form.age ? parseInt(form.age) : null,
        school_id: form.school_id || null,
      }
      if (isEdit) {
        await updateLearner(id, payload)
      } else {
        await createLearner(payload)
      }
      navigate('/learners')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="pb-6">
      <h1 className="page-header mb-5">{isEdit ? 'Edit Learner' : 'Register Learner'}</h1>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 mb-4 text-red-700 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">Full Name *</label>
          <input className="input" value={form.name} onChange={set('name')} required
            placeholder="e.g. John Banda" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Gender</label>
            <select className="input" value={form.gender} onChange={set('gender')}>
              <option value="">Select</option>
              <option>Male</option>
              <option>Female</option>
            </select>
          </div>
          <div>
            <label className="label">Age</label>
            <input className="input" type="number" min="4" max="25" value={form.age}
              onChange={set('age')} placeholder="Age" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Grade</label>
            <select className="input" value={form.grade} onChange={set('grade')}>
              <option value="">Select grade</option>
              {GRADES.map(g => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
          <div>
            <label className="label">School</label>
            <select className="input" value={form.school_id} onChange={set('school_id')}>
              <option value="">Select school</option>
              {schools.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label className="label">Community</label>
          <input className="input" value={form.community} onChange={set('community')}
            placeholder="Community name" />
        </div>

        {/* TaRL Levels — key for educational impact linkage */}
        <div className="card bg-blue-50 border-blue-100 space-y-3">
          <div className="text-sm font-semibold text-blue-800">TaRL Assessment Levels</div>
          <div>
            <label className="label text-blue-700">Literacy Level</label>
            <select className="input" value={form.tarl_literacy_level}
              onChange={set('tarl_literacy_level')}>
              <option value="">Not assessed</option>
              {LIT_LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <div>
            <label className="label text-blue-700">Numeracy Level</label>
            <select className="input" value={form.tarl_numeracy_level}
              onChange={set('tarl_numeracy_level')}>
              <option value="">Not assessed</option>
              {NUM_LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <p className="text-xs text-blue-600">
            TaRL levels link library usage to learning outcomes — enabling impact analysis
          </p>
        </div>

        <div className="flex gap-3 pt-2">
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Saving…' : isEdit ? 'Update Learner' : 'Register Learner'}
          </button>
        </div>
      </form>
    </div>
  )
}
