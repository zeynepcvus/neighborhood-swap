"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { productsApi, offersApi, getImageUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Product, SwapOffer, CATEGORY_LABELS } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageLoader, LoadingSpinner } from "@/components/loading-spinner";
import { EmptyState } from "@/components/empty-state";
import { Package, ArrowLeftRight, Plus, Check, X, XCircle, Loader2, Calendar, MessageSquare, MapPin } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import Image from "next/image";
import { TURKEY_CITIES, CITY_DISTRICTS_MAP, DISTRICT_NEIGHBORHOODS } from "@/lib/locations";

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  pending: { label: "Bekliyor", color: "bg-yellow-100 text-yellow-700" },
  accepted: { label: "Kabul Edildi", color: "bg-emerald-100 text-emerald-700" },
  rejected: { label: "Reddedildi", color: "bg-red-100 text-red-700" },
};

const PRODUCT_STATUS_LABELS: Record<string, string> = {
  available: "Takasa Uygun",
  swapped: "Takas Edildi",
};

type TabKey = "products" | "incoming" | "outgoing" | "messages";

const TABS: { key: TabKey; label: string }[] = [
  { key: "products", label: "Ürünlerim" },
  { key: "incoming", label: "Gelen Teklifler" },
  { key: "outgoing", label: "Gönderilen Teklifler" },
  { key: "messages", label: "Mesajlarım" },
];

function ProductMiniCard({ productId }: { productId: number }) {
  const [product, setProduct] = useState<Product | null>(null);

  useEffect(() => {
    productsApi.get(productId).then(setProduct).catch(() => {});
  }, [productId]);

  if (!product) {
    return (
      <Link href={`/urun/${productId}`} className="hover:underline font-medium text-primary text-sm">
        #{productId} numaralı ürün
      </Link>
    );
  }

  const imgUrl = getImageUrl(product.image_url);
  return (
    <Link href={`/urun/${productId}`} className="flex items-center gap-2 hover:bg-slate-50 rounded-md p-1 transition-colors group">
      <div className="w-10 h-10 rounded-md overflow-hidden bg-slate-100 flex-shrink-0 relative">
        {imgUrl ? (
          <Image src={imgUrl} alt={product.title} fill className="object-cover" sizes="40px" />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <Package className="h-4 w-4 text-slate-400" />
          </div>
        )}
      </div>
      <div className="min-w-0">
        <p className="text-sm font-medium line-clamp-1 group-hover:underline">{product.title}</p>
        <p className="text-xs text-slate-500">{CATEGORY_LABELS[product.category] || product.category}</p>
      </div>
    </Link>
  );
}

