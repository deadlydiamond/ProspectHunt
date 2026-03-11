"use client";

export function Hero() {
  return (
    <section className="relative pt-24 pb-12 px-6 lg:px-10 overflow-hidden">
      {/* Background blobs */}
      <div className="absolute top-0 -left-40 w-[400px] h-[400px] rounded-full bg-[#C6FB50]/5 blur-[120px] animate-blob" />
      <div className="absolute bottom-0 right-0 w-[300px] h-[300px] rounded-full bg-[#C6FB50]/3 blur-[100px] animate-blob" style={{ animationDelay: "-4s" }} />

      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-8">
        <div className="flex-1">
          <div className="inline-flex items-center gap-2 bg-[#C6FB50]/10 border border-[#C6FB50]/20 rounded-full px-3 py-1.5 mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-[#C6FB50] animate-pulse" />
            <span className="text-xs text-[#C6FB50]">Google Places API</span>
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.05] mb-4">
            Find clients
            <br />
            <span className="text-[#C6FB50]">the web forgot.</span>
          </h1>
          <p className="text-base text-[#8a8a8a] max-w-md leading-relaxed">
            Scan any location. Surface businesses without a website.
            Map them, route them, close the deal.
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 shrink-0">
          {[
            { value: "10km+", label: "Scan radius" },
            { value: "12", label: "Categories" },
            { value: "Live", label: "Progress" },
            { value: "XLSX", label: "Export" },
          ].map((stat, i) => (
            <div key={i} className="bg-[#141414] border border-white/5 rounded-2xl px-5 py-4 text-center min-w-[110px]">
              <div className="text-xl font-bold text-[#C6FB50] mb-0.5">{stat.value}</div>
              <div className="text-xs text-[#555]">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
