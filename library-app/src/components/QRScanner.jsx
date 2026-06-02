import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

export default function QRScanner({ onScan, onClose }) {
  const scannerRef = useRef(null)
  const divId = 'qr-reader'

  useEffect(() => {
    let scanner = null

    async function start() {
      const { Html5QrcodeScanner } = await import('html5-qrcode')
      scanner = new Html5QrcodeScanner(
        divId,
        { fps: 10, qrbox: { width: 250, height: 250 }, aspectRatio: 1.0 },
        false
      )
      scanner.render(
        (text) => {
          onScan(text.trim())
          onClose()
        },
        (err) => { /* ignore scan errors */ }
      )
      scannerRef.current = scanner
    }

    start()

    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(() => {})
      }
    }
  }, [])

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex flex-col items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-sm overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
          <span className="font-semibold text-gray-900">Scan QR Code</span>
          <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>
        <div className="p-4">
          <div id={divId} className="rounded-xl overflow-hidden" />
          <p className="text-xs text-gray-500 text-center mt-3">
            Point camera at the book's QR code
          </p>
        </div>
      </div>
    </div>
  )
}
