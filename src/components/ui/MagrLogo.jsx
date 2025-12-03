import React from "react";

export default function MagrLogo({ size = 40, className = "" }) {
  return (
    <img
      src="/magr-logo.png"
      alt="MAGR Masjid logo"
      style={{ width: size, height: size }}
      className={`rounded-xl object-contain ${className}`}
    />
  );
}
