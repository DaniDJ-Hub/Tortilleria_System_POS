import { NextResponse } from 'next/server'
import { readDB, writeDB } from '@/lib/db'

// GET /api/sales                -> all sales
// GET /api/sales?date=<dateString>            -> sales matching Date.toDateString()
// GET /api/sales?from=<ms>&to=<ms>             -> sales within a timestamp range
// GET /api/sales?from=<ms>                     -> sales from a timestamp onward
export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const date = searchParams.get('date')
  const from = searchParams.get('from')
  const to = searchParams.get('to')

  const db = await readDB()
  let sales = db.sales

  if (date) {
    sales = sales.filter((s) => s.dateString === date)
  } else if (from && to) {
    const fromMs = Number(from)
    const toMs = Number(to)
    sales = sales.filter((s) => s.timestamp >= fromMs && s.timestamp <= toMs)
  } else if (from) {
    const fromMs = Number(from)
    sales = sales.filter((s) => s.timestamp >= fromMs)
  }

  sales = [...sales].sort((a, b) => a.timestamp - b.timestamp)
  return NextResponse.json(sales)
}

// POST /api/sales -> add a new sale
export async function POST(request) {
  const sale = await request.json()
  const db = await readDB()
  db.sales.push(sale)
  await writeDB(db)
  return NextResponse.json(sale, { status: 201 })
}

// DELETE /api/sales?timestamp=<ms> -> remove a sale
export async function DELETE(request) {
  const { searchParams } = new URL(request.url)
  const timestamp = Number(searchParams.get('timestamp'))
  const db = await readDB()
  db.sales = db.sales.filter((s) => s.timestamp !== timestamp)
  await writeDB(db)
  return NextResponse.json({ ok: true })
}
