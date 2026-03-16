"use client";

import { useState, useEffect, useRef, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { messagesApi, productsApi, statsApi, getImageUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Product, CATEGORY_LABELS } from "@/lib/types";
import { PageLoader } from "@/components/loading-spinner";
import { ChevronLeft, MessageSquare, Package } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

// ── Types ─────────────────────────────────────────────────────────────────────

interface Message {
  id: number;
  sender_id: number;
  receiver_id: number;
  swap_offer_id: number;
  content: string;
  is_read: boolean;
  created_at: string;
  sender_email?: string;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const AVATARS = ["📷", "📦", "🎧", "📚", "🪴", "🛋️", "👔", "🔧"];

function formatTime(iso: string) {
  try {
    return new Date(iso).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

// ── ConversationItem ──────────────────────────────────────────────────────────

function ConversationItem({
  offer,
  index,
  isActive,
  onClick,
}: {
  offer: any;
  index: number;
  isActive: boolean;
  onClick: () => void;
}) {
  const [offeredProduct, setOfferedProduct] = useState<Product | null>(null);
  const [requestedProduct, setRequestedProduct] = useState<Product | null>(null);

  useEffect(() => {
    productsApi.get(offer.offered_product_id).then(setOfferedProduct).catch(() => {});
    productsApi.get(offer.requested_product_id).then(setRequestedProduct).catch(() => {});
  }, [offer.offered_product_id, offer.requested_product_id]);

  const avatar = AVATARS[index % AVATARS.length];
  const trade = `${offeredProduct?.title || `#${offer.offered_product_id}`} ↔ ${requestedProduct?.title || `#${offer.requested_product_id}`}`;

  return (
    <button
      onClick={onClick}
      className={`w-full rounded-[22px] border p-4 text-left transition ${
        isActive
          ? "border-emerald-200 bg-emerald-50 shadow-sm"
          : "border-transparent bg-white hover:bg-slate-50"
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl bg-[#f4f8f4] text-2xl">
          {avatar}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-semibold text-slate-900">
              {offer.other_user_name || offer.other_user_email || `Kullanıcı #${offer.requester_id}`}
            </span>
          </div>
          <div className="mt-1 truncate text-sm text-slate-500">{trade}</div>
          <div className="mt-3 inline-flex rounded-full bg-white px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-100">
            Kabul Edildi
          </div>
        </div>
      </div>
    </button>
  );
}

// ── ChatWindow ────────────────────────────────────────────────────────────────

function ChatWindow({
  offer,
  index,
  currentUserId,
  onLastMessage,
}: {
  offer: any;
  index: number;
  currentUserId: number;
  onLastMessage: (text: string) => void;
}) {
  const { toast } = useToast();
  const [messages, setMessages] = useState<Message[]>([]);
  const [offeredProduct, setOfferedProduct] = useState<Product | null>(null);
  const [requestedProduct, setRequestedProduct] = useState<Product | null>(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    productsApi.get(offer.offered_product_id).then(setOfferedProduct).catch(() => {});
    productsApi.get(offer.requested_product_id).then(setRequestedProduct).catch(() => {});
  }, [offer.offered_product_id, offer.requested_product_id]);

  const fetchMessages = useCallback(async () => {
    try {
      const msgs = await messagesApi.getMessages(offer.id);
      setMessages(msgs);
      if (msgs.length > 0) {
        onLastMessage(msgs[msgs.length - 1].content);
      }
    } catch {
      // ignore
    }
  }, [offer.id, onLastMessage]);

  useEffect(() => {
    fetchMessages();
    const interval = setInterval(fetchMessages, 10000);
    return () => clearInterval(interval);
  }, [fetchMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;
    setSending(true);
    try {
      await messagesApi.sendMessage(offer.id, input.trim());
      setInput("");
      await fetchMessages();
    } catch (err: any) {
      toast({ title: "Hata", description: err.message, variant: "destructive" });
    } finally {
      setSending(false);
    }
  };

  const avatar = AVATARS[index % AVATARS.length];
  const trade = `${offeredProduct?.title || `#${offer.offered_product_id}`} ↔ ${requestedProduct?.title || `#${offer.requested_product_id}`}`;

  // Group messages by date
  const todayLabel = new Date().toLocaleDateString("tr-TR", { day: "numeric", month: "long" });

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
      {/* Header */}
      <div className="flex-shrink-0 border-b border-slate-100 bg-gradient-to-r from-white to-[#f6fbf7] px-6 py-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-2xl">
              {avatar}
            </div>
            <div>
              <div className="text-xl font-bold text-slate-900">
                {offer.other_user_name || offer.other_user_email || `Kullanıcı #${offer.requester_id}`}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                  Kabul Edildi
                </span>
                <span className="text-sm text-slate-500">{trade}</span>
              </div>
            </div>
          </div>
          <div className="flex gap-3">
            <Link
              href={`/urun/${offer.offered_product_id}`}
              className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Takas Detayı
            </Link>
            <button className="rounded-2xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700">
              Takası Tamamla
            </button>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto bg-[#fcfefc] px-6 py-6">
        <div className="mx-auto mb-5 w-fit rounded-full bg-slate-100 px-4 py-1 text-xs font-medium text-slate-500">
          {todayLabel}
        </div>

        {messages.length === 0 && (
          <div className="py-12 text-center text-slate-400">
            <MessageSquare className="mx-auto mb-3 h-10 w-10 opacity-40" />
            <p className="text-sm">Henüz mesaj yok. İlk mesajı siz gönderin!</p>
          </div>
        )}

        <div className="space-y-5">
          {messages.map((msg) => {
            const isMine = msg.sender_id === currentUserId;
            return (
              <div key={msg.id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-xl rounded-[24px] px-4 py-3 shadow-sm ${
                    isMine
                      ? "bg-emerald-600 text-white"
                      : "border border-slate-200 bg-white text-slate-800"
                  }`}
                >
                  <p className="text-[15px] leading-7">{msg.content}</p>
                  <p className={`mt-2 text-xs ${isMine ? "text-emerald-100" : "text-slate-400"}`}>
                    {formatTime(msg.created_at)}
                  </p>
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input */}
      <div className="flex-shrink-0 border-t border-slate-100 bg-white p-5">
        <div className="flex items-end gap-3 rounded-[24px] border border-slate-200 bg-[#fbfdfb] p-3 shadow-sm">
          <button className="rounded-2xl p-3 text-slate-500 transition hover:bg-slate-100">📎</button>
          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            className="max-h-40 min-h-[48px] flex-1 resize-none bg-transparent px-2 py-3 text-slate-800 outline-none placeholder:text-slate-400"
            placeholder="Mesaj yazın..."
            disabled={sending}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || sending}
            className="rounded-2xl bg-emerald-600 px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
          >
            Gönder
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main page content ─────────────────────────────────────────────────────────

function MessagesPageContent() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [conversations, setConversations] = useState<any[]>([]);
  const [selectedOffer, setSelectedOffer] = useState<any | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const [completedSwaps, setCompletedSwaps] = useState(0);
  const [lastMessage, setLastMessage] = useState("—");
  const [convSearch, setConvSearch] = useState("");

  const initialOfferId = searchParams.get("offer");

  useEffect(() => {
    if (!authLoading && !user) router.push("/giris");
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user) return;
    messagesApi.conversations()
      .then((convs) => {
        setConversations(convs);
        if (initialOfferId) {
          const idx = convs.findIndex((c: any) => c.id === parseInt(initialOfferId));
          if (idx !== -1) { setSelectedOffer(convs[idx]); setSelectedIndex(idx); }
        } else if (convs.length > 0) {
          setSelectedOffer(convs[0]);
          setSelectedIndex(0);
        }
      })
      .catch(() => toast({ title: "Konuşmalar yüklenemedi", variant: "destructive" }))
      .finally(() => setLoading(false));

    messagesApi.unreadCount().then((r) => setUnreadCount(r.count)).catch(() => {});
    statsApi.public().then((s) => setCompletedSwaps(s.completed_swaps)).catch(() => {});
  }, [user, initialOfferId, toast]);

  if (authLoading || !user) return <PageLoader />;
  if (loading) return <PageLoader />;

  const filteredConvs = conversations.filter((c) =>
    convSearch === "" ||
    (c.other_user_name || c.other_user_email || "").toLowerCase().includes(convSearch.toLowerCase())
  );

  // ── Empty state ────────────────────────────────────────────────────────────
  if (conversations.length === 0) {
    return (
      <div className="flex min-h-[calc(100vh-64px)] items-center justify-center bg-[#f7faf7]">
        <div className="text-center py-16">
          <MessageSquare className="h-16 w-16 text-emerald-300 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-slate-800 mb-2">Henüz mesajınız yok</h2>
          <p className="text-slate-500 mb-4">Bir takas teklifi kabul edildiğinde buradan mesajlaşabilirsiniz.</p>
          <a href="/profil" className="inline-block rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
            Tekliflerime Git
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col bg-[#f7faf7]" style={{ minHeight: "calc(100vh - 64px)" }}>
      <main className="flex flex-1 flex-col gap-5 px-4 py-6">

        {/* ── Hero Banner ─────────────────────────────────────────────────── */}
        <section className="overflow-hidden rounded-[32px] border border-emerald-100 bg-gradient-to-r from-[#edf9ef] via-[#e7f7ec] to-[#dff3e4] shadow-[0_16px_50px_rgba(34,94,59,0.08)]">
          <div className="grid gap-6 px-8 py-8 md:grid-cols-[1.3fr_0.7fr] md:items-center">
            {/* Left */}
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/70 px-4 py-2 text-sm text-emerald-800 backdrop-blur-sm">
                💬 Güvenli ve düzenli mesajlaşma
              </div>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">
                Takas konuşmalarını kolayca yönet
              </h1>
              <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">
                Komşularınla yaptığın görüşmeleri tek ekranda takip et, takas durumlarını gör ve hızlıca cevap ver.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                {[
                  [String(conversations.length), "Aktif konuşma"],
                  [String(unreadCount), "Yanıt bekleyen"],
                  [String(completedSwaps), "Tamamlanan takas"],
                ].map(([value, label]) => (
                  <div key={label} className="rounded-2xl border border-white/60 bg-white/75 px-4 py-3 shadow-sm backdrop-blur-sm">
                    <div className="text-2xl font-bold text-emerald-700">{value}</div>
                    <div className="text-sm text-slate-600">{label}</div>
                  </div>
                ))}
              </div>
            </div>
            {/* Right – özet kartı */}
            <div className="rounded-[28px] border border-white/60 bg-white/70 p-5 shadow-sm backdrop-blur-sm">
              <div className="mb-3 text-sm font-semibold text-slate-700">Bugünkü özet</div>
              <div className="space-y-3">
                <div className="rounded-2xl bg-[#f7faf7] p-3">
                  <div className="text-sm text-slate-500">En son mesaj</div>
                  <div className="mt-1 line-clamp-2 font-medium text-slate-800">
                    "{lastMessage}"
                  </div>
                </div>
                <div className="rounded-2xl bg-[#f7faf7] p-3">
                  <div className="text-sm text-slate-500">Sıradaki işlem</div>
                  <div className="mt-1 font-medium text-slate-800">Takas yeri ve saatini netleştir</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Conversations + Chat ─────────────────────────────────────────── */}
        <section
          className="grid flex-1 gap-5 lg:grid-cols-[360px_minmax(0,1fr)]"
          style={{ minHeight: "600px" }}
        >
          {/* Sidebar */}
          <aside
            className={`overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm flex flex-col ${
              selectedOffer ? "hidden lg:flex" : "flex"
            }`}
          >
            {/* Sidebar header */}
            <div className="flex-shrink-0 border-b border-slate-100 p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Konuşmalar</h2>
                  <p className="text-sm text-slate-500">Son takas görüşmelerin</p>
                </div>
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-semibold text-emerald-700">
                  {conversations.length}
                </span>
              </div>
              <div className="mt-4 flex items-center gap-3 rounded-2xl border border-slate-200 bg-[#fbfdfb] px-4 py-3 shadow-sm">
                <span className="text-lg">🔍</span>
                <input
                  className="w-full bg-transparent outline-none placeholder:text-slate-400 text-slate-800"
                  placeholder="Konuşma ara..."
                  value={convSearch}
                  onChange={(e) => setConvSearch(e.target.value)}
                />
              </div>
            </div>
            {/* Conversation list */}
            <div className="flex-1 overflow-y-auto space-y-2 p-3">
              {filteredConvs.map((conv, i) => (
                <ConversationItem
                  key={conv.id}
                  offer={conv}
                  index={i}
                  isActive={selectedOffer?.id === conv.id}
                  onClick={() => { setSelectedOffer(conv); setSelectedIndex(i); }}
                />
              ))}
            </div>
          </aside>

          {/* Chat panel */}
          <div className={`flex flex-col ${selectedOffer ? "flex" : "hidden lg:flex"}`}>
            {/* Mobile back */}
            <div className="mb-3 flex lg:hidden">
              <button
                onClick={() => setSelectedOffer(null)}
                className="flex items-center gap-1 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                <ChevronLeft className="h-4 w-4" />
                Geri
              </button>
            </div>

            {selectedOffer ? (
              <div className="flex-1">
                <ChatWindow
                  offer={selectedOffer}
                  index={selectedIndex}
                  currentUserId={user.id}
                  onLastMessage={setLastMessage}
                />
              </div>
            ) : (
              <div className="flex flex-1 items-center justify-center rounded-[28px] border border-slate-200 bg-white shadow-sm">
                <div className="text-center text-slate-400">
                  <MessageSquare className="mx-auto mb-3 h-12 w-12 opacity-40" />
                  <p className="text-sm">Bir konuşma seçin</p>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <MessagesPageContent />
    </Suspense>
  );
}
