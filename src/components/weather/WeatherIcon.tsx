import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudRainWind,
  CloudSnow,
  CloudSun,
  Moon,
  Snowflake,
  Sun,
  type LucideIcon,
} from "lucide-react";
import type { WeatherIconName } from "@/lib/weather";

const ICONS: Record<WeatherIconName, LucideIcon> = {
  sun: Sun,
  moon: Moon,
  "cloud-sun": CloudSun,
  "cloud-moon": CloudMoon,
  cloud: Cloud,
  "cloud-fog": CloudFog,
  "cloud-drizzle": CloudDrizzle,
  "cloud-rain": CloudRain,
  "cloud-rain-wind": CloudRainWind,
  "cloud-snow": CloudSnow,
  snowflake: Snowflake,
  "cloud-lightning": CloudLightning,
};

const TONES: Record<WeatherIconName, string> = {
  sun: "text-amber-200 drop-shadow-[0_0_14px_rgb(253_224_71/0.6)]",
  moon: "text-indigo-100 drop-shadow-[0_0_12px_rgb(199_210_254/0.5)]",
  "cloud-sun": "text-amber-100 drop-shadow-[0_0_12px_rgb(253_224_71/0.4)]",
  "cloud-moon": "text-indigo-100",
  cloud: "text-white",
  "cloud-fog": "text-slate-100",
  "cloud-drizzle": "text-cyan-100",
  "cloud-rain": "text-cyan-100",
  "cloud-rain-wind": "text-cyan-100",
  "cloud-snow": "text-sky-50",
  snowflake: "text-sky-50 drop-shadow-[0_0_12px_rgb(224_242_254/0.6)]",
  "cloud-lightning": "text-yellow-200 drop-shadow-[0_0_14px_rgb(250_204_21/0.5)]",
};

interface WeatherIconProps {
  name: WeatherIconName;
  className?: string;
}

export function WeatherIcon({ name, className = "" }: WeatherIconProps) {
  const Icon = ICONS[name];
  return <Icon className={`${TONES[name]} ${className}`} strokeWidth={1.4} aria-hidden="true" />;
}