function OfferCard({
  offer,
  type,
  onAction,
}: {
  offer: SwapOffer;
  type: "incoming" | "outgoing";
  onAction: () => void;
}) {
  const { toast } = useToast();
  const [loading, setLoading] = useState<string | null>(null);
  const status = STATUS_LABELS[offer.status] || { label: offer.status, color: "bg-slate-100 text-slate-700" };

  const handleAccept = async () => {
    setLoading("accept");
    try {
      await offersApi.updateStatus(offer.id, "accepted");
      toast({ title: "Teklif kabul edildi!" });
      onAction();
    } catch (err: any) {
      toast({ title: "Hata", description: err.message, variant: "destructive" });
    } finally {
      setLoading(null);
    }
  };

  const handleReject = async () => {
    setLoading("reject");
    try {
      await offersApi.updateStatus(offer.id, "rejected");
      toast({ title: "Teklif reddedildi." });
      onAction();
    } catch (err: any) {
      toast({ title: "Hata", description: err.message, variant: "destructive" });
    } finally {
      setLoading(null);
    }
  };

  const handleCancel = async () => {
    setLoading("cancel");
    try {
      await offersApi.cancel(offer.id);
      toast({ title: "Teklif iptal edildi." });
      onAction();
    } catch (err: any) {
      toast({ title: "Hata", description: err.message, variant: "destructive" });
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Calendar className="h-3.5 w-3.5" />
          {new Date(offer.created_at).toLocaleDateString("tr-TR")}
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${status.color}`}>
          {status.label}
        </span>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-xs text-slate-500 mb-1">Teklif Edilen</p>
          <ProductMiniCard productId={offer.offered_product_id} />
        </div>
        <ArrowLeftRight className="h-4 w-4 text-slate-400 flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-xs text-slate-500 mb-1">İstenen</p>
          <ProductMiniCard productId={offer.requested_product_id} />
        </div>
      </div>
      {offer.status === "pending" && (
        <div className="flex gap-2 mt-3">
          {type === "incoming" ? (
            <>
              <button
                onClick={handleAccept}
                disabled={!!loading}
                className="flex-1 flex items-center justify-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
              >
                {loading === "accept" ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
                Kabul Et
              </button>
              <button
                onClick={handleReject}
                disabled={!!loading}
                className="flex-1 flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                {loading === "reject" ? <Loader2 className="h-3 w-3 animate-spin" /> : <X className="h-3 w-3" />}
                Reddet
              </button>
            </>
          ) : (
            <button
              onClick={handleCancel}
              disabled={!!loading}
              className="flex-1 flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              {loading === "cancel" ? <Loader2 className="h-3 w-3 animate-spin" /> : <XCircle className="h-3 w-3" />}
              İptal Et
            </button>
          )}
        </div>
      )}
      {offer.status === "accepted" && (
        <div className="mt-3">
          <Link
            href={`/mesajlar?offer=${offer.id}`}
            className="flex w-full items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <MessageSquare className="h-3 w-3" />
            Mesajlaş
          </Link>
        </div>
      )}
    </div>
  );
}

function EditProfileModal({ onClose }: { onClose: () => void }) {
  const { user, updateUser } = useAuth();
  const { toast } = useToast();
  const [firstName, setFirstName] = useState(user?.first_name || "");
  const [lastName, setLastName] = useState(user?.last_name || "");
  const [city, setCity] = useState(user?.city || "");
  const [district, setDistrict] = useState(user?.district || "");
  const [neighborhood, setNeighborhood] = useState(user?.neighborhood || "");
  const [saving, setSaving] = useState(false);

  const availableDistricts = city ? (CITY_DISTRICTS_MAP[city] || []) : [];
  const availableNeighborhoods = district ? (DISTRICT_NEIGHBORHOODS[district] || []) : [];

  const handleCityChange = (val: string) => { setCity(val); setDistrict(""); setNeighborhood(""); };
  const handleDistrictChange = (val: string) => { setDistrict(val); setNeighborhood(""); };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateUser({
        first_name: firstName || undefined,
        last_name: lastName || undefined,
        city: city || undefined,
        district: district || undefined,
        neighborhood: neighborhood || undefined,
      });
      toast({ title: "Profil güncellendi!" });
      onClose();
    } catch (err: any) {
      toast({ title: "Hata", description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const selectClass = "w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:opacity-50";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-lg font-bold text-slate-900">Profili Düzenle</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700">Ad</label>
              <input
                type="text"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder="Ahmet"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700">Soyad</label>
              <input
                type="text"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder="Yılmaz"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm font-medium text-slate-700">📍 Konum</p>
            <div className="space-y-1.5">
              <label className="text-sm text-slate-600">Şehir</label>
              <select className={selectClass} value={city} onChange={(e) => handleCityChange(e.target.value)}>
                <option value="">Şehir seçin</option>
                {TURKEY_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm text-slate-600">İlçe</label>
              <select className={selectClass} value={district} onChange={(e) => handleDistrictChange(e.target.value)} disabled={!city || availableDistricts.length === 0}>
                <option value="">İlçe seçin</option>
                {availableDistricts.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm text-slate-600">Mahalle</label>
              <select className={selectClass} value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} disabled={!district || availableNeighborhoods.length === 0}>
                <option value="">Mahalle seçin</option>
                {availableNeighborhoods.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
          </div>
        </div>
        <div className="flex gap-3 border-t border-slate-100 px-6 py-4">
          <button onClick={onClose} className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition">
            İptal
          </button>
          <button onClick={handleSave} disabled={saving} className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 transition">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Kaydet
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [myProducts, setMyProducts] = useState<Product[]>([]);
  const [incoming, setIncoming] = useState<SwapOffer[]>([]);
  const [outgoing, setOutgoing] = useState<SwapOffer[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>("products");
  const [editModalOpen, setEditModalOpen] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/giris");
    }
  }, [user, authLoading, router]);

  const loadData = () => {
    if (!user) return;
    setDataLoading(true);
    Promise.all([
      productsApi.myProducts(),
      offersApi.incoming(),
      offersApi.outgoing(),
    ])
      .then(([products, inc, out]) => {
        setMyProducts(products);
        setIncoming(inc);
        setOutgoing(out);
      })
      .catch(() => toast({ title: "Veriler yüklenemedi", variant: "destructive" }))
      .finally(() => setDataLoading(false));
  };

  useEffect(() => {
    if (user) loadData();
  }, [user]);

  if (authLoading || !user) return <PageLoader />;

  const displayName = [user.first_name, user.last_name].filter(Boolean).join(" ") || user.email;
  const avatarInitial = (user.first_name?.[0] || user.email[0]).toUpperCase();
  const locationLine = [user.district, user.city].filter(Boolean).join(", ") || null;

  const pendingIncoming = incoming.filter((o) => o.status === "pending").length;
  const activeSwaps = [...incoming, ...outgoing].filter((o) => o.status === "accepted").length;
  const successfulSwaps = myProducts.filter((p) => p.is_swapped).length;

  const stats = [
    { label: "Listelenen Ürün", value: myProducts.length, icon: "📦" },
    { label: "Aktif Takas", value: activeSwaps, icon: "🔄" },
    { label: "Başarılı Takas", value: successfulSwaps, icon: "🤝" },
    { label: "Kullanıcı Puanı", value: "4.8 ⭐", icon: "⭐" },
  ];

  const renderContent = () => {
    if (dataLoading) {
      return (
        <div className="flex justify-center py-12">
          <LoadingSpinner className="h-8 w-8" />
        </div>
      );
    }

    switch (activeTab) {
      case "products":
        return myProducts.length === 0 ? (
          <EmptyState
            icon={Package}
            title="Henüz ürün eklemediniz"
            description="İlk ürününüzü ekleyerek takasa başlayın."
            action={<Button asChild><Link href="/urun-ekle">Ürün Ekle</Link></Button>}
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {myProducts.map((product) => {
              const imgUrl = getImageUrl(product.image_url);
              const statusLabel = product.is_swapped ? "Takas Edildi" : "Takasa Uygun";
              const statusColor = product.is_swapped
                ? "bg-slate-100 text-slate-600"
                : "bg-emerald-100 text-emerald-700";
              return (
                <Link key={product.id} href={`/urun/${product.id}`}>
                  <div className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm hover:shadow-md transition-shadow">
                    <div className="relative h-40 bg-[#f4f7f4]">
                      {imgUrl ? (
                        <Image src={imgUrl} alt={product.title} fill className="object-cover" sizes="(max-width: 640px) 100vw, 33vw" />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center text-5xl">
                          📦
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-slate-800 line-clamp-1">{product.title}</p>
                        <span className={`flex-shrink-0 rounded-full px-2 py-1 text-xs font-semibold ${statusColor}`}>
                          {statusLabel}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-500">
                        {CATEGORY_LABELS[product.category] || product.category}
                      </p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        );

      case "incoming":
        return (
          <div className="space-y-3">
            {incoming.length === 0 ? (
              <EmptyState
                icon={ArrowLeftRight}
                title="Gelen teklif yok"
                description="Ürünlerinize henüz teklif gelmedi."
              />
            ) : (
              incoming.map((offer) => (
                <OfferCard key={offer.id} offer={offer} type="incoming" onAction={loadData} />
              ))
            )}
          </div>
        );

      case "outgoing":
        return (
          <div className="space-y-3">
            {outgoing.length === 0 ? (
              <EmptyState
                icon={ArrowLeftRight}
                title="Giden teklif yok"
                description="Henüz bir takas teklifi göndermediniz."
              />
            ) : (
              outgoing.map((offer) => (
                <OfferCard key={offer.id} offer={offer} type="outgoing" onAction={loadData} />
              ))
            )}
          </div>
        );

      case "messages":
        return (
          <div className="text-center py-12">
            <MessageSquare className="h-14 w-14 text-emerald-300 mx-auto mb-4" />
            <p className="text-lg font-semibold text-slate-800 mb-2">Mesajlarım</p>
            <p className="text-sm text-slate-500 mb-5">
              Kabul edilen takas tekliflerindeki konuşmalarınız burada görünür.
            </p>
            <Link
              href="/mesajlar"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
            >
              <MessageSquare className="h-4 w-4" />
              Mesajlara Git
            </Link>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] bg-[#f7faf7]">
      {editModalOpen && <EditProfileModal onClose={() => setEditModalOpen(false)} />}
      <main className="mx-auto max-w-5xl px-4 py-8">

        {/* ── Profile Card ─────────────────────────────────────────────────── */}
        <section className="mb-6 rounded-[28px] border border-emerald-100 bg-gradient-to-r from-[#edf9ef] to-[#dff3e4] p-6 shadow-sm">
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-5">
              <div className="flex h-20 w-20 flex-shrink-0 items-center justify-center rounded-full bg-emerald-600 text-2xl font-bold text-white">
                {avatarInitial}
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900">{displayName}</div>
                {displayName !== user.email && (
                  <div className="mt-0.5 text-sm text-slate-400">{user.email}</div>
                )}
                {locationLine ? (
                  <div className="mt-1 flex items-center gap-1 text-sm text-slate-500">
                    <MapPin className="h-3.5 w-3.5" />
                    {locationLine}
                  </div>
                ) : (
                  <div className="mt-1 text-sm text-slate-500">Mahalle üyesi</div>
                )}
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setEditModalOpen(true)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 transition hover:bg-slate-50"
              >
                Profili Düzenle
              </button>
              <Link
                href="/urun-ekle"
                className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
              >
                <Plus className="h-4 w-4" />
                Yeni Ürün Ekle
              </Link>
            </div>
          </div>
        </section>

        {/* ── Stats ────────────────────────────────────────────────────────── */}
        <section className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((item) => (
            <div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="text-2xl">{item.icon}</div>
                <div className="text-xl font-bold text-emerald-700">{item.value}</div>
              </div>
              <div className="mt-2 text-sm text-slate-500">{item.label}</div>
            </div>
          ))}
        </section>

        {/* ── Tab Bar ──────────────────────────────────────────────────────── */}
        <div className="mb-5 flex gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
          {TABS.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`relative flex-shrink-0 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
                activeTab === key
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              {label}
              {key === "incoming" && pendingIncoming > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                  {pendingIncoming}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ── Tab Content ──────────────────────────────────────────────────── */}
        {renderContent()}

      </main>
    </div>
  );
}
