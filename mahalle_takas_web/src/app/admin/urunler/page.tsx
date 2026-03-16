"use client";

import { useState, useEffect, useCallback } from "react";
import { adminApi, getImageUrl } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { PageLoader } from "@/components/loading-spinner";
import { Loader2, Trash2, Search, Package, Pencil, X, Check } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

const CATEGORIES = [
  "Tümü", "Elektronik", "Giyim", "Ev & Yaşam", "Kitap & Hobi",
  "Spor", "Oyuncak", "Araç & Gereç", "Diğer",
];

export default function AdminUrunlerPage() {
  const { toast } = useToast();
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("Tümü");
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<any>(null);
  const [editId, setEditId] = useState<number | null>(null);
  const [editData, setEditData] = useState({ title: "", description: "", category: "" });
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    adminApi
      .products()
      .then(setProducts)
      .catch((err: any) =>
        toast({ title: "Hata", description: err.message, variant: "destructive" })
      )
      .finally(() => setLoading(false));
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const startEdit = (p: any) => {
    setEditId(p.id);
    setEditData({ title: p.title, description: p.description ?? "", category: p.category });
  };

  const handleSave = async () => {
    if (!editId) return;
    setSaving(true);
    try {
      await adminApi.updateProduct(editId, editData);
      setProducts((prev) =>
        prev.map((p) => (p.id === editId ? { ...p, ...editData } : p))
      );
      toast({ title: "Ürün güncellendi" });
      setEditId(null);
    } catch (err: any) {
      toast({ title: "Hata", description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setDeletingId(confirmDelete.id);
    try {
      await adminApi.deleteProduct(confirmDelete.id);
      setProducts((prev) => prev.filter((p) => p.id !== confirmDelete.id));
      toast({ title: "Ürün silindi" });
      setConfirmDelete(null);
    } catch (err: any) {
      toast({ title: "Hata", description: err.message, variant: "destructive" });
    } finally {
      setDeletingId(null);
    }
  };

  const filtered = products.filter((p) => {
    const matchSearch =
      !search ||
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      (p.owner_email ?? "").toLowerCase().includes(search.toLowerCase());
    const matchCat = catFilter === "Tümü" || p.category === catFilter;
    return matchSearch && matchCat;
  });

  if (loading) return <PageLoader />;

  return (
    <div className="max-w-5xl space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h1 className="text-xl font-bold">Ürünler ({products.length})</h1>
        <div className="relative w-56">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Ara..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8"
          />
        </div>
      </div>

      {/* Category filter */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setCatFilter(cat)}
            className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
              catFilter === cat
                ? "bg-emerald-600 text-white border-emerald-600"
                : "border-slate-200 text-muted-foreground hover:border-emerald-300"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="divide-y">
            {filtered.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">Ürün bulunamadı</p>
            ) : (
              filtered.map((p) => (
                <div key={p.id} className="flex items-start gap-3 px-4 py-3">
                  {/* Image */}
                  <div className="h-12 w-12 shrink-0 rounded-md bg-muted overflow-hidden">
                    {p.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={getImageUrl(p.image_url) || ""}
                        alt={p.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center">
                        <Package className="h-5 w-5 text-muted-foreground" />
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    {editId === p.id ? (
                      <div className="space-y-2">
                        <Input
                          value={editData.title}
                          onChange={(e) => setEditData((d) => ({ ...d, title: e.target.value }))}
                          placeholder="Başlık"
                          className="h-7 text-sm"
                        />
                        <Input
                          value={editData.description}
                          onChange={(e) => setEditData((d) => ({ ...d, description: e.target.value }))}
                          placeholder="Açıklama"
                          className="h-7 text-sm"
                        />
                        <select
                          value={editData.category}
                          onChange={(e) => setEditData((d) => ({ ...d, category: e.target.value }))}
                          className="h-7 text-sm rounded-md border px-2 w-full"
                        >
                          {CATEGORIES.filter((c) => c !== "Tümü").map((c) => (
                            <option key={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <>
                        <p className="text-sm font-medium truncate">{p.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {p.category} • {p.owner_email ?? `#${p.owner_id}`}
                          {p.district ? ` • ${p.district}` : ""}
                        </p>
                        {p.is_swapped && (
                          <Badge variant="outline" className="text-xs mt-0.5">Takas Edildi</Badge>
                        )}
                      </>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {editId === p.id ? (
                      <>
                        <Button size="sm" onClick={handleSave} disabled={saving} className="h-7 px-2">
                          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setEditId(null)} className="h-7 px-2">
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button size="sm" variant="outline" onClick={() => startEdit(p)} className="h-7 px-2">
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => setConfirmDelete(p)}
                          disabled={deletingId === p.id}
                          className="h-7 px-2"
                        >
                          {deletingId === p.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Delete Confirm Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card rounded-xl shadow-xl p-6 max-w-sm w-full space-y-4">
            <h2 className="font-semibold">Ürünü Sil</h2>
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{confirmDelete.title}</span> adlı ürün kalıcı olarak silinecek.
            </p>
            <div className="flex gap-3 justify-end">
              <Button variant="outline" onClick={() => setConfirmDelete(null)}>
                İptal
              </Button>
              <Button
                variant="destructive"
                onClick={handleDelete}
                disabled={deletingId === confirmDelete.id}
              >
                {deletingId === confirmDelete.id && (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                )}
                Sil
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
