"use client";

import { useState, useEffect, useCallback, useRef, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { productsApi, statsApi, getImageUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Product, CATEGORIES, CATEGORY_LABELS } from "@/lib/types";
import { Package, X, MapPin } from "lucide-react";
import { useDebounce } from "@/lib/hooks";
import { TURKEY_CITIES, CITY_DISTRICTS_MAP, DISTRICT_NEIGHBORHOODS } from "@/lib/locations";

// ── Modal ────────────────────────────────────────────────────────────────────

function HowItWorksModal({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="mx-4 w-full max-w-md rounded-[28px] bg-white p-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-6 text-center text-2xl font-bold text-slate-900">Nasıl Çalışır?</h2>
        <div className="space-y-4">
          {[
            { icon: "📦", step: "1", title: "Ürün Ekle", desc: "Takasa sunmak istediğin ürünü fotoğraflarıyla birlikte listele." },
            { icon: "🤝", step: "2", title: "Teklif Ver", desc: "Beğendiğin ürün için elindeki ürünle takas teklifi gönder." },
            { icon: "✅", step: "3", title: "Takas Et", desc: "Karşı taraf kabul ederse komşunla buluşup takası tamamla!" },
          ].map(({ icon, step, title, desc }) => (
            <div key={step} className="flex items-start gap-4 rounded-2xl bg-[#f7faf7] p-4">
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-xl">
                {icon}
              </div>
              <div>
                <div className="font-semibold text-slate-900">{step}. {title}</div>
                <div className="mt-0.5 text-sm text-slate-500">{desc}</div>
              </div>
            </div>
          ))}
        </div>
        <button
          onClick={onClose}
          className="mt-6 w-full rounded-2xl bg-emerald-600 px-4 py-3 font-semibold text-white transition hover:bg-emerald-700"
        >
          Anladım, Başlayalım!
        </button>
      </div>
    </div>
  );
}

// ── Hero decorative card ──────────────────────────────────────────────────────

const CARD_BG = ["bg-[#eef7ee]", "bg-[#fff6e8]", "bg-[#f0f4ff]", "bg-[#fdf2f8]"];
const CARD_PLACEHOLDERS = ["📷", "🪴", "🎧", "📚"];
const CARD_BADGE = [
  "bg-emerald-100 text-emerald-700",
  "bg-amber-100 text-amber-700",
  "bg-blue-100 text-blue-700",
  "bg-purple-100 text-purple-700",
];

function HeroProductCard({ product, index }: { product: Product | null; index: number }) {
  const imageUrl = product ? getImageUrl(product.image_url) : null;
  return (
    <div className="w-full rounded-[28px] bg-white p-4 shadow-xl shadow-emerald-100/60">
      <div className={`relative h-52 w-full overflow-hidden rounded-2xl ${CARD_BG[index]}`}>
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={product!.title}
            fill
            className="object-cover"
            sizes="(max-width: 1024px) 25vw, 20vw"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-4xl">
            {CARD_PLACEHOLDERS[index]}
          </div>
        )}
        {product?.is_swapped && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/30">
            <span className="rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white">
              Takas Edildi
            </span>
          </div>
        )}
      </div>
      <div className="mt-3">
        <p className="line-clamp-1 text-sm font-semibold text-slate-900">
          {product?.title || "—"}
        </p>
        <p className="mt-0.5 text-xs text-slate-500">
          {product ? (CATEGORY_LABELS[product.category] || product.category) : ""}
        </p>
        <span className={`mt-2 inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${CARD_BADGE[index]}`}>
          {product?.is_swapped ? "Takas Edildi" : "Takasa Uygun"}
        </span>
      </div>
    </div>
  );
}

// ── Card background colors ────────────────────────────────────────────────────

const BG_COLORS = [
  "bg-[#f9f3ea]",
  "bg-[#eef7ee]",
  "bg-[#f3f4f6]",
  "bg-[#fdf2f8]",
  "bg-[#f0f4ff]",
  "bg-[#fffbeb]",
];

// ── Category list (subset matching mockup) ────────────────────────────────────

const DISPLAY_CATEGORIES = CATEGORIES.slice(0, 6);

// ── Product card ─────────────────────────────────────────────────────────────

