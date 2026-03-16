"use client";

import { useState, useEffect, useCallback } from "react";
import { adminApi } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { PageLoader } from "@/components/loading-spinner";
import { Loader2, Trash2, ShieldBan, ShieldCheck, Search } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

interface AdminUser {
  id: number;
  email: string;
  first_name: string | null;
  last_name: string | null;
  city: string | null;
  district: string | null;
  created_at: string;
  is_admin: boolean;
  is_active: boolean;
  product_count: number;
}

export default function AdminKullanicilarPage() {
  const { toast } = useToast();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [actionId, setActionId] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<AdminUser | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    adminApi
      .users()
      .then((data) => setUsers(data))
      .catch((err: any) =>
        toast({ title: "Hata", description: err.message, variant: "destructive" })
      )
      .finally(() => setLoading(false));
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const handleToggle = async (u: AdminUser) => {
    setActionId(u.id);
    try {
      await adminApi.toggleUser(u.id, !u.is_active);
      setUsers((prev) =>
        prev.map((x) => (x.id === u.id ? { ...x, is_active: !u.is_active } : x))
      );
      toast({ title: u.is_active ? "Kullanıcı engellendi" : "Engel kaldırıldı" });
    } catch (err: any) {
      toast({ title: "Hata", description: err.message, variant: "destructive" });
    } finally {
      setActionId(null);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setActionId(confirmDelete.id);
    try {
      await adminApi.deleteUser(confirmDelete.id);
      setUsers((prev) => prev.filter((x) => x.id !== confirmDelete.id));
      toast({ title: "Kullanıcı silindi" });
      setConfirmDelete(null);
    } catch (err: any) {
      toast({ title: "Hata", description: err.message, variant: "destructive" });
    } finally {
      setActionId(null);
    }
  };

  const filtered = users.filter(
    (u) =>
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      `${u.first_name ?? ""} ${u.last_name ?? ""}`.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <PageLoader />;

  return (
    <div className="max-w-5xl space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-bold">Kullanıcılar ({users.length})</h1>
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

      <Card>
        <CardContent className="p-0">
          <div className="divide-y">
            {filtered.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">Kullanıcı bulunamadı</p>
            ) : (
              filtered.map((u) => (
                <div key={u.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="h-9 w-9 shrink-0 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-sm font-semibold">
                    {(u.first_name?.[0] || u.email[0]).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-medium truncate">
                        {u.first_name || u.last_name
                          ? `${u.first_name ?? ""} ${u.last_name ?? ""}`.trim()
                          : u.email}
                      </p>
                      {u.is_admin && (
                        <Badge variant="outline" className="text-xs border-emerald-300 text-emerald-700">Admin</Badge>
                      )}
                      {!u.is_active && (
                        <Badge variant="destructive" className="text-xs">Engelli</Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                    <p className="text-xs text-muted-foreground">
                      {u.district ?? u.city ?? "—"} • {u.product_count} ürün •{" "}
                      {new Date(u.created_at).toLocaleDateString("tr-TR")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleToggle(u)}
                      disabled={actionId === u.id}
                      className={u.is_active ? "text-amber-600 hover:text-amber-700 border-amber-200 hover:bg-amber-50" : "text-emerald-600 hover:text-emerald-700 border-emerald-200 hover:bg-emerald-50"}
                    >
                      {actionId === u.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : u.is_active ? (
                        <ShieldBan className="h-3.5 w-3.5" />
                      ) : (
                        <ShieldCheck className="h-3.5 w-3.5" />
                      )}
                      <span className="hidden sm:inline ml-1">{u.is_active ? "Engelle" : "Aktif Et"}</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => setConfirmDelete(u)}
                      disabled={actionId === u.id}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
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
            <h2 className="font-semibold">Kullanıcıyı Sil</h2>
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{confirmDelete.email}</span> adlı kullanıcı ve tüm ürünleri kalıcı olarak silinecek. Bu işlem geri alınamaz.
            </p>
            <div className="flex gap-3 justify-end">
              <Button variant="outline" onClick={() => setConfirmDelete(null)}>
                İptal
              </Button>
              <Button
                variant="destructive"
                onClick={handleDelete}
                disabled={actionId === confirmDelete.id}
              >
                {actionId === confirmDelete.id ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : null}
                Sil
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
