"use client";

import { use, useEffect, useMemo, useState } from "react";
import { slugify } from "@/lib/date";

const isLow = (it) => Number(it.qty || 0) <= Number(it.low_threshold || 2);

export default function CategoryPage({ params, searchParams }) {
  // ✅ Next 16.1 + Turbopack: params có thể là Promise => unwrap bằng use()
  const { slug } = use(params);

  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

async function loadAll() {
  setLoading(true);
  try {
    const [cRes, iRes] = await Promise.all([
      fetch("/api/categories"),
      fetch("/api/items"),
    ]);

    const cData = await cRes.json();
    const iData = await iRes.json();

    setCategories(cData.categories || []);
    setItems(iData.items || []);
  } finally {
    setLoading(false);
  }
}


  useEffect(() => {
    loadAll();
  }, []);

  const categoryName = useMemo(() => {
    const found = categories.find((c) => slugify(c) === slug);
    return found || "";
  }, [categories, slug]);

  const list = useMemo(() => {
    if (!categoryName) return [];
    return items.filter((it) => it.category === categoryName);
  }, [items, categoryName]);

  const focusName = searchParams?.focus ? decodeURIComponent(searchParams.focus) : "";

  async function act(rowNumber, action) {
    const res = await fetch("/api/item/adjust", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rowNumber, action }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      alert(data.error || "Action failed");
      return;
    }
    await loadAll();
  }

  async function setThreshold(rowNumber, low_threshold) {
    const res = await fetch("/api/item/adjust", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rowNumber, action: "setThreshold", low_threshold }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      alert(data.error || "Set threshold failed");
      return;
    }
    await loadAll();
  }

  // ---------- UI STATES ----------
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-white to-slate-50">
        <div className="mx-auto max-w-6xl px-5 py-12">
          <a href="/" className="text-slate-600 hover:text-slate-950">
            ← Back
          </a>
          <div className="mt-3 text-3xl font-black text-slate-950">Đang tải…</div>
          <div className="mt-6 h-24 rounded-2xl border border-slate-200 bg-white/60 animate-pulse" />
        </div>
      </div>
    );
  }

  if (err) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-white to-slate-50">
        <div className="mx-auto max-w-6xl px-5 py-12">
          <a href="/" className="text-slate-600 hover:text-slate-950">
            ← Back
          </a>
          <div className="mt-3 text-3xl font-black text-slate-950">Lỗi tải dữ liệu</div>
          <div className="mt-2 text-red-600 font-semibold">{err}</div>
          <button
            onClick={loadAll}
            className="mt-6 rounded-xl bg-slate-950 px-4 py-3 font-extrabold text-white hover:opacity-95"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!categoryName) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-white to-slate-50">
        <div className="mx-auto max-w-6xl px-5 py-12">
          <a href="/" className="text-slate-600 hover:text-slate-950">
            ← Back
          </a>
          <div className="mt-3 text-3xl font-black text-slate-950">Không tìm thấy category</div>
          <div className="mt-2 text-slate-600">
            slug: <span className="font-mono">{slug}</span>
          </div>
          <div className="mt-2 text-slate-600">
            categories loaded: {categories.length} • items loaded: {items.length}
          </div>
          <div className="mt-4 text-sm text-slate-500">
            Ví dụ: “Đồ Bếp” → slug “do-bep”
          </div>
        </div>
      </div>
    );
  }

  // ---------- MAIN ----------
  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-slate-50">
      <div className="mx-auto max-w-6xl px-5 py-12">
        <a href="/" className="text-slate-600 hover:text-slate-950">
          ← Back
        </a>

        <div className="mt-3 text-3xl font-black text-slate-950">{categoryName}</div>
        <div className="mt-2 text-slate-600">{list.length} items</div>

        <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="grid grid-cols-12 gap-3 bg-slate-50 px-4 py-3 text-sm font-extrabold text-slate-600">
            <div className="col-span-3">Item</div>
            <div className="col-span-2">Qty</div>
            <div className="col-span-2">Low threshold</div>
            <div className="col-span-2">Last Added</div>
            <div className="col-span-2">Last Used</div>
            <div className="col-span-1 text-right">Actions</div>
          </div>

          {list.map((it) => {
            const highlight = focusName && it.item_name === focusName;

            return (
              <div
                key={it._rowNumber}
                className={[
                  "grid grid-cols-12 gap-3 border-t border-slate-200 px-4 py-3",
                  isLow(it) ? "bg-red-50" : "bg-white",
                  highlight ? "ring-2 ring-indigo-300" : "",
                ].join(" ")}
              >
                <div className="col-span-3 font-extrabold text-slate-950">
                  {it.item_name}
                  {isLow(it) && (
                    <span className="ml-2 text-xs font-black text-red-700">Low Stock</span>
                  )}
                </div>

                <div className={`col-span-2 font-black ${isLow(it) ? "text-red-700" : "text-slate-950"}`}>
                  {it.qty}
                </div>

                <div className="col-span-2">
                  <input
                    type="number"
                    min="0"
                    defaultValue={it.low_threshold || 2}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-slate-300"
                    onBlur={(e) => setThreshold(it._rowNumber, Number(e.target.value || 0))}
                  />
                </div>

                <div className="col-span-2 text-slate-600">{it.lastAddedAt || "-"}</div>
                <div className="col-span-2 text-slate-600">{it.lastUsedAt || "-"}</div>

<div className="col-span-1 flex justify-end">
<button
  onClick={() => act(it._rowNumber, "use")}
  disabled={Number(it.qty) <= 0}
  className={[
    "group relative inline-flex h-11 w-11 items-center justify-center rounded-full",
    "border border-slate-200 bg-white shadow-sm",
    "transition-all duration-200 ease-out",
    "hover:-translate-y-0.5 hover:shadow-md",
    "active:translate-y-0",
    Number(it.qty) <= 0
      ? "opacity-40 cursor-not-allowed"
      : "hover:border-slate-300",
  ].join(" ")}
  title="Sử dụng (-1)"
>
  {/* glow ring on hover */}
  <span
    className="pointer-events-none absolute inset-0 rounded-full opacity-0 blur-md transition-opacity duration-200 group-hover:opacity-100"
    style={{
      background:
        "radial-gradient(60% 60% at 50% 50%, rgba(59,130,246,0.20), transparent 70%)",
    }}
  />

  {/* minus icon */}
  <span className="relative text-lg font-black text-slate-950">–</span>
</button>

</div>

              </div>
            );
          })}

          {list.length === 0 && (
            <div className="px-4 py-6 text-slate-600">Chưa có item nào trong category này.</div>
          )}
        </div>

      </div>
    </div>
  );
}
