"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { notificationsApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  ArrowLeftRight,
  Plus,
  User,
  LogOut,
  LogIn,
  Bell,
  ShieldCheck,
  MessageSquare,
  Check,
  X,
  CheckCheck,
} from "lucide-react";
import { useEffect, useState } from "react";

interface Notification {
  id: number;
  type: string;
  message: string;
  is_read: boolean;
  related_id: number | null;
  created_at: string;
}

const NOTIF_ICONS: Record<string, React.ReactNode> = {
  new_offer: <ArrowLeftRight className="h-4 w-4 text-blue-500 flex-shrink-0" />,
  offer_accepted: <Check className="h-4 w-4 text-green-500 flex-shrink-0" />,
  offer_rejected: <X className="h-4 w-4 text-red-500 flex-shrink-0" />,
  new_message: <MessageSquare className="h-4 w-4 text-primary flex-shrink-0" />,
};

export function Navbar() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);

  const handleLogout = () => {
    logout();
    router.push("/");
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  // Poll for notifications every 15s
  useEffect(() => {
    if (!user) {
      setNotifications([]);
      return;
    }

    const fetchNotifications = async () => {
      try {
        const data = await notificationsApi.list();
        setNotifications(data);
      } catch {
        // ignore
      }
    };

    fetchNotifications();
    const interval = setInterval(fetchNotifications, 15000);
    return () => clearInterval(interval);
  }, [user]);

  const handleOpenNotifications = async (open: boolean) => {
    setNotifOpen(open);
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationsApi.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch {
      // ignore
    }
  };

  const handleMarkRead = async (id: number) => {
    try {
      await notificationsApi.markRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
    } catch {
      // ignore
    }
  };

  const formatTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleString("tr-TR", {
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "";
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 shadow-sm">
            <ArrowLeftRight className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xl font-bold leading-tight tracking-tight text-emerald-700">MahalleTakas</div>
            <div className="text-xs text-slate-500 leading-tight">Paylaş, takas et, yeniden değerlendir</div>
          </div>
        </Link>

        {/* Actions */}
        <div className="flex items-center gap-3">
          {user ? (
            <>
              <Button asChild size="sm" className="hidden sm:flex gap-2">
                <Link href="/urun-ekle">
                  <Plus className="h-4 w-4" />
                  Ürün Ekle
                </Link>
              </Button>

              {/* Notification Bell */}
              <DropdownMenu open={notifOpen} onOpenChange={handleOpenNotifications}>
                <DropdownMenuTrigger asChild>
                  <button className="relative p-2 rounded-full hover:bg-muted transition-colors">
                    <Bell className="h-5 w-5 text-muted-foreground" />
                    {unreadCount > 0 && (
                      <span className="absolute top-0.5 right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-white">
                        {unreadCount > 9 ? "9+" : unreadCount}
                      </span>
                    )}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-80 p-0">
                  {/* Header */}
                  <div className="flex items-center justify-between px-4 py-3 border-b">
                    <span className="font-semibold text-sm">Bildirimler</span>
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllRead}
                        className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        Tümünü okundu işaretle
                      </button>
                    )}
                  </div>
                  {/* Notification list */}
                  <div className="max-h-80 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="py-8 text-center text-sm text-muted-foreground">
                        <Bell className="h-8 w-8 mx-auto mb-2 opacity-30" />
                        Bildirim yok
                      </div>
                    ) : (
                      notifications.map((notif) => (
                        <button
                          key={notif.id}
                          onClick={() => handleMarkRead(notif.id)}
                          className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-muted/50 transition-colors border-b last:border-b-0 ${
                            !notif.is_read ? "bg-primary/5" : ""
                          }`}
                        >
                          <div className="mt-0.5">
                            {NOTIF_ICONS[notif.type] || <Bell className="h-4 w-4 text-muted-foreground flex-shrink-0" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm leading-snug">{notif.message}</p>
                            <p className="text-[11px] text-muted-foreground mt-0.5">
                              {formatTime(notif.created_at)}
                            </p>
                          </div>
                          {!notif.is_read && (
                            <span className="mt-1.5 h-2 w-2 rounded-full bg-primary flex-shrink-0" />
                          )}
                        </button>
                      ))
                    )}
                  </div>
                </DropdownMenuContent>
              </DropdownMenu>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className="relative h-9 w-9 rounded-full"
                    title={[user.first_name, user.last_name].filter(Boolean).join(" ") || user.email}
                  >
                    <Avatar className="h-9 w-9">
                      <AvatarFallback className="bg-primary text-primary-foreground text-sm">
                        {(user.first_name?.[0] || user.email[0]).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <div className="px-2 py-1.5">
                    {(user.first_name || user.last_name) && (
                      <div className="text-sm font-medium truncate">
                        {[user.first_name, user.last_name].filter(Boolean).join(" ")}
                      </div>
                    )}
                    <div className="text-xs text-muted-foreground truncate">{user.email}</div>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/profil" className="cursor-pointer">
                      <User className="mr-2 h-4 w-4" />
                      Profilim
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/mesajlar" className="cursor-pointer">
                      <MessageSquare className="mr-2 h-4 w-4" />
                      Mesajlarım
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="sm:hidden">
                    <Link href="/urun-ekle" className="cursor-pointer">
                      <Plus className="mr-2 h-4 w-4" />
                      Ürün Ekle
                    </Link>
                  </DropdownMenuItem>
                  {user.is_admin && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild>
                        <Link href="/admin" className="cursor-pointer">
                          <ShieldCheck className="mr-2 h-4 w-4" />
                          Admin Panel
                        </Link>
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={handleLogout}
                    className="cursor-pointer text-destructive focus:text-destructive"
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    Çıkış Yap
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Button variant="ghost" asChild size="sm">
                <Link href="/giris">
                  <LogIn className="mr-2 h-4 w-4" />
                  Giriş Yap
                </Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/kayit">Kayıt Ol</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