function ProductCard({ product, index }: { product: Product; index: number }) {
  const imageUrl = getImageUrl(product.image_url);
  const bgColor = BG_COLORS[index % BG_COLORS.length];
  const locationBadge = product.location_display || [product.district, product.neighborhood].filter(Boolean).join(" / ") || null;

  return (
    <div className="group overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-[0_20px_45px_rgba(15,23,42,0.08)]">
      <div className={`relative flex h-52 items-center justify-center overflow-hidden ${bgColor}`}>
        {imageUrl ? (
          <Image src={imageUrl} alt={product.title} fill className="object-cover" sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw" />
        ) : (
          <Package className="h-16 w-16 text-slate-300" />
        )}
        {product.is_swapped && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40">
            <span className="rounded-full bg-black/70 px-3 py-1 text-xs font-semibold text-white">Takas Edildi</span>
          </div>
        )}
      </div>
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="line-clamp-1 text-lg font-semibold text-slate-900">{product.title}</h3>
            <p className="mt-1 line-clamp-1 text-sm text-slate-500">{product.description || "Yakın komşudan listelendi"}</p>
          </div>
          <span className={`flex-shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${product.is_swapped ? "bg-slate-100 text-slate-500" : "bg-emerald-100 text-emerald-700"}`}>
            {product.is_swapped ? "Takas Edildi" : "Uygun"}
          </span>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <span className="rounded-full bg-[#f7faf7] px-3 py-1 text-xs text-slate-600">
            {CATEGORY_LABELS[product.category] || product.category}
          </span>
          {locationBadge && (
            <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs text-emerald-700">
              <MapPin className="h-3 w-3" />
              {locationBadge}
            </span>
          )}
        </div>
        <Link href={`/urun/${product.id}`} className="mt-5 block w-full rounded-2xl bg-slate-900 px-4 py-3 text-center font-medium text-white transition group-hover:bg-emerald-700">
          Detayları Gör
        </Link>
      </div>
    </div>
  );
}

// ── Page content ──────────────────────────────────────────────────────────────

function HomePageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const productsRef = useRef<HTMLElement>(null);
  const { user } = useAuth();

  const [exactMatches, setExactMatches] = useState<Product[]>([]);
  const [nearbyMatches, setNearbyMatches] = useState<Product[]>([]);
  const [searchLevel, setSearchLevel] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total_users: 0, total_products: 0, completed_swaps: 0 });
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState(searchParams.get("q") || "");
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get("category") || "");

  // Pending selections (UI state before clicking "Ara")
  const [pendingCity, setPendingCity] = useState("");
  const [pendingDistrict, setPendingDistrict] = useState("");
  const [pendingNeighborhood, setPendingNeighborhood] = useState("");

  // Applied filters (what's actually fetched)
  const [appliedCity, setAppliedCity] = useState("");
  const [appliedDistrict, setAppliedDistrict] = useState("");
  const [appliedNeighborhood, setAppliedNeighborhood] = useState("");

  const availableDistricts = pendingCity ? (CITY_DISTRICTS_MAP[pendingCity] || []) : [];
  const availableNeighborhoods = pendingDistrict ? (DISTRICT_NEIGHBORHOODS[pendingDistrict] || []) : [];

  const handleCityChange = (val: string) => { setPendingCity(val); setPendingDistrict(""); setPendingNeighborhood(""); };
  const handleDistrictChange = (val: string) => { setPendingDistrict(val); setPendingNeighborhood(""); };

  // Auto-fill pending selects from user profile on login
  useEffect(() => {
    if (user?.city && !pendingCity) {
      setPendingCity(user.city);
      if (user.district) setPendingDistrict(user.district);
      if (user.neighborhood) setPendingNeighborhood(user.neighborhood);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const debouncedSearch = useDebounce(search, 400);

  const updateUrl = useCallback(
    (params: Record<string, string>) => {
      const p = new URLSearchParams();
      if (params.q) p.set("q", params.q);
      if (params.category) p.set("category", params.category);
      const qs = p.toString();
      router.push(qs ? `/?${qs}` : "/", { scroll: false });
    },
    [router]
  );

  useEffect(() => {
    updateUrl({ q: debouncedSearch, category: selectedCategory });
  }, [debouncedSearch, selectedCategory, updateUrl]);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const result = await productsApi.nearby({
        city: appliedCity || undefined,
        district: appliedDistrict || undefined,
        neighborhood: appliedNeighborhood || undefined,
        q: debouncedSearch || undefined,
        category: selectedCategory || undefined,
      });
      setExactMatches(result.exact_matches);
      setNearbyMatches(result.nearby_matches);
      setSearchLevel(result.search_level);
    } catch {
      setExactMatches([]);
      setNearbyMatches([]);
    } finally {
      setLoading(false);
    }
  }, [appliedCity, appliedDistrict, appliedNeighborhood, selectedCategory, debouncedSearch]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    statsApi.public().then(setStats).catch(() => {});
  }, []);

  const handleSearch = () => {
    setAppliedCity(pendingCity);
    setAppliedDistrict(pendingDistrict);
    setAppliedNeighborhood(pendingNeighborhood);
    productsRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const clearAll = () => {
    setSearch("");
    setSelectedCategory("");
    setPendingCity("");
    setPendingDistrict("");
    setPendingNeighborhood("");
    setAppliedCity("");
    setAppliedDistrict("");
    setAppliedNeighborhood("");
  };

  const scrollToProducts = () => productsRef.current?.scrollIntoView({ behavior: "smooth" });

  const hasAppliedFilters = !!debouncedSearch || !!selectedCategory || !!appliedCity;

  const appliedLocationLabel = appliedNeighborhood
    ? `${appliedDistrict} / ${appliedNeighborhood}`
    : appliedDistrict
    ? `${appliedCity} / ${appliedDistrict}`
    : appliedCity || null;

  return (
    <div className="min-h-screen bg-[#f7faf7] text-slate-800">
      <main className="px-4 py-8">

        {/* ── Hero ─────────────────────────────────────────────────────────── */}
        <section
          className="relative overflow-hidden rounded-[32px] border border-emerald-100 px-8 py-10 shadow-[0_20px_60px_rgba(34,94,59,0.08)]"
          style={{
            backgroundImage: "url('/hero.png')",
            backgroundSize: "cover",
            backgroundPosition: "center 60%",
            backgroundRepeat: "no-repeat",
          }}
        >
          <div className="absolute inset-0 z-0 rounded-[32px] bg-white/30 pointer-events-none" />

          <div className="relative z-10 flex flex-col items-center text-center px-4 py-6">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/70 px-4 py-2 text-sm text-emerald-800 backdrop-blur-sm">
              🌱 Sürdürülebilir komşuluk deneyimi
            </div>
            <h1 className="text-4xl font-bold leading-tight text-slate-900 md:text-5xl">Komşularınla Takas Et</h1>
            <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-600">
              Aynı mahalledeki insanlarla güvenli ve pratik şekilde eşya paylaş, yeni ürünler keşfet, israfı azalt.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button onClick={scrollToProducts} className="rounded-2xl bg-emerald-600 px-6 py-3 font-semibold text-white shadow-lg shadow-emerald-200 transition hover:bg-emerald-700">
                Hemen Keşfet
              </button>
              <button onClick={() => setShowModal(true)} className="rounded-2xl border border-white/60 bg-white/75 px-6 py-3 font-medium text-slate-700 shadow-sm backdrop-blur-sm transition hover:bg-white">
                Nasıl Çalışır?
              </button>
            </div>
            <div className="mt-8 w-full max-w-xl">
              <div className="flex items-center gap-3 rounded-2xl border border-white/60 bg-white/80 px-4 py-3 shadow-sm backdrop-blur-sm">
                <span className="text-lg">🔍</span>
                <input
                  className="w-full bg-transparent text-slate-800 outline-none placeholder:text-slate-500"
                  placeholder="Mahallende ürün ara..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                {search && (
                  <button onClick={() => setSearch("")} className="rounded-xl bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-500 transition hover:bg-slate-200">
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button onClick={() => setSelectedCategory("")} className={`rounded-full px-4 py-2 text-sm font-medium transition ${selectedCategory === "" ? "bg-emerald-600 text-white shadow-md shadow-emerald-100" : "border border-white/60 bg-white/70 text-slate-700 hover:bg-white backdrop-blur-sm"}`}>Tümü</button>
              {DISPLAY_CATEGORIES.map((cat) => (
                <button key={cat} onClick={() => setSelectedCategory(selectedCategory === cat ? "" : cat)} className={`rounded-full px-4 py-2 text-sm font-medium transition ${selectedCategory === cat ? "bg-emerald-600 text-white shadow-md shadow-emerald-100" : "border border-white/60 bg-white/70 text-slate-700 hover:bg-white backdrop-blur-sm"}`}>
                  {CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>
            <div className="mt-8 flex items-center gap-3 rounded-2xl border border-white/60 bg-white/70 px-6 py-3 text-sm font-medium text-slate-700 backdrop-blur-sm shadow-sm">
              <span>👥 {stats.total_users > 0 ? stats.total_users : "---"} komşu</span>
              <span className="text-slate-300">|</span>
              <span>📦 {stats.total_products > 0 ? stats.total_products : "---"} ürün</span>
              <span className="text-slate-300">|</span>
              <span>🔄 {stats.completed_swaps > 0 ? stats.completed_swaps : "---"} başarılı takas</span>
            </div>
          </div>
        </section>

        {/* ── Location Filter Bar ───────────────────────────────────────────── */}
        <section className="mt-6" ref={productsRef}>
          <div className={`flex flex-wrap items-end gap-3 rounded-2xl border p-4 shadow-sm transition-colors ${hasAppliedFilters ? "border-emerald-200 bg-emerald-50/60" : "border-slate-200 bg-white"}`}>
            <div className="flex flex-wrap items-end gap-3 flex-1">
              <div className="flex flex-col gap-1">
                <span className="text-xs font-medium text-slate-500">Şehir</span>
                <select
                  className="rounded-xl border border-slate-200 bg-[#f7faf7] px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-emerald-400"
                  value={pendingCity}
                  onChange={(e) => handleCityChange(e.target.value)}
                >
                  <option value="">Tüm Şehirler</option>
                  {TURKEY_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-xs font-medium text-slate-500">İlçe</span>
                <select
                  className="rounded-xl border border-slate-200 bg-[#f7faf7] px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-emerald-400 disabled:opacity-40"
                  value={pendingDistrict}
                  onChange={(e) => handleDistrictChange(e.target.value)}
                  disabled={!pendingCity || availableDistricts.length === 0}
                >
                  <option value="">Tüm İlçeler</option>
                  {availableDistricts.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-xs font-medium text-slate-500">Mahalle</span>
                <select
                  className="rounded-xl border border-slate-200 bg-[#f7faf7] px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-emerald-400 disabled:opacity-40"
                  value={pendingNeighborhood}
                  onChange={(e) => setPendingNeighborhood(e.target.value)}
                  disabled={!pendingDistrict || availableNeighborhoods.length === 0}
                >
                  <option value="">Tüm Mahalleler</option>
                  {availableNeighborhoods.map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleSearch}
                className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
              >
                Ara
              </button>
              {hasAppliedFilters && (
                <button
                  onClick={clearAll}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
                >
                  Tümünü Göster
                </button>
              )}
            </div>
          </div>
        </section>

        {/* ── Products ──────────────────────────────────────────────────────── */}
        <section className="mt-6">
          {loading ? (
            <>
              <div className="mb-4 h-8 w-48 animate-pulse rounded-xl bg-slate-200" />
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-80 animate-pulse rounded-[24px] border border-slate-200 bg-white" />
                ))}
              </div>
            </>
          ) : (
            <>
              {/* Result header */}
              <div className="mb-5 flex items-center justify-between">
                <div>
                  {appliedLocationLabel && exactMatches.length === 0 && nearbyMatches.length > 0 ? (
                    <h2 className="text-xl font-bold text-slate-700">
                      😔 <span className="text-slate-500">{appliedNeighborhood || appliedDistrict || appliedCity}</span>'de ürün bulunamadı
                    </h2>
                  ) : appliedLocationLabel && exactMatches.length > 0 ? (
                    <h2 className="text-2xl font-bold text-slate-900">
                      📍 {appliedLocationLabel}'de <span className="text-emerald-600">{exactMatches.length} ürün</span> bulundu
                    </h2>
                  ) : (
                    <h2 className="text-2xl font-bold text-slate-900">
                      Mahallendeki Ürünler <span className="text-emerald-600 text-xl">({exactMatches.length})</span>
                    </h2>
                  )}
                </div>
                {hasAppliedFilters && (
                  <button onClick={clearAll} className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50">
                    Tümünü Göster
                  </button>
                )}
              </div>

              {/* Exact match results */}
              {exactMatches.length > 0 && (
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {exactMatches.map((product, i) => <ProductCard key={product.id} product={product} index={i} />)}
                </div>
              )}

              {/* Nearby fallback */}
              {exactMatches.length === 0 && nearbyMatches.length > 0 && (
                <>
                  <div className="mb-5 rounded-2xl border border-amber-100 bg-amber-50 px-5 py-3">
                    <p className="text-sm font-semibold text-amber-800">
                      Ama {searchLevel === "district" ? `${appliedDistrict}'de` : `${appliedCity}'de`} bunlar var 👇
                    </p>
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {nearbyMatches.map((product, i) => <ProductCard key={product.id} product={product} index={i} />)}
                  </div>
                </>
              )}

              {/* No results at all */}
              {exactMatches.length === 0 && nearbyMatches.length === 0 && (
                <div className="rounded-[24px] border border-slate-200 bg-white py-16 text-center">
                  <span className="text-5xl">😔</span>
                  <p className="mt-4 text-lg font-semibold text-slate-700">
                    {appliedLocationLabel ? `${appliedLocationLabel}'de henüz ürün yok` : "Ürün bulunamadı"}
                  </p>
                  {appliedLocationLabel ? (
                    <Link href="/urun-ekle" className="mt-4 inline-block rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700">
                      İlk ürünü sen ekle!
                    </Link>
                  ) : (
                    <p className="mt-1 text-slate-500">Farklı bir arama deneyin veya filtreleri temizleyin.</p>
                  )}
                  {hasAppliedFilters && (
                    <button onClick={clearAll} className="mt-3 block mx-auto rounded-2xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
                      Tümünü Göster
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </section>
      </main>

      {showModal && <HowItWorksModal onClose={() => setShowModal(false)} />}
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f7faf7]">
          <div className="mx-auto max-w-7xl px-6 py-8">
            <div className="h-96 animate-pulse rounded-[32px] bg-emerald-50" />
          </div>
        </div>
      }
    >
      <HomePageContent />
    </Suspense>
  );
}
