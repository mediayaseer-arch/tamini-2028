export function FullPageLoader() {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-white/90 backdrop-blur-sm">
      <img
        src="/assets/aistudio/tam-loader__1__cb6042da.svg"
        alt="جاري التحميل"
        className="w-16 h-16 animate-spin object-contain"
        referrerPolicy="no-referrer"
      />
      <p className="text-sm font-medium text-gray-600">جاري التحميل...</p>
    </div>
  );
}
