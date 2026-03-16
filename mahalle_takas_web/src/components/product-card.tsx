import Link from "next/link";
import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CATEGORY_LABELS, Product } from "@/lib/types";
import { getImageUrl } from "@/lib/api";
import { Package } from "lucide-react";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const imageUrl = getImageUrl(product.image_url);
  const categoryLabel = CATEGORY_LABELS[product.category] || product.category;

  return (
    <Link href={`/urun/${product.id}`}>
      <Card className={`overflow-hidden hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 cursor-pointer h-full ${product.is_swapped ? "opacity-75" : ""}`}>
        <div className="aspect-square relative bg-muted">
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={product.title}
              fill
              className="object-cover"
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
              <Package className="h-12 w-12" />
            </div>
          )}
          {product.is_swapped && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40">
              <span className="bg-black/70 text-white text-xs font-semibold px-2 py-1 rounded-full">
                Takas Edildi
              </span>
            </div>
          )}
        </div>
        <CardContent className="p-3">
          <p className="font-medium text-sm leading-snug line-clamp-2 mb-2">{product.title}</p>
          <div className="flex items-center gap-1 flex-wrap">
            <Badge variant="secondary" className="text-xs">
              {categoryLabel}
            </Badge>
            {product.is_swapped && (
              <Badge variant="outline" className="text-xs text-muted-foreground">
                Takas Edildi
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
