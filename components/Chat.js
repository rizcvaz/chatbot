"use client";
import { useEffect, useRef, useState } from "react";
import { rupiah } from "@/lib/format";
import { STARTER_QUICK } from "@/lib/bot";

const START = [
  {
    role: "assistant",
    text: "Halo, saya asisten Sinar Komputer. Saya bisa membantu memilih laptop atau PC, cek stok dan harga, garansi, cicilan, dan status servis.",
    quick: STARTER_QUICK,
  },
];

function PriceTag({ p }) {
  const stock = p.stock === 0 ? "Habis" : p.stock <= 3 ? `Tersisa ${p.stock}` : "Ready";
  return (
    <article className="tag">
      <h3>{p.name}</h3>
      <p className="specs">{p.specs}</p>
      <p className="row">
        <strong>{rupiah(p.price)}</strong>
        <span className={p.stock === 0 ? "stock out" : "stock"}>{stock}</span>
      </p>
    </article>
  );
}

export default function Chat() {
  const [messages, setMessages] = useState(START);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages, busy]);

  async function send(raw) {
    const content = raw.trim();
    if (!content || busy) return;
    const next = [...messages, { role: "user", text: content }];
    setMessages(next);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.map((m) => ({ role: m.role, content: m.text })) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memuat jawaban.");
      setMessages((m) => [...m, { role: "assistant", text: data.text, products: data.products, quick: data.quick }]);
    } catch (e) {
      setMessages((m) => [...m, { role: "assistant", text: `${e.message} Coba kirim ulang pesan Anda.` }]);
    } finally {
      setBusy(false);
    }
  }

  const lastIndex = messages.length - 1;

  return (
    <section className="chat" aria-label="Percakapan dengan asisten toko">
      <div className="log" role="log" aria-live="polite">
        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.role}`}>
            <p className="bubble">{m.text}</p>
            {m.products?.length > 0 && (
              <div className="tags">{m.products.map((p) => <PriceTag key={p.id} p={p} />)}</div>
            )}
            {i === lastIndex && m.quick && !busy && (
              <div className="chips">
                {m.quick.map((q) => <button key={q} type="button" onClick={() => send(q)}>{q}</button>)}
              </div>
            )}
          </div>
        ))}
        {busy && <div className="msg assistant"><p className="bubble typing" aria-label="Asisten sedang mengetik"><i /><i /><i /></p></div>}
        <div ref={endRef} />
      </div>
      <form className="composer" onSubmit={(e) => { e.preventDefault(); send(input); }}>
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Tulis pertanyaan Anda" aria-label="Pesan" maxLength={500} />
        <button type="submit" disabled={busy || !input.trim()}>Kirim</button>
      </form>
    </section>
  );
}
