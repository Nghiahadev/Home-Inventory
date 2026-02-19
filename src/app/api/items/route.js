import { readItems } from "@/lib/sheets";

export const revalidate = 5; // ✅ items đổi thường xuyên hơn -> cache 5 giây

export async function GET() {
  try {
    const items = await readItems();
    return Response.json({ items });
  } catch (e) {
    return new Response(JSON.stringify({ error: e.message }), { status: 500 });
  }
}
