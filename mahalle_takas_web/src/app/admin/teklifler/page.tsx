"use client";

import { useState, useEffect, useCallback } from "react";
import { adminApi } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageLoader } from "@/components/loading-spinner";
import { Loader2, Trash2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

const STATUS_MAP: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  pending: { label: "Bekliyor", variant: "secondary" },
  accepted: { label: "Kabul Edildi", variant: "default" },
  rejected: { label: "Reddedildi", variant: "destructive" },
};

export default function AdminTekliflerPage() {
  const { toast } = useToast();
  const [offers, setOffers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<any>(null);
  const [statusFilter, setStatusFilter] = useState("Tümü");

  const load = useCallback(() => {
    setLoading(true);
    adminApi
      .offers()
      .then(setOffers)
      .catch((err: any) =>
        toast({ title: "Hata", description: err.message, variant: "destructive" })
      )
      .finally(() => setLoading(false));
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setDeletingId(confirmDelete.id);
    try {
      await adminApi.deleteOffer(confirmDelete.id);
      setOffers((prev) => prev.filter((o) => o.id !== confirmDelete.id));
      toast({ title: "Teklif silindi" });
      setConfirmDelete(null);
    } catch (err: any) {
      toast({ title: "Hata", description: err.message, variant: "destructive" });
    } finally {
      setDeletingId(null);
    }
  };

  const filtered =
    statusFilter === "Tümü" ? offers : offers.filter((o) => o.status === statusFilter);

  if (loading) return <PageLoader />;

  return (
    <div className="max-w-4xl space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-bold">Teklifler ({offers.length})</h1>
      </div>

      {/* Status filter */}
      <div className="flex gap-2">
        {["Tümü", "pending", "accepted", "rejected"].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
              statusFilter === s
                ? "bg-emerald-600 text-white border-emerald-600"
                : "border-slate-200 text-muted-foreground hover:border-emerald-300"
            }`}
          >
            {s === "Tümü" ? "Tümü" : STATUS_MAP[s]?.label ?? s}
          </button>
        ))}
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="divide-y">
            {filtered.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">Teklif bulunamadı</p>
            ) : (
              filtered.map((o) => {
                const s = STATUS_MAP[o.status] ?? { label: o.status, variant: "outline" as const };
                return (
                  <div key={o.id} className="flex items-center justify-between px-4 py-3 gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold">#{o.id}</span>
                        <Badge variant={s.variant} className="text-xs">{s.label}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Ürün #{o.offered_product_id} ↔ Ürün #{o.requested_product_id}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Kullanıcı #{o.requester_id} → #{o.receiver_id} •{" "}
                        {new Date(o.created_at).toLocaleDateString("tr-TR")}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => setConfirmDelete(o)}
                      disabled={deletingId === o.id}
                      className="shrink-0"
                    >
                      {deletingId === o.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </Button>
                  </div>
                );
              })
            )}
          </div>
        </CardContent>
      </Card>

      {/* Delete Confirm Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card rounded-xl shadow-xl p-6 max-w-sm w-full space-y-4">
            <h2 className="font-semibold">Teklifi Sil</h2>
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">#{confirmDelete.id}</span> numaralı teklif kalıcı olarak silinecek.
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
