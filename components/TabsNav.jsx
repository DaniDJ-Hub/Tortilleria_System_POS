'use client'

import { useEffect, useRef, useState } from 'react'
import {
  ShoppingCart, Receipt, Wheat, Package, ClipboardList,
  BarChart3, TrendingUp, Activity, Users, Calendar, FileText,
} from 'lucide-react'
import { useApp } from '@/context/AppContext'

const TABS = [
  { id: 'punto-venta', label: 'Punto de Venta', icon: ShoppingCart, always: true },
  { id: 'ventas-dia', label: 'Ventas del Día', icon: Receipt, always: true },
  { id: 'almacen', label: 'Almacén', icon: Wheat, always: true },
  { id: 'inventario-productos', label: 'Stock Piezas', icon: Package, adminOnly: true },
  { id: 'registro-entradas', label: 'Registro Entradas', icon: ClipboardList, adminOnly: true },
  { id: 'reporte-diario', label: 'Diario', icon: BarChart3, always: true },
  { id: 'reporte-semanal', label: 'Semanal', icon: TrendingUp, always: true },
  { id: 'estadisticas', label: 'Estadísticas', icon: Activity, always: true },
  { id: 'usuarios', label: 'Usuarios', icon: Users, adminOnly: true },
  { id: 'calendario', label: 'Calendario', icon: Calendar, adminOnly: true },
  { id: 'mensual', label: 'Cierre Mensual', icon: FileText, adminOnly: true },
]

export default function TabsNav({ activeTab, onTabChange }) {
  const { currentUser } = useApp()
  const sliderRef = useRef(null)
  const isAdmin = currentUser?.role === 'admin'

  const visibleTabs = TABS.filter(t => t.always || (isAdmin && t.adminOnly))

  // Overflow affordance: fade the edges when there are tabs scrolled out of view
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)

  const updateScrollFade = () => {
    const el = sliderRef.current
    if (!el) return
    setCanScrollLeft(el.scrollLeft > 4)
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4)
  }

  useEffect(() => {
    updateScrollFade()
    window.addEventListener('resize', updateScrollFade)
    return () => window.removeEventListener('resize', updateScrollFade)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleTabs.length])

  // Drag to scroll
  const drag = useRef({ isDown: false, startX: 0, scrollLeft: 0 })

  const onMouseDown = (e) => {
    drag.current = { isDown: true, startX: e.pageX - sliderRef.current.offsetLeft, scrollLeft: sliderRef.current.scrollLeft }
    sliderRef.current.style.cursor = 'grabbing'
  }
  const onMouseUp = () => { drag.current.isDown = false; sliderRef.current.style.cursor = 'grab' }
  const onMouseMove = (e) => {
    if (!drag.current.isDown) return
    e.preventDefault()
    const x = e.pageX - sliderRef.current.offsetLeft
    const walk = (x - drag.current.startX) * 1.5
    sliderRef.current.scrollLeft = drag.current.scrollLeft - walk
    updateScrollFade()
  }
  const onWheel = (e) => {
    if (e.deltaY !== 0) { e.preventDefault(); sliderRef.current.scrollLeft += e.deltaY }
    updateScrollFade()
  }

  return (
    <div className="bg-white dark:bg-slate-800 shadow-md border-b-2 sm:border-b-4 border-amber-500 dark:border-amber-600 sticky top-0 z-40 shrink-0 no-print">
      <div className="max-w-7xl mx-auto px-2 sm:px-4 relative">
        {canScrollLeft && (
          <div className="pointer-events-none absolute left-2 sm:left-4 top-0 bottom-0 w-8 sm:w-12 z-10 bg-gradient-to-r from-white dark:from-slate-800 to-transparent" />
        )}
        {canScrollRight && (
          <div className="pointer-events-none absolute right-2 sm:right-4 top-0 bottom-0 w-8 sm:w-12 z-10 bg-gradient-to-l from-white dark:from-slate-800 to-transparent" />
        )}
        <div
          ref={sliderRef}
          className="flex gap-1 sm:gap-2 overflow-x-auto no-scrollbar py-1 sm:py-0 select-none"
          style={{ cursor: 'grab' }}
          onMouseDown={onMouseDown}
          onMouseLeave={onMouseUp}
          onMouseUp={onMouseUp}
          onMouseMove={onMouseMove}
          onWheel={onWheel}
          onScroll={updateScrollFade}
        >
          {visibleTabs.map(tab => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`px-4 py-3 sm:px-6 sm:py-4 font-bold text-center whitespace-nowrap border-b-2 sm:border-b-4 text-sm sm:text-base transition hover:bg-amber-50 dark:hover:bg-slate-700 flex items-center gap-2
                  ${activeTab === tab.id
                    ? 'border-amber-500 text-amber-600 dark:text-amber-400'
                    : 'border-transparent text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-700'}`}
              >
                <Icon size={18} strokeWidth={2.25} className="shrink-0" />
                {tab.label}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
