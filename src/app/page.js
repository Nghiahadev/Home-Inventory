"use client";

import { useEffect, useMemo, useState } from "react";
import Fuse from "fuse.js";
import { motion } from "framer-motion";
import { slugify } from "@/lib/date";

const isLow = (it) => Number(it.qty || 0) <= Number(it.low_threshold || 2);

export default function HomePage() {
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);

  // Search
  const [q, setQ] = useState("");
  const [openSuggest, setOpenSuggest] = useState(false);

  // Add item form
  const [newName, setNewName] = useState("");
  const [newCat, setNewCat] = useState("");
  const [newQty, setNewQty] = useState(1);

  async function loadAll() {
    const [cRes, iRes] = await Promise.all([fetch("/api/categories"), fetch("/api/items")]);
    const cData = await cRes.json();
    const iData = await iRes.json();
    setCategories(cData.categories || []);
    setItems(iData.items || []);
  }

  useEffect(() => {
    loadAll();
  }, []);

  const fuse = useMemo(
    () => new Fuse(items, { keys: ["item_name", "category"], threshold: 0.35 }),
    [items]
  );

  const suggestions = useMemo(() => {
    if (!q.trim()) return [];
    return fuse.search(q).slice(0, 7).map((r) => r.item);
  }, [q, fuse]);

  async function addItem() {
    if (!newName.trim() || !newCat.trim()) {
      alert("Vui lòng nhập tên item và chọn category");
      return;
    }

    const res = await fetch("/api/item/add", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
body: JSON.stringify({
  item_name: newName.trim(),
  category: newCat.trim(),
  qty: Number(newQty || 1),
}),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      alert(data.error || "Add item failed");
      return;
    }

    setNewName("");
    setNewCat("");
    setNewThreshold(2);
    await loadAll();
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-slate-50">
      <div className="mx-auto max-w-6xl px-5 py-12">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div className="text-4xl font-black text-slate-950">Home Inventory</div>
          <div className="mt-2 text-slate-600">
            Minimal • Smart Search • Low Stock • Google Sheets
          </div>
        </motion.div>

        {/* Search with suggestions */}
        <div className="relative mb-8">
          <input
            className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-4 text-slate-900 shadow-sm outline-none placeholder:text-slate-400 focus:border-slate-300"
            placeholder="Search…"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setOpenSuggest(true);
            }}
            onFocus={() => q && setOpenSuggest(true)}
            onBlur={() => setTimeout(() => setOpenSuggest(false), 120)}
            onKeyDown={(e) => {
              if (e.key === "Enter") setOpenSuggest(true);
            }}
          />

          {openSuggest && suggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-[62px] z-20 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg">
              {suggestions.map((s) => (
                <a
                  key={s._rowNumber}
                  href={`/category/${slugify(s.category)}?focus=${encodeURIComponent(s.item_name)}`}
                  className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-slate-50"
                >
                  <div>
                    <div className="font-extrabold text-slate-950">{s.item_name}</div>
                    <div className="text-sm text-slate-600">{s.category}</div>
                  </div>
                  <div className="text-right">
                    <div className={`font-black ${isLow(s) ? "text-red-600" : "text-slate-950"}`}>
                      qty {s.qty} {isLow(s) ? "• Low Stock" : ""}
                    </div>
                    <div className="text-xs text-slate-500">
                      added: {s.lastAddedAt || "-"} • used: {s.lastUsedAt || "-"}
                    </div>
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>

        {/* Add Item */}
        <div className="mb-10 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="text-lg font-extrabold text-slate-950">Add Item</div>
<div className="mt-4 grid gap-3 md:grid-cols-4">
  {/* Item name */}
  <div>
    <div className="mb-1 text-xs font-semibold text-slate-600">Tên item</div>
    <input
      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 outline-none placeholder:text-slate-400 focus:border-slate-300"
      placeholder="VD: Rau muống"
      value={newName}
      onChange={(e) => setNewName(e.target.value)}
    />
  </div>

  {/* Category */}
  <div>
    <div className="mb-1 text-xs font-semibold text-slate-600">Category</div>
    <select
      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 outline-none focus:border-slate-300"
      value={newCat}
      onChange={(e) => setNewCat(e.target.value)}
    >
      {categories.length === 0 ? (
        <option value="">(Chưa có category)</option>
      ) : (
        categories.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))
      )}
    </select>
  </div>

  {/* Qty */}
  <div>
    <div className="mb-1 text-xs font-semibold text-slate-600">Số lượng (Qty)</div>
    <input
      type="number"
      min="1"
      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 outline-none focus:border-slate-300"
      value={newQty}
      onChange={(e) => setNewQty(e.target.value)}
      placeholder="VD: 2 hoặc 3"
    />
  </div>

  {/* Add */}
  <div className="flex items-end">
    <button
      onClick={addItem}
      className="w-full rounded-xl bg-slate-950 px-4 py-3 font-extrabold text-white hover:opacity-95"
    >
      Add
    </button>
  </div>
</div>

        </div>

        {/* Category cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((c) => {
            const count = items.filter((it) => it.category === c).length;
            const lowCount = items.filter((it) => it.category === c && isLow(it)).length;

            return (
              <a
                key={c}
                href={`/category/${slugify(c)}`}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <div className="text-lg font-extrabold text-slate-950">{c}</div>
                  {lowCount > 0 && (
                    <span className="rounded-full border border-red-100 bg-red-50 px-3 py-1 text-xs font-extrabold text-red-700">
                      Low {lowCount}
                    </span>
                  )}
                </div>
                <div className="mt-2 text-sm text-slate-600">{count} items</div>
              </a>
            );
          })}
        </div>
      </div>
    </div>
  );
}
