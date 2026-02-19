import { readItems, updateItemRow } from "@/lib/sheets";
import { todayMMDDYYYY } from "@/lib/date";

/**
 * POST body:
 *  { rowNumber: number, action: "add" | "use" | "setThreshold", low_threshold?: number }
 */
export async function POST(req) {
  try {
    const { rowNumber, action, low_threshold } = await req.json();

    if (!rowNumber) {
      return new Response(JSON.stringify({ error: "Missing rowNumber" }), { status: 400 });
    }

    const items = await readItems();
    const it = items.find((x) => x._rowNumber === rowNumber);

    if (!it) {
      return new Response(JSON.stringify({ error: "Item not found" }), { status: 404 });
    }

    const today = todayMMDDYYYY();

    if (action === "add") {
      const newQty = (it.qty || 0) + 1;
      await updateItemRow({ rowNumber, qty: newQty, lastAddedAt: today });
      return Response.json({ ok: true, qty: newQty });
    }

    if (action === "use") {
      const newQty = Math.max(0, (it.qty || 0) - 1);
      await updateItemRow({ rowNumber, qty: newQty, lastUsedAt: today });
      return Response.json({ ok: true, qty: newQty });
    }

    if (action === "setThreshold") {
      const th = Number(low_threshold);
      if (Number.isNaN(th) || th < 0) {
        return new Response(JSON.stringify({ error: "Invalid low_threshold" }), { status: 400 });
      }
      await updateItemRow({ rowNumber, low_threshold: th });
      return Response.json({ ok: true, low_threshold: th });
    }

    return new Response(JSON.stringify({ error: "Invalid action" }), { status: 400 });
  } catch (e) {
    return new Response(JSON.stringify({ error: e.message }), { status: 500 });
  }
}
