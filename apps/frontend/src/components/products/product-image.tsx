'use client';

import { useState } from 'react';
import Image from 'next/image';

const PLACEHOLDER = '/placeholder-product.svg';

interface ProductImageProps {
  src: string | null | undefined;
  alt: string;
}

export default function ProductImage({ src, alt }: ProductImageProps) {
  const [imgSrc, setImgSrc] = useState(src || PLACEHOLDER);

  return (
    <Image
      src={imgSrc}
      alt={alt}
      fill
      className="object-cover transition-transform group-hover:scale-105"
      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
      onError={() => setImgSrc(PLACEHOLDER)}
    />
  );
}
