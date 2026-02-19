import { NextResponse } from "next/server";
import { addItem } from "@/lib/sheets";
import { todayMMDDYYYY } from "@/lib/date";

export async function POST(req) {
  try {
    const body = await req.json();

    const { item_name, category, qty } = body;

    // ===== Validate =====
    if (!item_name || !category) {
      return NextResponse.json(
        { error: "Missing item_name or category" },
        { status: 400 }
      );
    }

    const qtyNum = Number(qty);

    if (isNaN(qtyNum) || qtyNum < 0) {
      return NextResponse.json(
        { error: "Qty must be a valid number >= 0" },
        { status: 400 }
      );
    }

    // ===== Rule cố định =====
    // Low stock nếu qty < 1
    const lowThreshold = 1;

    const todayStr = todayMMDDYYYY();

    // ===== Add vào Google Sheets =====
    await addItem({
      item_name: String(item_name).trim(),
      category: String(category).trim(),
      qty: qtyNum,
      low_threshold: lowThreshold,
      createdAt: todayStr,
      lastAddedAt: todayStr,
      lastUsedAt: "",
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("ADD ITEM ERROR:", err);

    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
