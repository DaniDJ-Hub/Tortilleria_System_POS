'use client'

import { useEffect, useState } from 'react'
import { useApp } from '@/context/AppContext'
import { getVisibleSales } from '@/lib/helpers'

function buildPlainTextReport(visibleSales, dailyTotal, currentUser, state) {
  let header = `REPORTE DIARIO DE VENTAS - ${currentUser?.role === 'admin' ? 'TODAS LAS SUCURSALES' : currentUser?.branch}\n`
  if (currentUser?.role !== 'admin') {
    const users = state.users?.filter(u => u.branch === currentUser.branch && u.role !== 'admin').map(u => u.username).join(', ')
    header += `👤 Encargado(s): ${users || 'Sin asignar'}\n`
  }

  let text = `${header}Generado: ${new Date().toLocaleTimeString('es-MX')}\n\nTotal: $${dailyTotal.toFixed(2)}\nTransacciones: ${visibleSales.length}\n\nDetalle:\n`

  visibleSales.forEach((sale, i) => {
    text += `#${i + 1} [${sale.time}] ${sale.branch} (Cajero: ${sale.user}): $${sale.total.toFixed(2)}\n`
    sale.items.forEach(item => {
      const unt = item.saleType === 'pieza' ? 'pz' : 'g'
      text += `  - ${item.qty}${unt} ${item.name}\n`
    })
  })

  return text
}

export default function ReporteDiario() {
  const { state, currentUser, showToast } = useApp()
  const isAdmin = currentUser?.role === 'admin'

  const visibleSales = getVisibleSales(state.salesHistory, currentUser)
  const dailyTotal = visibleSales.reduce((s, sale) => s + sale.total, 0)
  const dailyAvg = visibleSales.length > 0 ? dailyTotal / visibleSales.length : 0

  const [plainText, setPlainText] = useState('')
  useEffect(() => {
    setPlainText(buildPlainTextReport(visibleSales, dailyTotal, currentUser, state))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.salesHistory, currentUser])

  const encargados = !isAdmin
    ? (state.users?.filter(u => u.branch === currentUser.branch && u.role !== 'admin').map(u => u.username).join(', ') || 'Sin asignar')
    : null

  const copy = () => {
    navigator.clipboard.writeText(plainText)
    showToast('Reporte copiado al portapapeles')
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 sm:mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-slate-100 flex items-center gap-2">
            <span className="text-2xl sm:text-3xl">📊</span> Reporte Diario
            <span className="text-blue-600 dark:text-blue-400 font-semibold text-sm sm:text-base">({isAdmin ? 'Global' : currentUser?.branch})</span>
          </h2>
          {encargados && <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">👤 Encargado(s): {encargados}</p>}
        </div>
        <button onClick={copy}
          className="btn-action bg-blue-500 hover:bg-blue-600 text-white px-4 sm:px-6 py-2 rounded-xl text-sm sm:text-base font-semibold flex items-center justify-center gap-2 shadow-md shrink-0">
          📋 Copiar para WhatsApp
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 mb-4 sm:mb-6">
        <section className="bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl shadow-xl p-4 sm:p-5 text-white">
          <p className="text-green-100 text-xs sm:text-sm font-semibold mb-1">Total del día</p>
          <p className="text-2xl sm:text-3xl font-bold">${dailyTotal.toFixed(2)}</p>
        </section>
        <section className="bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl shadow-xl p-4 sm:p-5 text-white">
          <p className="text-blue-100 text-xs sm:text-sm font-semibold mb-1">Transacciones</p>
          <p className="text-2xl sm:text-3xl font-bold">{visibleSales.length}</p>
        </section>
        <section className="col-span-2 sm:col-span-1 bg-gradient-to-br from-amber-500 to-orange-600 rounded-2xl shadow-xl p-4 sm:p-5 text-white">
          <p className="text-amber-100 text-xs sm:text-sm font-semibold mb-1">Ticket promedio</p>
          <p className="text-2xl sm:text-3xl font-bold">${dailyAvg.toFixed(2)}</p>
        </section>
      </div>

      {/* Sales detail */}
      <section className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-4 sm:p-6">
        <h3 className="text-base sm:text-lg font-bold text-gray-800 dark:text-slate-100 mb-3 sm:mb-4">Detalle de ventas</h3>
        {visibleSales.length === 0
          ? <p className="text-gray-400 dark:text-slate-500 text-sm text-center py-8">Sin ventas hoy.</p>
          : (
            <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1 sm:pr-2">
              {visibleSales.map((sale, i) => (
                <details key={sale.timestamp} className="group bg-gray-50 dark:bg-slate-900/50 rounded-xl border border-gray-200 dark:border-slate-700">
                  <summary className="flex items-center justify-between gap-2 p-3 cursor-pointer list-none">
                    <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                      <span className="text-gray-400 dark:text-slate-500 font-bold text-xs sm:text-sm shrink-0">#{i + 1}</span>
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-800 dark:text-slate-100 text-sm truncate">{sale.time} · {sale.branch}</p>
                        <p className="text-gray-500 dark:text-slate-400 text-xs truncate">Cajero: {sale.user}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                      <span className="font-bold text-green-600 dark:text-green-400 text-sm sm:text-base">${sale.total.toFixed(2)}</span>
                      <span className="transition group-open:rotate-180 text-xs text-gray-400 dark:text-slate-400">▼</span>
                    </div>
                  </summary>
                  <div className="px-3 pb-3 pt-0 border-t border-gray-200 dark:border-slate-700 mt-1">
                    {sale.items.map((item, idx) => {
                      const unt = item.saleType === 'pieza' ? 'pz' : 'g'
                      return (
                        <div key={idx} className="flex items-center justify-between text-xs sm:text-sm py-1.5 border-b border-gray-100 dark:border-slate-700 last:border-0">
                          <span className="text-gray-600 dark:text-slate-300">{item.emoji} {item.qty}{unt} {item.name}</span>
                          <span className="font-semibold text-gray-700 dark:text-slate-200">${item.total.toFixed(2)}</span>
                        </div>
                      )
                    })}
                  </div>
                </details>
              ))}
            </div>
          )
        }
      </section>
    </div>
  )
}
