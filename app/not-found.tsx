import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gray-50 text-center" dir="rtl">
      <h1 className="text-4xl font-black text-gray-800 mb-2">404</h1>
      <p className="text-gray-600 mb-6">الصفحة المطلوبة غير موجودة</p>
      <Link
        href="/"
        className="px-6 py-2.5 bg-[#1976d2] text-white rounded-xl font-bold text-sm shadow-md hover:bg-[#1565c0] transition-colors"
      >
        العودة للرئيسية
      </Link>
    </div>
  );
}
