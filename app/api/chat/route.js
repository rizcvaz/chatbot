import { NextResponse } from "next/server";
import { reply } from "@/lib/bot";
import { products } from "@/lib/products";
import { rupiah } from "@/lib/format";

// Pembatas sederhana per IP (cukup untuk demo; pakai Upstash/Redis untuk produksi).
const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 20;
}

async function askClaude(messages) {
  const catalog = products
    .map((p) => `- ${p.name} (${p.type}), ${rupiah(p.price)}, stok ${p.stock}, ${p.specs}`)
    .join("\n");
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-5-5",
      max_tokens: 500,
      system:
        "Kamu asisten toko komputer dan laptop bernama Sinar Komputer. Jawab singkat dalam bahasa Indonesia yang ramah. " +
        "Hanya rekomendasikan produk dari katalog berikut dan jangan mengarang harga atau stok. " +
        "Jika di luar katalog, sarankan bicara dengan admin.\n\nKatalog:\n" + catalog,
      messages,
    }),
  });
  if (!res.ok) throw new Error(`Claude API ${res.status}`);
  const data = await res.json();
  return data.content.filter((c) => c.type === "text").map((c) => c.text).join("\n");
}

export async function POST(req) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (limited(ip)) return NextResponse.json({ error: "Terlalu banyak pesan. Coba lagi sebentar." }, { status: 429 });

  let body;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Format pesan tidak valid." }, { status: 400 }); }

  const msgs = (Array.isArray(body.messages) ? body.messages : [])
    .slice(-10)
    .map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content ?? "").slice(0, 500) }));
  while (msgs[0]?.role === "assistant") msgs.shift();
  const last = msgs[msgs.length - 1];
  if (!last || last.role !== "user" || !last.content.trim()) return NextResponse.json({ error: "Pesan kosong." }, { status: 400 });

  if (process.env.ANTHROPIC_API_KEY) {
    try { return NextResponse.json({ text: await askClaude(msgs) }); } catch (e) { console.error(e); }
  }
  return NextResponse.json(reply(last.content));
}
