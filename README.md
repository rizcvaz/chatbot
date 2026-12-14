# Sinar Komputer Chatbot

Chatbot web untuk toko komputer dan laptop, dibuat dengan Next.js (App Router).
Fitur: rekomendasi produk berdasarkan budget dan kebutuhan, cek stok dan harga, simulasi cicilan, garansi, jam buka, dan cek status servis lewat nomor tiket.

## Menjalankan

```bash
npm install
npm run dev
```

Buka http://localhost:3000.

## Dua mode jawaban

- **Mesin aturan (default).** Berjalan lokal tanpa biaya, logikanya di `lib/bot.js`.
- **Claude API (opsional).** Salin `.env.example` menjadi `.env.local`, isi `ANTHROPIC_API_KEY`. Route `app/api/chat/route.js` akan memakai Claude dengan katalog produk sebagai konteks, dan kembali ke mesin aturan jika API gagal. Key hanya dipakai di server, tidak pernah dikirim ke browser.

## Deploy

Push ke GitHub lalu impor ke Vercel. Tambahkan `ANTHROPIC_API_KEY` di Environment Variables jika ingin mode AI. Pembatas 20 pesan per menit per IP sudah ada di route, tetapi untuk trafik publik yang serius ganti dengan Upstash Redis.

## Struktur

```
app/api/chat/route.js   endpoint chat, pembatas, opsi Claude
app/page.js             halaman utama
components/Chat.js      antarmuka percakapan dan kartu harga
lib/products.js         katalog contoh (ganti dengan database atau Google Sheets)
lib/bot.js              deteksi maksud dan penyusun jawaban
```

## Ide pengembangan untuk portofolio

- Simpan data lead dan permintaan servis ke Google Sheets.
- Kirim notifikasi pesanan ke Telegram lewat Bot API.
- Ambil katalog dari database sungguhan (Supabase atau Postgres).
