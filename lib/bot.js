import { products } from "./products";
import { rupiah } from "./format";

const NEEDS = {
  gaming: ["gaming", "game", "main game"],
  kuliah: ["kuliah", "kampus", "mahasiswa", "tugas", "sekolah"],
  kantor: ["kantor", "office", "kerja", "admin"],
  desain: ["desain", "design", "editing", "video", "render", "photoshop"],
};

const TICKETS = {
  "SV-1024": "Sedang diperiksa teknisi. Estimasi hasil diagnosa besok sore.",
  "SV-1025": "Servis selesai dan unit siap diambil di toko.",
};

const QUICK_MAIN = [
  "Rekomendasi laptop kuliah",
  "Laptop gaming budget 13 juta",
  "Cek status servis SV-1024",
  "Garansi dan cicilan",
];

const has = (t, words) => words.some((w) => new RegExp(`\\b${w}(nya|ku|mu)?\\b`, "i").test(t));

function parseBudget(t) {
  const m = t.match(/(\d+(?:[.,]\d+)?)\s*(juta|jt)/i);
  if (m) return Math.round(parseFloat(m[1].replace(",", ".")) * 1_000_000);
  const r = t.replace(/\./g, "").match(/rp\s*(\d{6,9})/i);
  return r ? parseInt(r[1], 10) : null;
}

function findProduct(t) {
  const tokens = new Set(t.split(/\W+/));
  let best = null;
  let bestScore = 0;
  for (const p of products) {
    const words = p.name.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
    const score = words.filter((w) => tokens.has(w)).length;
    const enough = score >= 2 || (score === 1 && words.length === 1);
    if (enough && score > bestScore) { best = p; bestScore = score; }
  }
  return best;
}

const stockText = (p) =>
  p.stock === 0 ? "Stok sedang habis." : p.stock <= 3 ? `Stok tersisa ${p.stock} unit.` : `Stok tersedia (${p.stock} unit).`;

function recommend(t) {
  const budget = parseBudget(t);
  const need = Object.keys(NEEDS).find((k) => has(t, NEEDS[k]));
  const type = has(t, ["pc", "komputer", "desktop", "rakitan"])
    ? "pc"
    : has(t, ["monitor", "mouse", "aksesori", "keyboard"])
    ? "aksesori"
    : "laptop";

  if (!budget && !need && type === "laptop") {
    return {
      text: "Siap. Laptop ini mau dipakai untuk apa, dan berapa kira-kira budget Anda?",
      quick: ["Kuliah, budget 7 juta", "Gaming, budget 13 juta", "Desain, budget 15 juta", "Kantor, budget 6 juta"],
    };
  }

  let pool = products.filter((p) => p.type === type && p.stock > 0);
  if (budget) pool = pool.filter((p) => p.price <= budget);
  const byNeed = need ? pool.filter((p) => p.tags.includes(need)) : pool;
  const list = (byNeed.length ? byNeed : pool).sort((a, b) => (budget ? b.price - a.price : a.price - b.price)).slice(0, 3);

  if (!list.length) {
    const cheapest = products.filter((p) => p.type === type && p.stock > 0).sort((a, b) => a.price - b.price).slice(0, 1);
    return {
      text: `Untuk budget ${rupiah(budget)} belum ada unit yang cocok. Pilihan termurah kami saat ini:`,
      products: cheapest,
      quick: ["Ada cicilan?", "Bicara dengan admin"],
    };
  }
  const label = need ? ` untuk ${need}` : "";
  const cap = budget ? ` dengan budget sampai ${rupiah(budget)}` : "";
  const note = need && !byNeed.length ? " Belum ada yang khusus untuk kebutuhan itu, ini yang paling mendekati." : "";
  return {
    text: `Ini pilihan ${type}${label}${cap} yang stoknya ready.${note}`,
    products: list,
    quick: ["Ada cicilan?", "Bagaimana garansinya?", "Bicara dengan admin"],
  };
}

