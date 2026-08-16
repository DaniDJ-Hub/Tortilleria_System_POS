'use client'

import { useEffect, useState } from 'react'
import { useApp } from '@/context/AppContext'
import { fetchSalesFrom } from '@/lib/dataService'

function buildPlainTextReport({ state, currentUser, reportBranch, isAdmin, totalSemanal, transaccionesTotales, promDiario, promTicket, mejorDia, peorDia, branchSummary, productSummary, days }) {
  let text = `╔════════════════════════════════════════════════════════════╗\n║              REPORTE SEMANAL DE RENDIMIENTO                ║\n╚════════════════════════════════════════════════════════════╝\n\n`
  text += `🏢 Negocio:   ${state.businessName}\n📍 Sucursal:  ${reportBranch}\n📅 Generado:  ${new Date().toLocaleDateString('es-MX')} a las ${new Date().toLocaleTimeString('es-MX')}\n👤 Solicitó:  ${currentUser?.username}\n\n`
  text += `══════════════════════════════════════════════════════════════\n📊 RESUMEN EJECUTIVO\n══════════════════════════════════════════════════════════════\n`
  text += `💰 Ingreso Total:       $${totalSemanal.toFixed(2)}\n🧾 Transacciones:       ${transaccionesTotales} tickets\n📈 Promedio Diario:     $${promDiario.toFixed(2)} por día activo\n🎯 Ticket Promedio:     $${promTicket.toFixed(2)} por cliente\n\n`
  text += `🏆 Mejor Día:           ${mejorDia.nombre?.padEnd(25)} -> $${mejorDia.total.toFixed(2)}\n📉 Día más bajo:        ${peorDia.nombre?.padEnd(25)} -> $${peorDia.total.toFixed(2)}\n\n`

  if (isAdmin && Object.keys(branchSummary).length > 0) {
    text += `══════════════════════════════════════════════════════════════\n🏢 DESGLOSE POR SUCURSAL\n══════════════════════════════════════════════════════════════\n`
    Object.entries(branchSummary).sort((a, b) => b[1].total - a[1].total).forEach(([branch, data]) => {
      const pct = ((data.total / totalSemanal) * 100).toFixed(1)
      const users = state.users?.filter(u => u.branch === branch && u.role !== 'admin').map(u => u.username).join(', ') || 'Sin asignar'
      text += `  • ${branch.padEnd(16)} $${data.total.toFixed(2).padStart(8)} (${pct}%) | ${data.count} ventas\n    👤 ${users}\n\n`
    })
  }

  text += `══════════════════════════════════════════════════════════════\n📦 PRODUCTOS MÁS VENDIDOS\n══════════════════════════════════════════════════════════════\n`
  Object.entries(productSummary).sort((a, b) => b[1].total - a[1].total).forEach(([name, data], idx) => {
    const amt = data.type === 'pieza' ? `${data.qty} Pz` : `${(data.qty / 1000).toFixed(2)} Kg`
    text += `  ${String(idx + 1).padStart(2, '0')}. ${data.emoji} ${name.padEnd(22)} ${amt.padStart(9)}  ->  $${data.total.toFixed(2)}\n`
  })
  text += '\n'

  text += `══════════════════════════════════════════════════════════════\n📅 VENTAS DÍA POR DÍA\n══════════════════════════════════════════════════════════════\n`
  days.forEach(day => {
    const nombre = day.name.charAt(0).toUpperCase() + day.name.slice(1)
    text += `  🗓️ ${nombre.padEnd(30)}\n     Total: $${day.total.toFixed(2).padEnd(10)} | Tickets: ${day.trans}\n     --------------------------------------------------\n`
  })
  text += `\n====================== FIN DEL REPORTE ======================\n`
  return text
}

