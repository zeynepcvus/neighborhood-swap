"use client";

import { useState, useEffect } from "react";
import { adminApi } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageLoader } from "@/components/loading-spinner";
import { Users, Package, ArrowLeftRight, CheckCircle2, MessageSquare } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

export default function AdminDashboard() {
  const { toast } = useToast();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .stats()
      .then(setStats)
      .catch((err: any) =>
        toast({ title: "Veri yüklenemedi", description: err.message, variant: "destructive" })
      )
      .finally(() => setLoading(false));
  }, [toast]);

  if (loading) return <PageLoader />;
  if (!stats) return null;

  return (
    <div className="max-w-4xl space-y-6">
      <h1 className="text-xl font-bold">Dashboard</h1>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: "Üye", value: stats.total_users, icon: Users, color: "text-blue-500" },
          { label: "Ürün", value: stats.total_products, icon: Package, color: "text-orange-500" },
          { label: "Teklif", value: stats.total_offers, icon: ArrowLeftRight, color: "text-purple-500" },
          { label: "Tamamlanan Takas", value: stats.completed_swaps, icon: CheckCircle2, color: "text-emerald-500" },
          { label: "Mesaj", value: stats.total_messages, icon: MessageSquare, color: "text-sky-500" },
        ].map(({ label, value, icon: Icon, color }) => (
          <Card key={label}>
            <CardContent className="p-4 flex items-center gap-3">
              <Icon className={`h-7 w-7 shrink-0 ${color}`} />
              <div>
                <p className="text-xl font-bold leading-tight">{value}</p>
                <p className="text-xs text-muted-foreground leading-tight">{label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Recent Users */}
        <Card>
          <div className="px-4 py-3 border-b">
            <p className="font-semibold text-sm">Son Kayıt Olan Kullanıcılar</p>
          </div>
          <div className="divide-y">
            {stats.recent_users.length === 0 ? (
              <p className="px-4 py-6 text-sm text-muted-foreground text-center">Kullanıcı yok</p>
            ) : (
              stats.recent_users.map((u: any) => (
                <div key={u.id} className="flex items-center justify-between px-4 py-2.5 gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">
                      {u.first_name || u.last_name
                        ? `${u.first_name ?? ""} ${u.last_name ?? ""}`.trim()
                        : u.email}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {!u.is_active && <Badge variant="destructive" className="text-xs">Engelli</Badge>}
                    <span className="text-xs text-muted-foreground">#{u.id}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Recent Products */}
        <Card>
          <div className="px-4 py-3 border-b">
            <p className="font-semibold text-sm">Son Eklenen Ürünler</p>
          </div>
          <div className="divide-y">
            {stats.recent_products.length === 0 ? (
              <p className="px-4 py-6 text-sm text-muted-foreground text-center">Ürün yok</p>
            ) : (
              stats.recent_products.map((p: any) => (
                <div key={p.id} className="flex items-center justify-between px-4 py-2.5 gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{p.title}</p>
                    <p className="text-xs text-muted-foreground">{p.category} • Sahip: #{p.owner_id}</p>
                  </div>
                  {p.is_swapped && (
                    <Badge variant="outline" className="text-xs shrink-0">Takas Edildi</Badge>
                  )}
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
