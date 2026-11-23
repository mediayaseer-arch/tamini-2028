import React from "react"

interface UnifiedSpinnerProps {
  message?: string
  submessage?: string
}

export function UnifiedSpinner({ 
  message = "جاري المعالجة", 
  submessage = "الرجاء الانتظار...." 
}: UnifiedSpinnerProps) {
  return (
    <div className="fixed inset-0 bg-[#1565c0]/95 flex items-center justify-center z-50">
      <div className="text-center space-y-4">
        <img
          src="/assets/aistudio/tam-loader__1__cb6042da.svg"
          alt="جاري المعالجة"
          className="w-20 h-20 animate-spin mx-auto object-contain"
          referrerPolicy="no-referrer"
        />
        <p className="text-white text-xl font-bold mb-1">{message}</p>
        <p className="text-blue-100 text-sm">{submessage}</p>
      </div>
    </div>
  )
}

export function SimpleSpinner() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1976d2] to-[#0d47a1] flex items-center justify-center">
      <img
        src="/assets/aistudio/tam-loader__1__cb6042da.svg"
        alt="جاري التحميل"
        className="w-16 h-16 animate-spin object-contain"
        referrerPolicy="no-referrer"
      />
    </div>
  )
}
