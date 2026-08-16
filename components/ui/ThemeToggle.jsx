'use client'

import { useEffect, useState } from 'react'
import { useTheme } from 'next-themes'
import { Sun, Moon, Monitor } from 'lucide-react'

export default function ThemeToggle({ className = '' }) {
  const { theme, setTheme, resolvedTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  // Avoid hydration mismatch: only read theme after mount
  useEffect(() => setMounted(true), [])

  const cycle = () => {
    if (theme === 'system') setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')
    else if (theme === 'light') setTheme('dark')
    else setTheme('system')
  }

  if (!mounted) {
    return <div className={`w-10 h-10 rounded-full bg-white/20 ${className}`} />
  }

  const Icon = theme === 'system' ? Monitor : resolvedTheme === 'dark' ? Moon : Sun
  const label = theme === 'system' ? 'Automático' : resolvedTheme === 'dark' ? 'Oscuro' : 'Claro'

  return (
    <button
      type="button"
      onClick={cycle}
      title={`Tema: ${label} (click para cambiar)`}
      className={`w-10 h-10 shrink-0 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur flex items-center justify-center transition ${className}`}
    >
      <Icon size={18} strokeWidth={2.25} className="text-white" />
    </button>
  )
}
