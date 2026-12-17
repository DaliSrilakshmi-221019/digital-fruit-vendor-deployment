import React, { useState } from 'react';

interface FruitImageProps {
  src?: string;
  alt: string;
  className?: string;
}

const FALLBACK_SRC = '/assets/fruits/apple.jpg';

export const FruitImage: React.FC<FruitImageProps> = ({ src, alt, className = '' }) => {
  const [imgSrc, setImgSrc] = useState(src || FALLBACK_SRC);

  return (
    <img
      src={imgSrc}
      alt={alt}
      loading="lazy"
      onError={() => {
        if (imgSrc !== FALLBACK_SRC) {
          setImgSrc(FALLBACK_SRC);
        }
      }}
      className={className}
    />
  );
};
