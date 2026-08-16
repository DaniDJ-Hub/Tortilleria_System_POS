import fs from 'node:fs/promises'
import path from 'node:path'

const DB_PATH = path.join(process.cwd(), 'data', 'db.json')

const DEFAULT_DB = {
  system: {
    businessName: 'Tortillería El Maíz Dorado',
    products: [],
    users: [
      { id: 1, username: 'Admin', password: 'Admin', role: 'admin', branch: 'Todas' },
    ],
    inventory: {},
    weeklyHistory: [],
    branch_aliases: {},
  },
  sales: [],
  stockEntries: [],
}

// Very small write queue so concurrent API calls don't corrupt the JSON file.
let writeChain = Promise.resolve()

export async function readDB() {
  try {
    const raw = await fs.readFile(DB_PATH, 'utf-8')
    const data = JSON.parse(raw)
    return {
      system: { ...DEFAULT_DB.system, ...(data.system || {}) },
      sales: data.sales || [],
      stockEntries: data.stockEntries || [],
    }
  } catch (e) {
    // No file yet (e.g. fresh deploy) — create it with defaults.
    await writeDB(DEFAULT_DB)
    return DEFAULT_DB
  }
}

export async function writeDB(data) {
  writeChain = writeChain.then(async () => {
    await fs.mkdir(path.dirname(DB_PATH), { recursive: true })
    await fs.writeFile(DB_PATH, JSON.stringify(data, null, 2), 'utf-8')
  })
  return writeChain
}
