"use client";

export function Nav() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-[#0a0a0a] border-b border-white/5 h-14">
      <div className="flex items-center justify-between px-4 h-full">
        {/* Logo */}
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#C6FB50] flex items-center justify-center">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <circle cx="10" cy="10" r="7" stroke="#0a0a0a" strokeWidth="2.5" />
              <line x1="15" y1="15" x2="21" y2="21" stroke="#0a0a0a" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </div>
          <span className="text-base font-bold tracking-tight">
            prospect<span className="text-[#C6FB50]">hunt</span>
          </span>
        </div>

        <span className="text-xs text-[#555] hidden md:block">
          Find businesses without a website near any location
        </span>

        <div className="flex items-center gap-1.5 text-xs text-[#C6FB50]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#C6FB50] animate-pulse" />
          Ready
        </div>
      </div>
    </nav>
  );
}
