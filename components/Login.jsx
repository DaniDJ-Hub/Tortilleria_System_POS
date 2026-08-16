'use client'

import { useState } from 'react'
import Image from 'next/image'
import { Eye, EyeOff } from 'lucide-react'
import { useApp } from '@/context/AppContext'
import ThemeToggle from '@/components/ui/ThemeToggle'

export default function Login() {
  const { state, setCurrentUser, showToast } = useApp()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPwd, setShowPwd] = useState(false)

  const handleLogin = (e) => {
    e.preventDefault()
    const matched = state.users.find(
      u => u.username.toLowerCase() === username.toLowerCase() && u.password === password
    )
    if (matched) {
      setCurrentUser(matched)
      localStorage.setItem('pos_current_user', JSON.stringify(matched))
      showToast(`Bienvenido, ${matched.username}`)
    } else {
      showToast('Usuario o contraseña incorrectos', 'error')
    }
  }

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-amber-500 to-orange-600 dark:from-amber-800 dark:to-orange-900 flex items-center justify-center p-4">
      <div className="pointer-events-none absolute inset-0 -z-10"
        style={{ background: 'radial-gradient(120% 90% at 85% 15%, rgba(20,83,43,0.45), transparent 55%)' }} />
      <div className="absolute top-4 right-4"><ThemeToggle /></div>
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md p-6 sm:p-8 animate-slide">
        <div className="text-center mb-6 sm:mb-8">
          <Image src="/logo-placeholder.svg" alt="Logo Xavi" width={96} height={96} unoptimized className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover mx-auto mb-3 shadow-md border-2 border-amber-100 dark:border-amber-900" />
          <h2 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-slate-100">Xavi</h2>
          <p className="text-sm sm:text-base text-gray-500 dark:text-slate-400">Sistema Multi-Sucursal Comercializadora</p>
        </div>
        <form onSubmit={handleLogin} className="space-y-4 sm:space-y-5">
          <div>
            <label className="text-xs sm:text-sm font-semibold text-gray-600 dark:text-slate-300">Usuario</label>
            <input
              type="text" required value={username} onChange={e => setUsername(e.target.value)}
              className="w-full border-2 border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-gray-900 dark:text-slate-100 rounded-xl px-4 py-3 mt-1 text-sm sm:text-base focus:border-amber-500 focus:outline-none"
              placeholder="Ej: sucursal uno"
            />
          </div>
          <div>
            <label className="text-xs sm:text-sm font-semibold text-gray-600 dark:text-slate-300">Contraseña</label>
            <div className="relative mt-1">
              <input
                type={showPwd ? 'text' : 'password'} required value={password} onChange={e => setPassword(e.target.value)}
                className="w-full border-2 border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-gray-900 dark:text-slate-100 rounded-xl pl-4 pr-12 py-3 text-sm sm:text-base focus:border-amber-500 focus:outline-none"
                placeholder="••••••••"
              />
              <button type="button" onClick={() => setShowPwd(v => !v)}
                aria-label={showPwd ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-400 hover:text-amber-500 transition-colors">
                {showPwd ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>
          <button type="submit"
            className="w-full bg-amber-500 hover:bg-amber-600 text-white font-bold py-3 sm:py-4 rounded-xl transition shadow-lg hover:shadow-xl mt-2 text-sm sm:text-base">
            Ingresar al Sistema
          </button>
        </form>
      </div>
    </div>
  )
}