export default function ReporteSemanal() {
  const { state, currentUser, showToast } = useApp()
  const isAdmin = currentUser?.role === 'admin'

  const [status, setStatus] = useState('loading') // loading | empty | error | ready
  const [data, setData] = useState(null)
  const [plainText, setPlainText] = useState('')

  useEffect(() => { generateReport() }, [])

  const generateReport = async () => {
    setStatus('loading')
    const reportBranch = isAdmin ? 'GLOBAL (Todas las Sucursales)' : currentUser?.branch

    try {
      const hace7Dias = new Date()
      hace7Dias.setDate(hace7Dias.getDate() - 6)
      hace7Dias.setHours(0, 0, 0, 0)

      const ventasSemana = await fetchSalesFrom(hace7Dias.getTime())
      if (!ventasSemana.length) { setStatus('empty'); return }

      let totalSemanal = 0, transaccionesTotales = 0
      let mejorDia = { nombre: '', total: -1 }, peorDia = { nombre: '', total: Infinity }
      const productSummary = {}, branchSummary = {}, ventasPorDia = {}

      ventasSemana.forEach(sale => {
        if (isAdmin || sale.branch === currentUser?.branch) {
          if (!ventasPorDia[sale.dateString]) {
            const d = new Date(sale.timestamp)
            ventasPorDia[sale.dateString] = { date: sale.dateString, timestamp: sale.timestamp, name: d.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }), total: 0, trans: 0 }
          }
          ventasPorDia[sale.dateString].total += sale.total
          ventasPorDia[sale.dateString].trans++
          totalSemanal += sale.total
          transaccionesTotales++
          if (isAdmin) {
            if (!branchSummary[sale.branch]) branchSummary[sale.branch] = { total: 0, count: 0 }
            branchSummary[sale.branch].total += sale.total
            branchSummary[sale.branch].count++
          }
          sale.items.forEach(item => {
            if (!productSummary[item.name]) productSummary[item.name] = { qty: 0, total: 0, emoji: item.emoji, type: item.saleType }
            productSummary[item.name].qty += item.qty
            productSummary[item.name].total += item.total
          })
        }
      })

      Object.values(ventasPorDia).forEach(day => {
        if (day.total > mejorDia.total) mejorDia = { nombre: day.name, total: day.total }
        if (day.total < peorDia.total) peorDia = { nombre: day.name, total: day.total }
      })

      const days = Object.values(ventasPorDia).sort((a, b) => a.timestamp - b.timestamp)
      if (!days.length) { setStatus('empty'); return }

      const promTicket = transaccionesTotales > 0 ? totalSemanal / transaccionesTotales : 0
      const promDiario = totalSemanal / days.length

      const branches = Object.entries(branchSummary)
        .map(([name, d]) => ({ name, ...d, pct: totalSemanal > 0 ? (d.total / totalSemanal) * 100 : 0, users: state.users?.filter(u => u.branch === name && u.role !== 'admin').map(u => u.username).join(', ') || 'Sin asignar' }))
        .sort((a, b) => b.total - a.total)

      const products = Object.entries(productSummary)
        .map(([name, d]) => ({ name, ...d }))
        .sort((a, b) => b.total - a.total)

      const computed = { reportBranch, totalSemanal, transaccionesTotales, promDiario, promTicket, mejorDia, peorDia, branchSummary, productSummary, days }
      setData({ reportBranch, totalSemanal, transaccionesTotales, promDiario, promTicket, mejorDia, peorDia, branches, products, days })
      setPlainText(buildPlainTextReport({ state, currentUser, isAdmin, ...computed }))
      setStatus('ready')
    } catch (e) {
      console.error(e)
      setStatus('error')
    }
  }

  const copy = () => {
    navigator.clipboard.writeText(plainText)
    showToast('Reporte copiado al portapapeles')
  }

  const maxDayTotal = data ? Math.max(...data.days.map(d => d.total), 1) : 1

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 sm:mb-6">
        <h2 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-slate-100 flex items-center gap-2">
          <span className="text-2xl sm:text-3xl">📈</span> Reporte Semanal
          {data && <span className="text-purple-600 dark:text-purple-400 font-semibold text-sm sm:text-base">({data.reportBranch})</span>}
        </h2>
        <div className="flex gap-2">
          <button onClick={generateReport}
            className="btn-action bg-blue-100 hover:bg-blue-200 dark:bg-blue-950/40 dark:hover:bg-blue-900 text-blue-700 dark:text-blue-400 px-4 sm:px-6 py-2 rounded-xl text-sm sm:text-base font-semibold flex items-center gap-2">
            🔄 Actualizar
          </button>
          <button onClick={copy} disabled={status !== 'ready'}
            className="btn-action bg-blue-500 hover:bg-blue-600 disabled:opacity-40 disabled:pointer-events-none text-white px-4 sm:px-6 py-2 rounded-xl text-sm sm:text-base font-semibold flex items-center gap-2">
            📋 Copiar para WhatsApp
          </button>
        </div>
      </div>

      {status === 'loading' && (
        <section className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-8 text-center text-gray-400 dark:text-slate-500 font-semibold animate-pulse">
          Generando reporte semanal...
        </section>
      )}

      {status === 'error' && (
        <section className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-8 text-center text-red-500 dark:text-red-400 font-semibold">
          Error de red al cargar el reporte.
        </section>
      )}

      {status === 'empty' && (
        <section className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-8 text-center text-gray-400 dark:text-slate-500">
          No hay ventas registradas en los últimos 7 días.
        </section>
      )}

      {status === 'ready' && data && (
        <>
          {/* Stat cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-6">
            <section className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl shadow-xl p-4 sm:p-5 text-white">
              <p className="text-purple-100 text-xs sm:text-sm font-semibold mb-1">Ingreso total</p>
              <p className="text-xl sm:text-2xl font-bold">${data.totalSemanal.toFixed(2)}</p>
            </section>
            <section className="bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl shadow-xl p-4 sm:p-5 text-white">
              <p className="text-blue-100 text-xs sm:text-sm font-semibold mb-1">Transacciones</p>
              <p className="text-xl sm:text-2xl font-bold">{data.transaccionesTotales}</p>
            </section>
            <section className="bg-gradient-to-br from-amber-500 to-orange-600 rounded-2xl shadow-xl p-4 sm:p-5 text-white">
              <p className="text-amber-100 text-xs sm:text-sm font-semibold mb-1">Promedio diario</p>
              <p className="text-xl sm:text-2xl font-bold">${data.promDiario.toFixed(2)}</p>
            </section>
            <section className="bg-gradient-to-br from-emerald-500 to-green-600 rounded-2xl shadow-xl p-4 sm:p-5 text-white">
              <p className="text-emerald-100 text-xs sm:text-sm font-semibold mb-1">Ticket promedio</p>
              <p className="text-xl sm:text-2xl font-bold">${data.promTicket.toFixed(2)}</p>
            </section>
          </div>

          {/* Best / worst day */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mb-4 sm:mb-6">
            <section className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-4 sm:p-5 border-2 border-green-200 dark:border-green-900 flex items-center gap-3">
              <span className="text-3xl sm:text-4xl">🏆</span>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 font-semibold">Mejor día</p>
                <p className="font-bold text-gray-800 dark:text-slate-100 capitalize truncate">{data.mejorDia.nombre}</p>
                <p className="font-bold text-green-600 dark:text-green-400">${data.mejorDia.total.toFixed(2)}</p>
              </div>
            </section>
            <section className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-4 sm:p-5 border-2 border-red-200 dark:border-red-900 flex items-center gap-3">
              <span className="text-3xl sm:text-4xl">📉</span>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 font-semibold">Día más bajo</p>
                <p className="font-bold text-gray-800 dark:text-slate-100 capitalize truncate">{data.peorDia.nombre}</p>
                <p className="font-bold text-red-600 dark:text-red-400">${data.peorDia.total.toFixed(2)}</p>
              </div>
            </section>
          </div>

          {/* Branch breakdown (admin only) */}
          {isAdmin && data.branches.length > 0 && (
            <section className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-4 sm:p-6 mb-4 sm:mb-6">
              <h3 className="text-base sm:text-lg font-bold text-gray-800 dark:text-slate-100 mb-3 sm:mb-4 flex items-center gap-2"><span className="text-xl">🏢</span> Desglose por sucursal</h3>
              <div className="overflow-x-auto no-scrollbar rounded-xl border border-gray-200 dark:border-slate-700">
                <table className="w-full text-left border-collapse min-w-[500px]">
                  <thead>
                    <tr className="bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-slate-300 border-b-2 border-gray-200 dark:border-slate-700 text-sm">
                      <th className="p-3 font-bold">Sucursal</th>
                      <th className="p-3 font-bold text-center">Ventas</th>
                      <th className="p-3 font-bold text-right">Ingreso</th>
                      <th className="p-3 font-bold text-right">% del total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.branches.map(b => (
                      <tr key={b.name} className="border-b border-gray-100 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-900/50">
                        <td className="p-3">
                          <p className="font-bold text-gray-800 dark:text-slate-100">{b.name}</p>
                          <p className="text-xs text-gray-500 dark:text-slate-400">👤 {b.users}</p>
                        </td>
                        <td className="p-3 text-center font-semibold text-gray-600 dark:text-slate-300">{b.count}</td>
                        <td className="p-3 text-right font-bold text-amber-600 dark:text-amber-400">${b.total.toFixed(2)}</td>
                        <td className="p-3 text-right text-gray-500 dark:text-slate-400">{b.pct.toFixed(1)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Products */}
          <section className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-4 sm:p-6 mb-4 sm:mb-6">
            <h3 className="text-base sm:text-lg font-bold text-gray-800 dark:text-slate-100 mb-3 sm:mb-4 flex items-center gap-2"><span className="text-xl">📦</span> Productos más vendidos</h3>
            <div className="overflow-x-auto no-scrollbar rounded-xl border border-gray-200 dark:border-slate-700">
              <table className="w-full text-left border-collapse min-w-[500px]">
                <thead>
                  <tr className="bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-slate-300 border-b-2 border-gray-200 dark:border-slate-700 text-sm">
                    <th className="p-3 font-bold">Producto</th>
                    <th className="p-3 font-bold text-center">Volumen</th>
                    <th className="p-3 font-bold text-right">Ingreso</th>
                  </tr>
                </thead>
                <tbody>
                  {data.products.map(p => (
                    <tr key={p.name} className="border-b border-gray-100 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-900/50">
                      <td className="p-3 font-semibold text-gray-800 dark:text-slate-100">{p.emoji} {p.name}</td>
                      <td className="p-3 text-center text-gray-600 dark:text-slate-300">{p.type === 'pieza' ? `${p.qty} Pz` : `${(p.qty / 1000).toFixed(2)} Kg`}</td>
                      <td className="p-3 text-right font-bold text-green-600 dark:text-green-400">${p.total.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Day by day */}
          <section className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-4 sm:p-6">
            <h3 className="text-base sm:text-lg font-bold text-gray-800 dark:text-slate-100 mb-3 sm:mb-4 flex items-center gap-2"><span className="text-xl">📅</span> Ventas día por día</h3>
            <div className="flex items-end justify-around gap-1 sm:gap-2 md:gap-4 h-40 sm:h-48 bg-gray-50 dark:bg-slate-900/50 rounded-xl p-2 sm:p-4 mb-4">
              {data.days.map(day => {
                const height = Math.max(10, (day.total / maxDayTotal) * 130)
                const kValue = day.total >= 1000 ? `$${(day.total / 1000).toFixed(1)}k` : `$${day.total.toFixed(0)}`
                return (
                  <div key={day.date} className="flex flex-col items-center gap-1 sm:gap-2">
                    <div title={`$${day.total.toFixed(2)}`}
                      className="bg-gradient-to-t from-purple-500 to-pink-500 rounded-t-sm sm:rounded-t-lg w-6 sm:w-8 md:w-12 shadow-sm"
                      style={{ height: `${height}px` }} />
                    <span className="text-[9px] sm:text-[10px] md:text-xs text-gray-500 dark:text-slate-400">{kValue}</span>
                  </div>
                )
              })}
            </div>
            <div className="space-y-1.5">
              {data.days.map(day => (
                <div key={day.date} className="flex items-center justify-between bg-gray-50 dark:bg-slate-900/50 rounded-lg p-2 sm:p-3 text-xs sm:text-sm">
                  <span className="font-semibold text-gray-700 dark:text-slate-200 capitalize">{day.name}</span>
                  <span className="text-gray-500 dark:text-slate-400">{day.trans} tickets</span>
                  <span className="font-bold text-gray-800 dark:text-slate-100">${day.total.toFixed(2)}</span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  )
}
