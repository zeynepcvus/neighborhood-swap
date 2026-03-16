const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("access_token");
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: "Bir hata oluştu" }));
    throw new Error(error.detail || "Bir hata oluştu");
  }

  if (res.status === 204) return null as T;
  return res.json();
}

// Auth
export const authApi = {
  register: (
    email: string,
    password: string,
    extra?: { first_name?: string; last_name?: string; city?: string; district?: string; neighborhood?: string }
  ) =>
    request<{ id: number; email: string }>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password, ...extra }),
    }),

  login: (email: string, password: string) =>
    request<{ access_token: string; token_type: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  me: () => request<{ id: number; email: string; created_at: string; first_name?: string; last_name?: string; city?: string; district?: string; neighborhood?: string; is_admin?: boolean }>("/auth/me"),

  updateMe: (data: { first_name?: string; last_name?: string; city?: string; district?: string; neighborhood?: string }) =>
    request<any>("/auth/me", { method: "PUT", body: JSON.stringify(data) }),
};

// Products
export const productsApi = {
  list: (params?: { q?: string; category?: string; status?: string; sort?: string; skip?: number; limit?: number; city?: string; district?: string; neighborhood?: string }) => {
    const query = new URLSearchParams();
    if (params?.q) query.set("q", params.q);
    if (params?.category) query.set("category", params.category);
    if (params?.status) query.set("status", params.status);
    if (params?.sort) query.set("sort", params.sort);
    if (params?.skip !== undefined) query.set("skip", String(params.skip));
    if (params?.limit !== undefined) query.set("limit", String(params.limit));
    if (params?.city) query.set("city", params.city);
    if (params?.district) query.set("district", params.district);
    if (params?.neighborhood) query.set("neighborhood", params.neighborhood);
    const qs = query.toString();
    return request<any[]>(`/products${qs ? "?" + qs : ""}`);
  },

  myProducts: () => request<any[]>("/products/me"),

  get: (id: number) => request<any>(`/products/${id}`),

  create: (formData: FormData) =>
    request<any>("/products/", { method: "POST", body: formData }),

  update: (id: number, data: { title?: string; description?: string; category?: string }) =>
    request<any>(`/products/${id}`, { method: "PUT", body: JSON.stringify(data) }),

  delete: (id: number) =>
    request<null>(`/products/${id}`, { method: "DELETE" }),

  nearby: (params: { city?: string; district?: string; neighborhood?: string; q?: string; category?: string }) => {
    const query = new URLSearchParams();
    if (params.city) query.set("city", params.city);
    if (params.district) query.set("district", params.district);
    if (params.neighborhood) query.set("neighborhood", params.neighborhood);
    if (params.q) query.set("q", params.q);
    if (params.category) query.set("category", params.category);
    const qs = query.toString();
    return request<{ exact_matches: any[]; nearby_matches: any[]; search_level: string }>(`/products/nearby${qs ? "?" + qs : ""}`);
  },

  analyzeImage: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return request<{ title: string; description: string; category: string; confidence: number }>(
      "/products/analyze-image",
      { method: "POST", body: formData }
    );
  },
};

// Offers
export const offersApi = {
  incoming: () => request<any[]>("/offers/incoming"),
  outgoing: () => request<any[]>("/offers/outgoing"),
  get: (id: number) => request<any>(`/offers/${id}`),
  create: (requestedProductId: number, offeredProductId: number) =>
    request<any>("/offers/", {
      method: "POST",
      body: JSON.stringify({
        requested_product_id: requestedProductId,
        offered_product_id: offeredProductId,
      }),
    }),
  updateStatus: (id: number, status: "accepted" | "rejected") =>
    request<any>(`/offers/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  cancel: (id: number) =>
    request<any>(`/offers/${id}/cancel`, { method: "POST" }),
};

// Admin
export const adminApi = {
  stats: () => request<{
    total_users: number; total_products: number; total_offers: number;
    completed_swaps: number; total_messages: number;
    recent_users: any[]; recent_products: any[];
  }>("/admin/stats"),
  users: () => request<any[]>("/admin/users"),
  getUser: (id: number) => request<any>(`/admin/users/${id}`),
  toggleUser: (id: number, is_active: boolean) =>
    request<any>(`/admin/users/${id}`, { method: "PATCH", body: JSON.stringify({ is_active }) }),
  deleteUser: (id: number) => request<null>(`/admin/users/${id}`, { method: "DELETE" }),
  products: () => request<any[]>("/admin/products"),
  updateProduct: (id: number, data: { title?: string; description?: string; category?: string }) =>
    request<any>(`/admin/products/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteProduct: (id: number) => request<null>(`/admin/products/${id}`, { method: "DELETE" }),
  offers: () => request<any[]>("/admin/offers"),
  deleteOffer: (id: number) => request<null>(`/admin/offers/${id}`, { method: "DELETE" }),
};

// Messages
export const messagesApi = {
  conversations: () => request<any[]>("/messages/conversations"),
  getMessages: (swapOfferId: number) => request<any[]>(`/messages/${swapOfferId}`),
  sendMessage: (swapOfferId: number, content: string) =>
    request<any>(`/messages/${swapOfferId}`, {
      method: "POST",
      body: JSON.stringify({ swap_offer_id: swapOfferId, content }),
    }),
  unreadCount: () => request<{ count: number }>("/messages/unread/count"),
};

// Public stats
export const statsApi = {
  public: () =>
    request<{ total_users: number; total_products: number; completed_swaps: number }>("/stats"),
};

// Notifications
export const notificationsApi = {
  list: () => request<any[]>("/notifications/"),
  markRead: (id: number) => request<any>(`/notifications/${id}/read`, { method: "PATCH" }),
  markAllRead: () => request<any>("/notifications/read-all", { method: "PATCH" }),
};

export function getImageUrl(imageUrl: string | null | undefined): string | null {
  if (!imageUrl) return null;
  if (imageUrl.startsWith("http")) return imageUrl;
  if (imageUrl.startsWith("/static/")) return `${API_BASE}${imageUrl}`;
  return `${API_BASE}${imageUrl}`;
}
