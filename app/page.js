import Chat from "@/components/Chat";

export default function Page() {
  return (
    <main className="shell">
      <aside className="store">
        <h1>Sinar Komputer</h1>
        <p className="lead">Laptop, PC rakitan, dan aksesori. Tanya asisten kami sebelum memilih.</p>
        <dl>
          <dt>Jam buka</dt>
          <dd>Senin sampai Sabtu 09.00 sampai 20.00, Minggu 10.00 sampai 17.00</dd>
          <dt>Garansi</dt>
          <dd>Resmi 1 tahun untuk semua unit</dd>
          <dt>Cicilan</dt>
          <dd>0% hingga 12 bulan</dd>
        </dl>
        <p className="demo">Ini demo portofolio. Produk, harga, dan nomor kontak hanyalah data contoh.</p>
      </aside>
      <Chat />
    </main>
  );
}
