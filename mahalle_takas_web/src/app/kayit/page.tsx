"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeftRight, Loader2 } from "lucide-react";
import { TURKEY_CITIES, CITY_DISTRICTS_MAP, DISTRICT_NEIGHBORHOODS } from "@/lib/locations";

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const availableDistricts = city ? (CITY_DISTRICTS_MAP[city] || []) : [];
  const availableNeighborhoods = district ? (DISTRICT_NEIGHBORHOODS[district] || []) : [];

  const handleCityChange = (val: string) => {
    setCity(val);
    setDistrict("");
    setNeighborhood("");
  };

  const handleDistrictChange = (val: string) => {
    setDistrict(val);
    setNeighborhood("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("Şifreler eşleşmiyor.");
      return;
    }
    if (password.length < 6) {
      setError("Şifre en az 6 karakter olmalıdır.");
      return;
    }
    if (!firstName.trim() || !lastName.trim()) {
      setError("Ad ve soyad zorunludur.");
      return;
    }
    setLoading(true);
    try {
      await register(email, password, {
        first_name: firstName || undefined,
        last_name: lastName || undefined,
        city: city || undefined,
        district: district || undefined,
        neighborhood: neighborhood || undefined,
      });
      router.push("/");
    } catch (err: any) {
      setError(err.message || "Kayıt olunamadı. Lütfen tekrar deneyin.");
    } finally {
      setLoading(false);
    }
  };

  const selectClass = "w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:opacity-50";

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-8">
      <Card className="w-full max-w-lg">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-2">
            <div className="rounded-full bg-primary/10 p-3">
              <ArrowLeftRight className="h-6 w-6 text-primary" />
            </div>
          </div>
          <CardTitle className="text-2xl">Kayıt Ol</CardTitle>
          <CardDescription>Yeni bir MahalleTakas hesabı oluşturun</CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            {error && (
              <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                {error}
              </div>
            )}

            {/* Name */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="first-name">Ad <span className="text-destructive">*</span></Label>
                <Input
                  id="first-name"
                  placeholder="Ahmet"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="last-name">Soyad <span className="text-destructive">*</span></Label>
                <Input
                  id="last-name"
                  placeholder="Yılmaz"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Email */}
            <div className="space-y-2">
              <Label htmlFor="email">E-posta <span className="text-destructive">*</span></Label>
              <Input
                id="email"
                type="email"
                placeholder="ornek@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            {/* Password */}
            <div className="space-y-2">
              <Label htmlFor="password">Şifre <span className="text-destructive">*</span></Label>
              <Input
                id="password"
                type="password"
                placeholder="En az 6 karakter"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">Şifre Tekrar <span className="text-destructive">*</span></Label>
              <Input
                id="confirm-password"
                type="password"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            {/* Location */}
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-medium text-slate-700">📍 Konum (isteğe bağlı)</p>
              <div className="space-y-2">
                <Label htmlFor="city">Şehir</Label>
                <select
                  id="city"
                  className={selectClass}
                  value={city}
                  onChange={(e) => handleCityChange(e.target.value)}
                >
                  <option value="">Şehir seçin</option>
                  {TURKEY_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="district">İlçe</Label>
                <select
                  id="district"
                  className={selectClass}
                  value={district}
                  onChange={(e) => handleDistrictChange(e.target.value)}
                  disabled={!city || availableDistricts.length === 0}
                >
                  <option value="">İlçe seçin</option>
                  {availableDistricts.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="neighborhood">Mahalle</Label>
                <select
                  id="neighborhood"
                  className={selectClass}
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  disabled={!district || availableNeighborhoods.length === 0}
                >
                  <option value="">Mahalle seçin</option>
                  {availableNeighborhoods.map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-3">
            <Button type="submit" className="w-full" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Kayıt Ol
            </Button>
            <p className="text-sm text-muted-foreground text-center">
              Zaten hesabınız var mı?{" "}
              <Link href="/giris" className="text-primary hover:underline font-medium">
                Giriş Yap
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
