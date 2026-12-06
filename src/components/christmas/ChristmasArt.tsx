import type { CSSProperties, ReactNode } from "react";
import skin67Image from "@/assets/skin-67.png";

const assetModules = import.meta.glob<{ url: string }>("../../assets/christmas/*.asset.json", {
  eager: true,
  import: "default",
});

const assets = Object.fromEntries(
  Object.entries(assetModules).map(([path, asset]) => [
    path.split("/").pop()?.replace(".asset.json", "") ?? path,
    asset.url,
  ]),
);

const hash = (value: string): number => {
  let result = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    result ^= value.charCodeAt(index);
    result = Math.imul(result, 16777619);
  }
  return Math.abs(result);
};

const skinUrl = (skinId: string): string => {
  const match = /^all-skin-(\d+)$/.exec(skinId);
  const number = match ? Number(match[1]) : (hash(skinId) % 499) + 1;
  return assets[`all-skin-${number}.svg`] ?? assets["all-skin-1.svg"];
};

interface ChristmasSkinArtProps {
  skinId: string;
  alt: string;
  className?: string;
  imageClassName?: string;
  special67?: boolean;
  eager?: boolean;
}

export const ChristmasSkinArt = ({
  skinId,
  alt,
  className = "",
  imageClassName = "",
  special67 = false,
  eager = false,
}: ChristmasSkinArtProps) => (
  <div className={`christmas-art-frame ${className}`}>
    {!special67 && <img src={assets["all-skin-67.svg"]} alt="" className="absolute inset-0 opacity-45" aria-hidden="true" />}
    <img
      src={special67 ? skin67Image : skinUrl(skinId)}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={special67 ? `relative object-contain p-[8%] ${imageClassName}` : imageClassName}
    />
  </div>
);

const collectibleIds: Record<string, string> = {
  tree: "all-skin-1",
  ornament: "all-skin-20",
  lights: "all-skin-25",
  gift: "all-skin-5",
  candy: "all-skin-21",
  snowflake: "all-skin-6",
};

export const ChristmasCollectibleArt = ({ type, label, className = "" }: { type: string; label: string; className?: string }) => (
  <ChristmasSkinArt skinId={collectibleIds[type] ?? `collectible-${type}`} alt={label} className={className} />
);

interface ChristmasSceneProps {
  variant: "village" | "house";
  className?: string;
  children?: ReactNode;
}

export const ChristmasScene = ({ variant, className = "", children }: ChristmasSceneProps) => (
  <div className={`christmas-scene ${className}`}>
    <img
      className="christmas-scene-background"
      src={assets[variant === "village" ? "winter-village.svg" : "winter-house.svg"]}
      alt={variant === "village" ? "כפר חורפי מואר" : "סלון חג חם ומואר"}
      loading="lazy"
      decoding="async"
    />
    <div className="christmas-fog bottom-[8%] left-[4%]" aria-hidden="true" />
    {children}
  </div>
);

export const ChristmasSnow = ({ count = 28 }: { count?: number }) => (
  <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
    {Array.from({ length: count }, (_, index) => {
      const size = 2 + (index % 4);
      const style: CSSProperties = {
        left: `${(index * 37) % 100}%`,
        width: `${size}px`,
        height: `${size}px`,
        opacity: 0.35 + (index % 5) * 0.12,
        animationDuration: `${12 + (index % 8)}s`,
        animationDelay: `-${index * 0.73}s`,
      };
      return <span key={index} className="christmas-snowflake" style={style} />;
    })}
  </div>
);

export const ChristmasLights = ({ count = 18 }: { count?: number }) => (
  <div className="flex items-center justify-around gap-2" aria-hidden="true">
    {Array.from({ length: count }, (_, index) => (
      <span key={index} className="christmas-light" style={{ animationDelay: `${(index % 7) * 0.35}s` }} />
    ))}
  </div>
);

export const winterLogoUrl = assets["schooltrade-winter-logo.svg"];
