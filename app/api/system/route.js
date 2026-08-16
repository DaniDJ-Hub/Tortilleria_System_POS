import { NextResponse } from 'next/server'
import { readDB, writeDB } from '@/lib/db'

// GET /api/system -> returns the whole system document (products, users, inventory, etc.)
export async function GET() {
  const db = await readDB()
  return NextResponse.json(db.system)
}

// PUT /api/system -> full overwrite of the system document
export async function PUT(request) {
  const body = await request.json()
  const db = await readDB()
  db.system = { ...db.system, ...body }
  await writeDB(db)
  return NextResponse.json(db.system)
}

// PATCH /api/system -> merge partial updates (equivalent to Firestore's { merge: true })
export async function PATCH(request) {
  const updates = await request.json()
  const db = await readDB()
  db.system = { ...db.system, ...updates }
  await writeDB(db)
  return NextResponse.json(db.system)
}
