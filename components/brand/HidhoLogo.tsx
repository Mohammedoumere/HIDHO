import React from "react";

interface HidhoLogoProps {
  variant?: "dark" | "light";
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
}

export function HidhoLogo({
  variant = "dark",
  size = "md",
  showTagline = false,
}: HidhoLogoProps) {
  const iconDimensions =
    size === "sm" ? 32 : size === "lg" ? 44 : 38;
  const textColor =
    variant === "light" ? "text-[#FFF8E9]" : "text-[#003B2B]";
  const taglineColor =
    variant === "light" ? "text-[#FFF8E9]/70" : "text-[#003B2B]/70";

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={iconDimensions}
        height={iconDimensions}
        viewBox="0 0 44 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Rounded container */}
        <rect
          width="44"
          height="44"
          rx="12"
          fill={variant === "light" ? "#08BFA8" : "#003B2B"}
          fillOpacity={variant === "light" ? "0.18" : "1"}
        />
        {variant === "light" && (
          <rect
            x="0.75"
            y="0.75"
            width="42.5"
            height="42.5"
            rx="11.25"
            stroke="#08BFA8"
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />
        )}
        {/* Interlocking woven connection arcs representing "HIDHO" (binding/connecting) */}
        <path
          d="M13 15.5C13 13.567 14.567 12 16.5 12H19.5C21.433 12 23 13.567 23 15.5V28.5C23 30.433 21.433 32 19.5 32H16.5C14.567 32 13 30.433 13 28.5V15.5Z"
          stroke="#08BFA8"
          strokeWidth="2.6"
        />
        <path
          d="M21 15.5C21 13.567 22.567 12 24.5 12H27.5C29.433 12 31 13.567 31 15.5V28.5C31 30.433 29.433 32 27.5 32H24.5C22.567 32 21 30.433 21 28.5V15.5Z"
          stroke="#FFBF32"
          strokeWidth="2.6"
        />
        {/* Central binding bridge */}
        <path
          d="M17 22H27"
          stroke="#FFF8E9"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <circle cx="22" cy="22" r="2.2" fill="#FFBF32" />
      </svg>

      <div className="flex flex-col leading-none">
        <span
          className={`font-extrabold tracking-tight ${
            size === "lg" ? "text-2xl" : size === "sm" ? "text-lg" : "text-xl"
          } ${textColor}`}
        >
          HIDHO
        </span>
        {showTagline && (
          <span className={`text-[11px] font-medium tracking-wide mt-0.5 ${taglineColor}`}>
            Connecting People. Across the World.
          </span>
        )}
      </div>
    </div>
  );
}
