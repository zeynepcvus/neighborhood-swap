"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { productsApi, offersApi, getImageUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Product, CATEGORY_LABELS } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageLoader } from "@/components/loading-spinner";
import { ArrowLeftRight, Package, Trash2, Pencil, ChevronLeft, Loader2, CheckCircle2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [myProducts, setMyProducts] = useState<Product[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [offerOpen, setOfferOpen] = useState(false);
  const [offerLoading, setOfferLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [activeImageUrl, setActiveImageUrl] = useState<string | null>(null);

  useEffect(() => {
    productsApi.get(Number(id))
      .then((p) => {
        setProduct(p);
        setActiveImageUrl(getImageUrl(p.image_url));
      })
      .catch(() => router.push("/"))
      .finally(() => setLoading(false));
  }, [id, router]);

  useEffect(() => {
    if (user && offerOpen) {
      productsApi.myProducts().then(setMyProducts).catch(() => {});
    }
  }, [user, offerOpen]);

  const isOwner = user?.id === product?.owner_id;

  const handleDelete = async () => {
    if (!product) return;
    setDeleteLoading(true);
    try {
      await productsApi.delete(product.id);
      toast({ title: "Ürün silindi", description: "Ürününüz başarıyla silindi." });
      router.push("/profil");
    } catch (err: any) {
      toast({ title: "Hata", description: err.message, variant: "destructive" });
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleMakeOffer = async () => {
    if (!selectedProductId || !product) return;
    setOfferLoading(true);
    try {
      await offersApi.create(product.id, Number(selectedProductId));
      toast({ title: "Teklif gönderildi!", description: "Takas teklifiniz iletildi." });
      setOfferOpen(false);
    } catch (err: any) {
      toast({ title: "Hata", description: err.message, variant: "destructive" });
    } finally {
      setOfferLoading(false);
    }
  };

  if (loading) return <PageLoader />;
  if (!product) return null;

  const imageUrl = activeImageUrl || getImageUrl(product.image_url);
  const categoryLabel = CATEGORY_LABELS[product.category] || product.category;

  // Build all image URLs for carousel
  const allImages: string[] = [];
  const mainUrl = getImageUrl(product.image_url);
  if (mainUrl) allImages.push(mainUrl);
  if (product.extra_image_urls) {
    for (const url of product.extra_image_urls) {
      const fullUrl = getImageUrl(url);
      if (fullUrl) allImages.push(fullUrl);
    }
  }

  return (
    <div className="container mx-auto px-4 py-6 max-w-3xl">
      <button
        onClick={() => router.back()}
        className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6"
      >
        <ChevronLeft className="h-4 w-4" />
        Geri
      </button>

      {/* Swapped Banner */}
      {product.is_swapped && (
        <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-lg px-4 py-3 mb-4 text-green-800">
          <CheckCircle2 className="h-5 w-5 flex-shrink-0" />
          <p className="font-medium text-sm">Bu ürün takas edildi</p>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {/* Image */}
        <div className="space-y-2">
          <div className="aspect-square relative rounded-xl overflow-hidden bg-muted">
            {imageUrl ? (
              <Image src={imageUrl} alt={product.title} fill className="object-cover" />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
                <Package className="h-20 w-20" />
              </div>
            )}
          </div>
          {/* Thumbnails carousel */}
          {allImages.length > 1 && (
            <div className="flex gap-2 flex-wrap">
              {allImages.map((url, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveImageUrl(url)}
                  className={`relative w-16 h-16 rounded-md overflow-hidden border-2 transition-all ${
                    activeImageUrl === url ? "border-primary" : "border-transparent hover:border-muted-foreground"
                  }`}
                >
                  <Image src={url} alt={`Resim ${idx + 1}`} fill className="object-cover" sizes="64px" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="flex flex-col gap-4">
          <div>
            <Badge variant="secondary" className="mb-2">{categoryLabel}</Badge>
            <h1 className="text-2xl font-bold">{product.title}</h1>
          </div>

          {product.description && (
            <p className="text-muted-foreground leading-relaxed">{product.description}</p>
          )}

          <div className="text-xs text-muted-foreground">
            {new Date(product.created_at).toLocaleDateString("tr-TR", {
              day: "numeric", month: "long", year: "numeric"
            })}
          </div>

          <div className="flex flex-col gap-2 mt-auto">
            {isOwner ? (
              <>
                <Button variant="outline" asChild>
                  <Link href={`/urun/${product.id}/duzenle`}>
                    <Pencil className="mr-2 h-4 w-4" />
                    Düzenle
                  </Link>
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleDelete}
                  disabled={deleteLoading}
                >
                  {deleteLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                  Sil
                </Button>
              </>
            ) : product.is_swapped ? (
              <Button disabled className="gap-2 opacity-60">
                <ArrowLeftRight className="h-4 w-4" />
                Takas Edildi
              </Button>
            ) : user ? (
              <Dialog open={offerOpen} onOpenChange={setOfferOpen}>
                <DialogTrigger asChild>
                  <Button className="gap-2">
                    <ArrowLeftRight className="h-4 w-4" />
                    Takas Teklifi Gönder
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Takas Teklifi Gönder</DialogTitle>
                    <DialogDescription>
                      <strong>{product.title}</strong> için hangi ürününüzü teklif etmek istiyorsunuz?
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-2">
                    {myProducts.length === 0 ? (
                      <div className="text-center py-4">
                        <p className="text-muted-foreground text-sm mb-3">Teklif edecek ürününüz yok.</p>
                        <Button asChild size="sm">
                          <Link href="/urun-ekle">Ürün Ekle</Link>
                        </Button>
                      </div>
                    ) : (
                      <>
                        <Select value={selectedProductId} onValueChange={setSelectedProductId}>
                          <SelectTrigger>
                            <SelectValue placeholder="Ürün seçin..." />
                          </SelectTrigger>
                          <SelectContent>
                            {myProducts
                              .filter((p) => !p.is_swapped)
                              .map((p) => (
                                <SelectItem key={p.id} value={String(p.id)}>
                                  {p.title}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                        <Button
                          onClick={handleMakeOffer}
                          disabled={!selectedProductId || offerLoading}
                          className="w-full"
                        >
                          {offerLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                          Teklif Gönder
                        </Button>
                      </>
                    )}
                  </div>
                </DialogContent>
              </Dialog>
            ) : (
              <Button asChild>
                <Link href="/giris">Giriş Yap ve Teklif Ver</Link>
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
