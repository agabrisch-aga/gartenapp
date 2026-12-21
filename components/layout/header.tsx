export function Header() {
  return (
    <header className="border-b border-emerald-900/10 bg-white/80 px-4 py-4 backdrop-blur md:px-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm text-emerald-700">Willkommen zurück</p>
          <h1 className="text-xl font-semibold text-emerald-950">Mein Garten</h1>
        </div>
        <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-800">
          MVP
        </span>
      </div>
    </header>
  );
}
