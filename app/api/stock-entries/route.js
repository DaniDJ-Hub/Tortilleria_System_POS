import { NextResponse } from 'next/server'
import { readDB, writeDB } from '@/lib/db'

// GET /api/stock-entries                -> all stock entries
// GET /api/stock-entries?from=<ms>       -> entries from a timestamp onward
export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const from = searchParams.get('from')

  const db = await readDB()
  let entries = db.stockEntries

  if (from) {
    const fromMs = Number(from)
    entries = entries.filter((e) => e.timestamp >= fromMs)
  }

  return NextResponse.json(entries)
}

// POST /api/stock-entries -> add a new stock entry
export async function POST(request) {
  const entry = await request.json()
  const db = await readDB()
  const docId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const saved = { docId, ...entry }
  db.stockEntries.push(saved)
  await writeDB(db)
  return NextResponse.json(saved, { status: 201 })
}

// DELETE /api/stock-entries?docId=<id> -> remove a stock entry
export async function DELETE(request) {
  const { searchParams } = new URL(request.url)
  const docId = searchParams.get('docId')
  const db = await readDB()
  db.stockEntries = db.stockEntries.filter((e) => e.docId !== docId)
  await writeDB(db)
  return NextResponse.json({ ok: true })
}