export function reply(input) {
  const t = input.toLowerCase().trim();

  const ticket = t.match(/sv-\d{3,5}/i);
  if (ticket) {
    const id = ticket[0].toUpperCase();
    return { text: TICKETS[id] ? `Tiket ${id}: ${TICKETS[id]}` : `Tiket ${id} tidak ditemukan. Periksa lagi nomornya di struk servis.`, quick: QUICK_MAIN };
  }
  if (has(t, ["admin", "manusia", "teknisi", "cs", "operator"]))
    return { text: "Baik, saya teruskan ke tim kami. Admin membalas pada jam kerja lewat WhatsApp 0812-0000-0000 (nomor contoh).", quick: QUICK_MAIN };
  if (has(t, ["jam buka", "jam operasional", "alamat", "lokasi", "tutup jam"]))
    return { text: "Kami buka Senin sampai Sabtu pukul 09.00 sampai 20.00, dan Minggu pukul 10.00 sampai 17.00. Alamat toko: Jl. Contoh No. 12 (alamat contoh).", quick: QUICK_MAIN };
  if (has(t, ["garansi"]))
    return { text: "Laptop dan PC bergaransi resmi 1 tahun, baterai 6 bulan, aksesori 1 tahun. Garansi tidak mencakup kerusakan akibat cairan atau benturan.", quick: ["Ada cicilan?", "Cara klaim garansi"] };
  if (has(t, ["cicil", "cicilan", "kredit", "paylater"])) {
    const p = findProduct(t);
    const sim = p ? ` Simulasi ${p.name}: sekitar ${rupiah(Math.round(p.price / 12 / 1000) * 1000)} per bulan selama 12 bulan, tanpa bunga.` : "";
    return { text: `Tersedia cicilan kartu kredit 0% tenor 3 sampai 12 bulan dan paylater, minimal pembelian ${rupiah(3000000)}.${sim}`, products: p ? [p] : undefined, quick: QUICK_MAIN };
  }
  if (has(t, ["servis", "service", "rusak", "mati total", "lambat", "blue screen"]))
    return { text: "Silakan bawa unit ke toko atau kirim lewat kurir. Diagnosa memakan 1 sampai 2 hari kerja dan gratis jika Anda tidak jadi memperbaikinya. Punya nomor tiket? Ketik misalnya SV-1024 untuk cek status.", quick: ["Cek status servis SV-1024", "Bicara dengan admin"] };

  if (has(t, ["nego", "tawar", "kurang", "diskon", "promo", "potongan", "harga pas"])) {
    const q = findProduct(t);
    return {
      text: "Harga di toko kami sudah harga pas, tetapi ada beberapa cara menghemat: promo cicilan 0%, bonus tas dan mouse untuk pembelian laptop, serta potongan untuk pembelian lebih dari satu unit. Untuk penawaran khusus, admin kami bisa membantu.",
      products: q ? [q] : undefined,
      quick: ["Ada cicilan?", "Bicara dengan admin"],
    };
  }

  const p = findProduct(t);
  if (p) {
    return { text: `${p.name} harganya ${rupiah(p.price)}. ${stockText(p)} Spesifikasi: ${p.specs}.`, products: [p], quick: ["Ada cicilan?", "Bagaimana garansinya?"] };
  }
  if (parseBudget(t) || has(t, ["laptop", "pc", "komputer", "rekomendasi", "monitor", "mouse", ...Object.values(NEEDS).flat()]))
    return recommend(t);
  if (has(t, ["halo", "hai", "hi", "selamat pagi", "selamat siang", "selamat sore", "selamat malam", "assalamualaikum"]))
    return { text: "Halo. Ada yang bisa saya bantu? Pilih salah satu topik di bawah atau tulis langsung pertanyaan Anda.", quick: QUICK_MAIN };

  return { text: "Maaf, saya belum paham maksudnya. Saya bisa membantu memilih laptop atau PC, cek stok dan harga, garansi, cicilan, dan status servis.", quick: QUICK_MAIN };
}

export const STARTER_QUICK = QUICK_MAIN;
