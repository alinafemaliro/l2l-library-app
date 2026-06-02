import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { createBook, updateBook, getSchools } from '../lib/db'

const LEVELS    = ['Beginner', 'Letter', 'Word', 'Paragraph', 'Story']
const CATEGORIES = ['Fiction', 'Non-Fiction', 'Science', 'Mathematics', 'Language', 'Health', 'Agriculture', 'Social Studies', 'Story Books', 'Other']
const SOURCES   = ['Donated', 'Purchased']
const LANGUAGES = ['English', 'Chichewa', 'French', 'Other']

export default function BookForm() {
  const { id }       = useParams()
  const navigate     = useNavigate()
  const isEdit       = Boolean(id)

  const [schools, setSchools] = useState([])
  const [saving, setSaving]   = useState(false)
  const [error, setError]     = useState('')

  const [form, setForm] = useState({
    title: '', author: '', publisher: '', isbn: '',
    language: 'English', category: '', reading_level: '',
    total_copies: 1, available_copies: 1,
    cost: '', source: 'Donated', school_id: '',
    status: 'available', notes: ''
  })

  useEffect(() => {
    getSchools().then(setSchools)
    if (isEdit) {
      supabase.from('books').select('*').eq('id', id).single()
        .then(({ data }) => { if (data) setForm({ ...form, ...data }) })
    }
  }, [id])

  function set(field) {
    return e => setForm(f => ({ ...f, [field]: e.target.value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      const payload = {
        ...form,
        total_copies:     parseInt(form.total_copies) || 1,
        available_copies: isEdit ? parseInt(form.available_copies) : parseInt(form.total_copies) || 1,
        cost: form.cost ? parseFloat(form.cost) : null,
        school_id: form.school_id || null,
      }
      if (isEdit) {
        await updateBook(id, payload)
      } else {
        delete payload.available_copies
        await createBook(payload)
      }
      navigate('/books')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="pb-6">
      <h1 className="page-header mb-5">{isEdit ? 'Edit Book' : 'Add New Book'}</h1>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 mb-4 text-red-700 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Title */}
        <div>
          <label className="label">Title *</label>
          <input className="input" value={form.title} onChange={set('title')} required placeholder="e.g. The Lion and the Mouse" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Author</label>
            <input className="input" value={form.author} onChange={set('author')} placeholder="Author name" />
          </div>
          <div>
            <label className="label">Publisher</label>
            <input className="input" value={form.publisher} onChange={set('publisher')} placeholder="Publisher" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Reading Level *</label>
            <select className="input" value={form.reading_level} onChange={set('reading_level')} required>
              <option value="">Select level</option>
              {LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Category</label>
            <select className="input" value={form.category} onChange={set('category')}>
              <option value="">Select category</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Language</label>
            <select className="input" value={form.language} onChange={set('language')}>
              {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Source</label>
            <select className="input" value={form.source} onChange={set('source')}>
              {SOURCES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Copies *</label>
            <input className="input" type="number" min="1" value={form.total_copies}
              onChange={set('total_copies')} required />
          </div>
          <div>
            <label className="label">Cost (MWK)</label>
            <input className="input" type="number" min="0" value={form.cost}
              onChange={set('cost')} placeholder="0" />
          </div>
        </div>

        <div>
          <label className="label">School / Library</label>
          <select className="input" value={form.school_id} onChange={set('school_id')}>
            <option value="">All schools</option>
            {schools.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>

        <div>
          <label className="label">ISBN</label>
          <input className="input" value={form.isbn} onChange={set('isbn')} placeholder="ISBN (optional)" />
        </div>

        <div>
          <label className="label">Notes</label>
          <textarea className="input" rows={2} value={form.notes} onChange={set('notes')} placeholder="Any notes about this book" />
        </div>

        <div className="flex gap-3 pt-2">
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Saving…' : isEdit ? 'Update Book' : 'Add Book'}
          </button>
        </div>
      </form>
    </div>
  )
}
