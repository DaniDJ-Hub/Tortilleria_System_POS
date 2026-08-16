import './globals.css'
import ThemeProvider from '@/components/ui/ThemeProvider'

export const metadata = {
  title: 'Xavi Comercializadora - POS',
  description: 'Sistema Multi-Sucursal Comercializadora Xavi',
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }) {
  return (
    <html lang="es" className="h-full" suppressHydrationWarning>
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&display=swap"
          rel="stylesheet"
        />
        <script
          src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js"
          defer
        />
      </head>
      <body className="h-full bg-amber-50 dark:bg-slate-900 text-gray-900 dark:text-slate-100">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  )
}
