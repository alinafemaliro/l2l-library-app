import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Search, Filter, QrCode } from 'lucide-react'
import { getBooks } from '../lib/db'
import { QRCodeSVG } from 'qrcode.react'

const LEVELS = ['All', 'Beginner', 'Letter', 'Word', 'Paragraph', 'Story']
const STATUSES = ['All', 'available', 'borrowed', 'lost', 'damaged']

const levelColors = {
  Beginner:  'bg-red-100 text-red-700',
  Letter:    'bg-orange-100 text-orange-700',
  Word:      'bg-yellow-100 text-yellow-700',
  Paragraph: 'bg-blue-100 text-blue-700',
  Story:     'bg-green-100 text-green-700',
}
const statusColors = {
  available: 'bg-green-100 text-green-700',
  borrowed:  'bg-blue-100 text-blue-700',
  lost:      'bg-red-100 text-red-700',
  damaged:   'bg-amber-100 text-amber-700',
}

export default function Books() {
  const [books, setBooks]     = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch]   = useState('')
  const [level, setLevel]     = useState('All')
  const [status, setStatus]   = useState('All')
  const [qrBook, setQrBook]   = useState(null)

  useEffect(() => {
    setLoading(true)
    getBooks({
      search: search || undefined,
      level:  level !== 'All' ? level : undefined,
      status: status !== 'All' ? status : undefined,
    })
      .then(setBooks)
      .finally(() => setLoading(false))
  }, [search, level, status])

  return (
    <div className="space-y-4 pb-4">
      {/* Search */}
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          className="input pl-9"
          placeholder="Search books by title…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {/* Filters */}
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        {LEVELS.map(l => (
          <button
            key={l}
            onClick={() => setLevel(l)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors
              ${level === l
                ? 'bg-brand-navy text-white'
                : 'bg-white border border-gray-200 text-gray-600'}`}
          >
            {l}
          </button>
        ))}
      </div>

      {/* Add + count */}
      <div className="flex items-center justify-between">
        <span className="text-sm text-gray-500">{books.length} book{books.length !== 1 ? 's' : ''}</span>
        <Link to="/books/new" className="flex items-center gap-1.5 bg-brand-navy text-white
          text-sm font-semibold px-4 py-2 rounded-xl">
          <Plus size={16} />
          Add Book
        </Link>
      </div>

      {/* Book list */}
      {loading ? (
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="card h-20 bg-gray-100 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {books.map(book => (
            <div key={book.id} className="card flex items-start gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-sm text-gray-900 leading-tight">{book.title}</div>
                    {book.author && (
                      <div className="text-xs text-gray-500 mt-0.5">{book.author}</div>
                    )}
                  </div>
                  <span className={`badge shrink-0 ${statusColors[book.status] || 'bg-gray-100 text-gray-600'}`}>
                    {book.status}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  <span className="text-xs font-mono text-gray-400">{book.book_code}</span>
                  {book.reading_level && (
                    <span className={`badge ${levelColors[book.reading_level] || 'bg-gray-100 text-gray-600'}`}>
                      {book.reading_level}
                    </span>
                  )}
                  {book.category && (
                    <span className="badge bg-gray-100 text-gray-600">{book.category}</span>
                  )}
                  <span className="text-xs text-gray-400">
                    {book.available_copies}/{book.total_copies} available
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-1 shrink-0">
                <button
                  onClick={() => setQrBook(book)}
                  className="p-2 rounded-lg bg-gray-50 text-gray-400 hover:text-brand-orange"
                >
                  <QrCode size={16} />
                </button>
                <Link to={`/books/${book.id}/edit`}
                  className="p-2 rounded-lg bg-gray-50 text-gray-400 hover:text-brand-orange text-center text-xs">
                  Edit
                </Link>
              </div>
            </div>
          ))}

          {books.length === 0 && (
            <div className="card text-center py-10 text-gray-400">
              <BookOpenIcon />
              <div className="mt-2 text-sm">No books found</div>
              <Link to="/books/new" className="text-brand-orange text-sm font-medium mt-1 block">
                + Add your first book
              </Link>
            </div>
          )}
        </div>
      )}

      {/* QR Code Modal */}
      {qrBook && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setQrBook(null)}>
          <div className="bg-white rounded-2xl p-6 text-center shadow-xl w-full max-w-xs"
            onClick={e => e.stopPropagation()}>
            <div className="font-bold text-gray-900 mb-1">{qrBook.title}</div>
            <div className="text-xs text-gray-500 mb-4">{qrBook.book_code}</div>
            <div className="flex justify-center">
              <QRCodeSVG value={qrBook.book_code} size={200} />
            </div>
            <p className="text-xs text-gray-400 mt-3">Print and stick inside book cover</p>
            <button onClick={() => setQrBook(null)}
              className="mt-4 btn-primary">Close</button>
          </div>
        </div>
      )}
    </div>
  )
}

function BookOpenIcon() {
  return (
    <svg className="w-12 h-12 mx-auto text-gray-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
        d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.966 8.966 0 00-6 2.292m0-14.25v14.25" />
    </svg>
  )
}
