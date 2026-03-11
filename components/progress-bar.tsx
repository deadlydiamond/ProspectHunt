"use client";

interface ProgressBarProps {
  message: string;
  current?: number;
  total?: number;
}

export function ProgressBar({ message, current, total }: ProgressBarProps) {
  const pct = current && total ? Math.round((current / total) * 100) : 0;

  return (
    <div className="bg-[#141414] rounded-2xl border border-white/5 p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-3 h-3 rounded-full bg-[#C6FB50] animate-pulse" />
        <p className="text-sm text-[#8a8a8a]">{message}</p>
      </div>
      {current !== undefined && total !== undefined && (
        <>
          <div className="w-full bg-[#1a1a1a] rounded-full h-2 overflow-hidden">
            <div
              className="bg-[#C6FB50] h-2 rounded-full transition-all duration-500 ease-out"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="flex justify-between mt-3">
            <span className="text-xs text-[#555]">
              {current} of {total} places
            </span>
            <span className="text-sm font-bold text-[#C6FB50]">
              {pct}%
            </span>
          </div>
        </>
      )}
    </div>
  );
}
