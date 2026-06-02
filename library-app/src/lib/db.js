import { supabase } from './supabase'
import { addDays, format } from 'date-fns'

// ─── BOOKS ────────────────────────────────────────────────────────────────────

export async function getBooks({ schoolId, search, status, level } = {}) {
  let q = supabase
    .from('books')
    .select('*, schools(name)')
    .order('created_at', { ascending: false })

  if (schoolId) q = q.eq('school_id', schoolId)
  if (status)   q = q.eq('status', status)
  if (level)    q = q.eq('reading_level', level)
  if (search)   q = q.ilike('title', `%${search}%`)

  const { data, error } = await q
  if (error) throw error
  return data
}

export async function getBookByCode(code) {
  const { data, error } = await supabase
    .from('books')
    .select('*, schools(name)')
    .eq('book_code', code.toUpperCase())
    .single()
  if (error) return null
  return data
}

export async function createBook(book) {
  const { data, error } = await supabase
    .from('books')
    .insert([book])
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateBook(id, updates) {
  const { data, error } = await supabase
    .from('books')
    .update(updates)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

// ─── LEARNERS ─────────────────────────────────────────────────────────────────

export async function searchLearners(query, schoolId) {
  let q = supabase
    .from('learners')
    .select('*, schools(name)')
    .ilike('name', `%${query}%`)
    .eq('is_active', true)
    .limit(8)

  if (schoolId) q = q.eq('school_id', schoolId)

  const { data, error } = await q
  if (error) throw error
  return data
}

export async function getLearners({ schoolId, search } = {}) {
  let q = supabase
    .from('learners')
    .select('*, schools(name)')
    .eq('is_active', true)
    .order('name')

  if (schoolId) q = q.eq('school_id', schoolId)
  if (search)   q = q.ilike('name', `%${search}%`)

  const { data, error } = await q
  if (error) throw error
  return data
}

export async function createLearner(learner) {
  const { data, error } = await supabase
    .from('learners')
    .insert([learner])
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateLearner(id, updates) {
  const { data, error } = await supabase
    .from('learners')
    .update(updates)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

// ─── STAFF ────────────────────────────────────────────────────────────────────

export async function getStaff(schoolId) {
  let q = supabase.from('staff').select('*, schools(name)').order('name')
  if (schoolId) q = q.eq('school_id', schoolId)
  const { data, error } = await q
  if (error) throw error
  return data
}

// ─── SCHOOLS ──────────────────────────────────────────────────────────────────

export async function getSchools() {
  const { data, error } = await supabase.from('schools').select('*').order('name')
  if (error) throw error
  return data
}

// ─── TRANSACTIONS ─────────────────────────────────────────────────────────────

export async function checkout({ learnerId, bookId, staffId, daysLoan = 14, conditionOut = 'good', notes }) {
  const checkoutDate = format(new Date(), 'yyyy-MM-dd')
  const dueDate      = format(addDays(new Date(), daysLoan), 'yyyy-MM-dd')

  // Check book availability
  const { data: book } = await supabase
    .from('books')
    .select('available_copies, title')
    .eq('id', bookId)
    .single()

  if (!book || book.available_copies < 1) {
    throw new Error(`"${book?.title}" is not available for borrowing`)
  }

  // Create transaction
  const { data: txn, error: txnError } = await supabase
    .from('transactions')
    .insert([{
      learner_id: learnerId,
      book_id: bookId,
      staff_id: staffId || null,
      checkout_date: checkoutDate,
      due_date: dueDate,
      status: 'borrowed',
      book_condition_out: conditionOut,
      notes: notes || null
    }])
    .select()
    .single()

  if (txnError) throw txnError

  // Decrement available copies
  await supabase.rpc('decrement_book_copies', { book_id: bookId })

  return txn
}

export async function returnBook({ transactionId, conditionIn, isLost = false, isDamaged = false, notes }) {
  const returnDate = format(new Date(), 'yyyy-MM-dd')
  const status = isLost ? 'lost' : 'returned'

  const { data: txn, error } = await supabase
    .from('transactions')
    .update({
      return_date: returnDate,
      status,
      book_condition_in: conditionIn,
      is_lost: isLost,
      is_damaged: isDamaged,
      notes: notes || null
    })
    .eq('id', transactionId)
    .select('*, books(id, available_copies, status)')
    .single()

  if (error) throw error

  if (!isLost) {
    await supabase.rpc('increment_book_copies', { book_id: txn.book_id })
  } else {
    await supabase
      .from('books')
      .update({ status: 'lost' })
      .eq('id', txn.book_id)
  }

  return txn
}

export async function getActiveLoans({ schoolId, learnerId } = {}) {
  let q = supabase
    .from('active_loans')
    .select('*')
    .order('due_date')

  if (schoolId)  q = q.eq('learner_school_id', schoolId)
  if (learnerId) q = q.eq('learner_id', learnerId)

  const { data, error } = await q
  if (error) throw error
  return data
}

export async function searchTransactions(learnerName) {
  const { data, error } = await supabase
    .from('transactions')
    .select(`
      *,
      learners(id, name, learner_code, schools(name)),
      books(id, title, book_code, reading_level)
    `)
    .is('return_date', null)
    .ilike('learners.name', `%${learnerName}%`)
    .order('checkout_date', { ascending: false })
    .limit(20)

  if (error) throw error
  return data
}

export async function getTransactionById(id) {
  const { data, error } = await supabase
    .from('transactions')
    .select(`
      *,
      learners(id, name, learner_code, schools(name)),
      books(id, title, book_code, reading_level, author)
    `)
    .eq('id', id)
    .single()
  if (error) throw error
  return data
}

// ─── DASHBOARD STATS ──────────────────────────────────────────────────────────

export async function getDashboardStats(schoolId) {
  const filters = schoolId ? `school_id=eq.${schoolId}` : ''

  const today = format(new Date(), 'yyyy-MM-dd')
  const [booksRes, learnersRes, activeLoansRes, overdueRes, attendanceRes] = await Promise.all([
    supabase.from('books').select('id, available_copies, total_copies, status', { count: 'exact' })
      .match(schoolId ? { school_id: schoolId } : {}),
    supabase.from('learners').select('id', { count: 'exact' })
      .match({ is_active: true, ...(schoolId ? { school_id: schoolId } : {}) }),
    supabase.from('active_loans').select('id', { count: 'exact' })
      .match(schoolId ? { learner_school_id: schoolId } : {}),
    supabase.from('active_loans').select('id', { count: 'exact' })
      .gt('days_overdue', 0)
      .match(schoolId ? { learner_school_id: schoolId } : {}),
    supabase.from('attendance').select('id', { count: 'exact' }).eq('visit_date', today)
  ])

  const totalBooks   = booksRes.data?.reduce((s, b) => s + b.total_copies, 0) || 0
  const availBooks   = booksRes.data?.reduce((s, b) => s + b.available_copies, 0) || 0
  const lostBooks    = booksRes.data?.filter(b => b.status === 'lost').length || 0

  return {
    totalBooks,
    availableBooks:   availBooks,
    borrowedBooks:    totalBooks - availBooks,
    lostBooks,
    totalLearners:    learnersRes.count || 0,
    activeLoans:      activeLoansRes.count || 0,
    overdueLoans:     overdueRes.count || 0,
    todayAttendance:  attendanceRes.count || 0
  }
}

export async function getRecentTransactions(limit = 10) {
  const { data, error } = await supabase
    .from('transactions')
    .select(`
      id, transaction_code, checkout_date, return_date, status,
      learners(name, learner_code),
      books(title, book_code, reading_level)
    `)
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) throw error
  return data
}

// ─── ATTENDANCE ───────────────────────────────────────────────────────────────

export async function markAttendance({ learnerId, staffId, notes } = {}) {
  const today = format(new Date(), 'yyyy-MM-dd')

  const { data, error } = await supabase
    .from('attendance')
    .insert([{
      learner_id: learnerId,
      staff_id:   staffId || null,
      visit_date: today,
      notes:      notes || null
    }])
    .select('*, learners(name, learner_code, schools(name), tarl_literacy_level)')
    .single()

  if (error) {
    if (error.code === '23505') {
      // Already checked in — fetch the existing record
      const { data: existing, error: fetchErr } = await supabase
        .from('attendance')
        .select('*, learners(name, learner_code, schools(name), tarl_literacy_level)')
        .eq('learner_id', learnerId)
        .eq('visit_date', today)
        .single()
      if (fetchErr) throw fetchErr
      return existing
    }
    throw error
  }
  return data
}

export async function getTodayAttendance() {
  const today = format(new Date(), 'yyyy-MM-dd')
  const { data, error } = await supabase
    .from('attendance')
    .select('*, learners(name, learner_code, schools(name), tarl_literacy_level)')
    .eq('visit_date', today)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function getAttendanceByDate(date) {
  const { data, error } = await supabase
    .from('attendance')
    .select('*, learners(name, learner_code, schools(name), tarl_literacy_level)')
    .eq('visit_date', date)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function removeAttendance(id) {
  const { error } = await supabase.from('attendance').delete().eq('id', id)
  if (error) throw error
}

// ─── REPORTS ──────────────────────────────────────────────────────────────────

export async function getMostBorrowedBooks(schoolId, limit = 10) {
  let q = supabase
    .from('transactions')
    .select('book_id, books(title, book_code, reading_level, school_id)')
    .not('book_id', 'is', null)

  const { data, error } = await q
  if (error) throw error

  const counts = {}
  ;(data || []).forEach(t => {
    if (!t.books) return
    if (schoolId && t.books.school_id !== schoolId) return
    counts[t.book_id] = counts[t.book_id] || { ...t.books, book_id: t.book_id, count: 0 }
    counts[t.book_id].count++
  })

  return Object.values(counts).sort((a, b) => b.count - a.count).slice(0, limit)
}

export async function getLearnerActivity(schoolId, limit = 10) {
  let q = supabase
    .from('learner_reading_activity')
    .select('*')
    .order('total_borrows', { ascending: false })
    .limit(limit)

  if (schoolId) q = q.eq('school_id', schoolId)

  const { data, error } = await q
  if (error) throw error
  return data
}
