import { readCategories } from "@/lib/sheets";

export const revalidate = 10; // ✅ cache 10 giây (Next sẽ không gọi Google liên tục)

export async function GET() {
  try {
    const categories = await readCategories();
    return Response.json({ categories });
  } catch (e) {
    return new Response(JSON.stringify({ error: e.message }), { status: 500 });
  }
}
