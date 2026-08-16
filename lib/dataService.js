// lib/dataService.js
//
// Drop-in replacement for the old Firebase-backed dataService.
// All persistence now goes through this app's own Next.js API routes
// (see app/api/system, app/api/sales, app/api/stock-entries), which in
// turn read/write data/db.json on the server. No external services,
// keys, or accounts required.

const CACHE_KEY = 'pos_system_cache'

export const DEFAULT_USERS = [
  { id: 1, username: 'Admin', password: 'Admin', role: 'admin', branch: 'Todas' },
  { id: 2, username: 'sucursal uno', password: '1234', role: 'empleado', branch: 'Sucursal 1' },
]

export const DEFAULT_PRODUCTS = [
  { id: 1, name: 'Tortilla de Maíz', price: 22, saleType: 'kg', emoji: '🫓', color: 'amber', branches: ['Sucursal 1'], stocks: {} },
  { id: 2, name: 'Queso Fresco', price: 45, saleType: 'pieza', emoji: '🧀', color: 'yellow', branches: ['Sucursal 1'], stocks: {} },
]

const DEFAULT_DATA = {
  businessName: 'Tortillería El Maíz Dorado',
  products: DEFAULT_PRODUCTS,
  users: DEFAULT_USERS,
  inventory: {},
  weeklyHistory: [],
  branch_aliases: {},
}

function saveToCache(data) {
  try { if (typeof window !== 'undefined') localStorage.setItem(CACHE_KEY, JSON.stringify(data)) } catch (e) {}
}

function loadFromCache() {
  try {
    if (typeof window === 'undefined') return null
    const raw = localStorage.getItem(CACHE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch (e) { return null }
}

function normalizeData(data) {
  if (!data) return { ...DEFAULT_DATA }
  if (data.products) {
    data.products = data.products.map(p => ({
      ...p,
      price: p.price !== undefined ? p.price : p.pricePerKg,
      saleType: p.saleType || 'kg',
    }))
  }
  if (!data.inventory) data.inventory = {}
  if (!data.branch_aliases) data.branch_aliases = {}
  if (!data.users || data.users.length === 0) data.users = DEFAULT_USERS
  return data
}

export async function loadSystemData() {
  try {
    const res = await fetch('/api/system', { cache: 'no-store' })
    if (!res.ok) throw new Error('Bad response')
    const data = normalizeData(await res.json())
    saveToCache(data)
    return data
  } catch (e) {
    console.warn('loadSystemData error, using localStorage cache:', e.message)
    const cached = loadFromCache()
    return cached ? normalizeData(cached) : { ...DEFAULT_DATA }
  }
}

export async function saveSystemData(data) {
  const toSave = { ...data }
  delete toSave.cart
  delete toSave.salesHistory
  await fetch('/api/system', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(toSave),
  })
  saveToCache(toSave)
}

export async function savePartial(updates) {
  try {
    await fetch('/api/system', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    })
    const cached = loadFromCache()
    if (cached) saveToCache({ ...cached, ...updates })
  } catch (e) {
    console.warn('savePartial failed:', e.message)
    const cached = loadFromCache()
    if (cached) saveToCache({ ...cached, ...updates })
  }
}

export async function fetchSalesByDate(dateStr) {
  try {
    const res = await fetch(`/api/sales?date=${encodeURIComponent(dateStr)}`, { cache: 'no-store' })
    return res.ok ? await res.json() : []
  } catch (e) { return [] }
}

export async function fetchSalesByDateRange(startMs, endMs) {
  try {
    const res = await fetch(`/api/sales?from=${startMs}&to=${endMs}`, { cache: 'no-store' })
    return res.ok ? await res.json() : []
  } catch (e) { return [] }
}

export async function fetchSalesFrom(startMs) {
  try {
    const res = await fetch(`/api/sales?from=${startMs}`, { cache: 'no-store' })
    return res.ok ? await res.json() : []
  } catch (e) { return [] }
}

export async function saveSale(sale) {
  await fetch('/api/sales', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sale),
  })
}

export async function deleteSale(timestamp) {
  await fetch(`/api/sales?timestamp=${timestamp}`, { method: 'DELETE' })
}

export async function addStockEntry(entry) {
  try {
    await fetch('/api/stock-entries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry),
    })
  } catch (e) {}
}

export async function fetchStockEntries() {
  try {
    const res = await fetch('/api/stock-entries', { cache: 'no-store' })
    return res.ok ? await res.json() : []
  } catch (e) { return [] }
}

export async function fetchStockEntriesFrom(startMs) {
  try {
    const res = await fetch(`/api/stock-entries?from=${startMs}`, { cache: 'no-store' })
    return res.ok ? await res.json() : []
  } catch (e) { return [] }
}

export async function deleteStockEntry(docId) {
  await fetch(`/api/stock-entries?docId=${encodeURIComponent(docId)}`, { method: 'DELETE' })
}

// --- "Realtime" replacements -------------------------------------------------
// Firebase's onSnapshot gave live push updates. Without an external realtime
// backend we poll instead, but keep the same snapshot-shaped callback API
// (exists()/data() for docs, docs[].data() for query snapshots) so the rest
// of the app (App.jsx) doesn't need to know the difference.

const POLL_MS = 4000

export function subscribeToSystem(callback) {
  let stopped = false
  const tick = async () => {
    if (stopped) return
    try {
      const res = await fetch('/api/system', { cache: 'no-store' })
      if (res.ok) {
        const data = await res.json()
        callback({ exists: () => true, data: () => data })
      }
    } catch (e) {
      console.warn('subscribeToSystem error:', e.message)
    }
  }
  tick()
  const interval = setInterval(tick, POLL_MS)
  return () => { stopped = true; clearInterval(interval) }
}

export function subscribeToTodaySales(callback) {
  let stopped = false
  const todayStr = new Date().toDateString()
  const tick = async () => {
    if (stopped) return
    try {
      const res = await fetch(`/api/sales?date=${encodeURIComponent(todayStr)}`, { cache: 'no-store' })
      if (res.ok) {
        const sales = await res.json()
        callback({ docs: sales.map(s => ({ data: () => s })) })
      }
    } catch (e) {
      console.warn('subscribeToTodaySales error:', e.message)
    }
  }
  tick()
  const interval = setInterval(tick, POLL_MS)
  return () => { stopped = true; clearInterval(interval) }
}
