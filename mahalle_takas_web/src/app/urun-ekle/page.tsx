"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { productsApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { CATEGORIES, CATEGORY_LABELS } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { LoadingSpinner } from "@/components/loading-spinner";
import { Upload, Sparkles, X, Loader2, ImagePlus, Star } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { TURKEY_CITIES, CITY_DISTRICTS_MAP, DISTRICT_NEIGHBORHOODS } from "@/lib/locations";

interface ImageEntry {
  file: File;
  preview: string;
  isMain: boolean;
}

export default function AddProductPage() {
  const { user } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [images, setImages] = useState<ImageEntry[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [city, setCity] = useState(user?.city || "");
  const [district, setDistrict] = useState(user?.district || "");
  const [neighborhood, setNeighborhood] = useState(user?.neighborhood || "");
  const [analyzing, setAnalyzing] = useState(false);
  const [aiConfidence, setAiConfidence] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  // Sync location from user profile once loaded
  useEffect(() => {
    if (user?.city && !city) { setCity(user.city); }
    if (user?.district && !district) { setDistrict(user.district); }
    if (user?.neighborhood && !neighborhood) { setNeighborhood(user.neighborhood); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const availableDistricts = city ? (CITY_DISTRICTS_MAP[city] || []) : [];
  const availableNeighborhoods = district ? (DISTRICT_NEIGHBORHOODS[district] || []) : [];

  const handleCityChange = (val: string) => { setCity(val); setDistrict(""); setNeighborhood(""); };
  const handleDistrictChange = (val: string) => { setDistrict(val); setNeighborhood(""); };

  const selectClass = "w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:opacity-50";

  const analyzeMainImage = useCallback(async (file: File) => {
    setAnalyzing(true);
    setAiConfidence(null);
    try {
      const result = await productsApi.analyzeImage(file);
      setTitle(result.title || "");
      setDescription(result.description || "");
      setCategory(result.category || "");
      setAiConfidence(result.confidence);
      toast({
        title: "AI Analizi Tamamlandı",
        description: `Form otomatik dolduruldu. Güven: %${Math.round((result.confidence || 0) * 100)}`,
      });
    } catch (err: any) {
      toast({
        title: "AI Analizi Başarısız",
        description: err.message || "Formu manuel doldurun.",
        variant: "destructive",
      });
    } finally {
      setAnalyzing(false);
    }
  }, [toast]);

  const addImages = useCallback(async (files: File[]) => {
    const remaining = 4 - images.length;
    if (remaining <= 0) {
      toast({ title: "Maksimum 4 fotoğraf ekleyebilirsiniz.", variant: "destructive" });
      return;
    }
    const toAdd = files.slice(0, remaining);
    const newEntries: ImageEntry[] = toAdd.map((file, idx) => ({
      file,
      preview: URL.createObjectURL(file),
      isMain: images.length === 0 && idx === 0,
    }));
    setImages((prev) => [...prev, ...newEntries]);

    // If this is the first image (main), analyze it
    const isFirstEver = images.length === 0 && toAdd.length > 0;
    if (isFirstEver) {
      await analyzeMainImage(toAdd[0]);
    }
  }, [images, toast, analyzeMainImage]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) await addImages(files);
    // Reset input to allow re-selecting same files
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith("image/"));
    if (files.length > 0) await addImages(files);
  };

  const removeImage = (idx: number) => {
    setImages((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      // If removed was main and there's another, make first the main
      if (prev[idx].isMain && next.length > 0) {
        next[0].isMain = true;
      }
      return next;
    });
    if (idx === 0) {
      setAiConfidence(null);
    }
  };

  const setMainImage = async (idx: number) => {
    setImages((prev) =>
      prev.map((img, i) => ({ ...img, isMain: i === idx }))
    );
    // Re-analyze new main image
    await analyzeMainImage(images[idx].file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !category) return;
    setSubmitting(true);

    const formData = new FormData();
    formData.append("title", title);
    formData.append("description", description);
    formData.append("category", category);
    if (city) formData.append("city", city);
    if (district) formData.append("district", district);
    if (neighborhood) formData.append("neighborhood", neighborhood);

    // Sort so main image is first
    const sorted = [...images].sort((a, b) => (b.isMain ? 1 : 0) - (a.isMain ? 1 : 0));
    for (const img of sorted) {
      formData.append("images", img.file);
    }

    try {
      const product = await productsApi.create(formData);
      toast({ title: "Ürün eklendi!", description: "Ürününüz başarıyla yayınlandı." });
      router.push(`/urun/${product.id}`);
    } catch (err: any) {
      toast({ title: "Hata", description: err.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-16 max-w-md text-center">
        <h2 className="text-xl font-semibold mb-2">Giriş Gerekli</h2>
        <p className="text-muted-foreground mb-4">Ürün eklemek için giriş yapmalısınız.</p>
        <Button asChild><Link href="/giris">Giriş Yap</Link></Button>
      </div>
    );
  }

  const mainImage = images.find((img) => img.isMain);

  return (
    <div className="container mx-auto px-4 py-6 max-w-lg">
      <Card>
        <CardHeader>
          <CardTitle>Yeni Ürün Ekle</CardTitle>
          <CardDescription>
            Fotoğraf yükleyin, yapay zeka bilgileri otomatik doldursun. (En fazla 4 fotoğraf)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Image Upload */}
            <div className="space-y-2">
              <Label>Fotoğraflar ({images.length}/4)</Label>

              {/* Main image preview */}
              {mainImage && (
                <div className="relative">
                  <div className="relative aspect-video rounded-lg overflow-hidden bg-muted">
                    <Image src={mainImage.preview} alt="Ana Resim" fill className="object-cover" />
                  </div>
                  {analyzing && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-lg">
                      <div className="flex flex-col items-center gap-2 text-white">
                        <LoadingSpinner className="h-8 w-8 border-white border-t-primary" />
                        <div className="flex items-center gap-1.5 text-sm">
                          <Sparkles className="h-4 w-4" />
                          AI Analiz Ediyor...
                        </div>
                      </div>
                    </div>
                  )}
                  {!analyzing && aiConfidence !== null && (
                    <Badge className="absolute top-2 right-2 gap-1 bg-green-500 hover:bg-green-500">
                      <Sparkles className="h-3 w-3" />
                      AI %{Math.round(aiConfidence * 100)}
                    </Badge>
                  )}
                </div>
              )}

              {/* Thumbnails row */}
              {images.length > 0 && (
                <div className="flex gap-2 flex-wrap">
                  {images.map((img, idx) => (
                    <div key={idx} className="relative w-16 h-16 group">
                      <div className={`w-full h-full rounded-md overflow-hidden border-2 ${img.isMain ? "border-primary" : "border-transparent"}`}>
                        <Image src={img.preview} alt={`Resim ${idx + 1}`} fill className="object-cover" sizes="64px" />
                      </div>
                      {/* Set as main */}
                      {!img.isMain && (
                        <button
                          type="button"
                          onClick={() => setMainImage(idx)}
                          className="absolute top-0 left-0 rounded-br-md bg-black/50 p-0.5 text-yellow-400 opacity-0 group-hover:opacity-100 transition-opacity"
                          title="Ana fotoğraf yap"
                        >
                          <Star className="h-3 w-3" />
                        </button>
                      )}
                      {img.isMain && (
                        <div className="absolute top-0 left-0 rounded-br-md bg-primary/80 p-0.5 text-white">
                          <Star className="h-3 w-3 fill-white" />
                        </div>
                      )}
                      {/* Remove */}
                      <button
                        type="button"
                        onClick={() => removeImage(idx)}
                        className="absolute top-0 right-0 rounded-bl-md bg-black/50 p-0.5 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}

                  {/* Add more button */}
                  {images.length < 4 && (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-16 h-16 rounded-md border-2 border-dashed border-muted-foreground/40 flex items-center justify-center text-muted-foreground hover:border-primary/50 hover:text-primary transition-colors"
                    >
                      <ImagePlus className="h-5 w-5" />
                    </button>
                  )}
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileChange}
                className="hidden"
              />

              {/* Drop zone (only when no images yet) */}
              {images.length === 0 && (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  className={cn(
                    "border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors",
                    dragOver ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50"
                  )}
                >
                  <ImagePlus className="mx-auto h-10 w-10 text-muted-foreground mb-2" />
                  <p className="text-sm font-medium">Fotoğraf Seç</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    veya sürükle bırak • En fazla 4 fotoğraf
                  </p>
                  <div className="flex items-center justify-center gap-1 mt-3 text-xs text-primary">
                    <Sparkles className="h-3 w-3" />
                    AI otomatik analiz edecek
                  </div>
                </div>
              )}
            </div>

            {/* Title */}
            <div className="space-y-2">
              <Label htmlFor="title">
                Ürün Adı <span className="text-destructive">*</span>
              </Label>
              <Input
                id="title"
                placeholder="Örn: Kırmızı Bisiklet"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description">Açıklama</Label>
              <Input
                id="description"
                placeholder="Ürün hakkında kısa bir açıklama..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {/* Category */}
            <div className="space-y-2">
              <Label>
                Kategori <span className="text-destructive">*</span>
              </Label>
              <Select value={category} onValueChange={setCategory} required>
                <SelectTrigger>
                  <SelectValue placeholder="Kategori seçin..." />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>{CATEGORY_LABELS[c]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Location */}
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-700">📍 Ürünün Bulunduğu Konum</p>
                {(user?.city) && (
                  <button
                    type="button"
                    onClick={() => {
                      setCity(user.city || "");
                      setDistrict(user.district || "");
                      setNeighborhood(user.neighborhood || "");
                    }}
                    className="text-xs text-emerald-600 hover:text-emerald-700 font-medium"
                  >
                    Profilimden Kullan
                  </button>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="p-city">Şehir</Label>
                <select id="p-city" className={selectClass} value={city} onChange={(e) => handleCityChange(e.target.value)}>
                  <option value="">Şehir seçin</option>
                  {TURKEY_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="p-district">İlçe</Label>
                <select id="p-district" className={selectClass} value={district} onChange={(e) => handleDistrictChange(e.target.value)} disabled={!city || availableDistricts.length === 0}>
                  <option value="">İlçe seçin</option>
                  {availableDistricts.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="p-neighborhood">Mahalle</Label>
                <select id="p-neighborhood" className={selectClass} value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} disabled={!district || availableNeighborhoods.length === 0}>
                  <option value="">Mahalle seçin</option>
                  {availableNeighborhoods.map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={submitting || analyzing || !title || !category}>
              {submitting ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Yükleniyor...</>
              ) : (
                <><Upload className="mr-2 h-4 w-4" /> Ürünü Yayınla</>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
