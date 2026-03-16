export interface User {
  id: number;
  email: string;
  created_at: string;
  first_name?: string | null;
  last_name?: string | null;
  city?: string | null;
  district?: string | null;
  neighborhood?: string | null;
}

export interface Product {
  id: number;
  owner_id: number;
  title: string;
  description: string | null;
  category: string;
  image_url: string | null;
  ai_suggested_category: string | null;
  created_at: string;
  is_swapped: boolean;
  extra_image_urls: string[];
  city?: string | null;
  district?: string | null;
  neighborhood?: string | null;
  location_display?: string | null;
}

export interface SwapOffer {
  id: number;
  requester_id: number;
  receiver_id: number;
  offered_product_id: number;
  requested_product_id: number;
  status: "pending" | "accepted" | "rejected";
  created_at: string;
}

export const CATEGORIES = [
  "Electronics",
  "Home & Furniture",
  "Clothing & Accessories",
  "Books & Stationery",
  "Toys & Games",
  "Sports & Outdoors",
  "Appliances",
  "Tools & DIY",
  "Food & Beverages",
  "Health & Beauty",
  "Pet Supplies",
  "Baby & Kids",
  "Other",
] as const;

export const CATEGORY_LABELS: Record<string, string> = {
  "Electronics": "Elektronik",
  "Home & Furniture": "Ev & Mobilya",
  "Clothing & Accessories": "Giyim & Aksesuar",
  "Books & Stationery": "Kitap & Kırtasiye",
  "Toys & Games": "Oyuncak & Oyun",
  "Sports & Outdoors": "Spor & Outdoor",
  "Appliances": "Ev Aletleri",
  "Tools & DIY": "Alet & Hobi",
  "Food & Beverages": "Gıda & İçecek",
  "Health & Beauty": "Sağlık & Güzellik",
  "Pet Supplies": "Evcil Hayvan",
  "Baby & Kids": "Bebek & Çocuk",
  "Other": "Diğer",
};
