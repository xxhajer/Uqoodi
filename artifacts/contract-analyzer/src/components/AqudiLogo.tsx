import React from "react";

interface AqudiLogoProps {
  variant?: "login" | "default";
  className?: string;
}

// Transparent PNG version of the Aqudi brand logo (black bg removed via ImageMagick)
const LOGO_SRC = `${import.meta.env.BASE_URL}aqudi-logo.png`;

export default function AqudiLogo({ variant = "default", className = "" }: AqudiLogoProps) {
  if (variant === "login") {
    return (
      <div className={`flex flex-col items-center ${className}`}>
        <img
          src={LOGO_SRC}
          alt="عقودي — نظام إدارة العقود"
          style={{ height: "110px", width: "auto", display: "block" }}
        />
      </div>
    );
  }

  // Default: top nav bar — light gray pill so logo is crisp on charcoal header
  return (
    <div
      className={`flex items-center ${className}`}
      style={{
        background: "hsl(220 14% 93%)",
        borderRadius: "10px",
        padding: "5px 20px",
      }}
    >
      <img
        src={LOGO_SRC}
        alt="عقودي"
        style={{ height: "46px", width: "auto", display: "block" }}
      />
    </div>
  );
}
