export type WeatherIconName =
  | "sun"
  | "moon"
  | "cloud-sun"
  | "cloud-moon"
  | "cloud"
  | "cloud-fog"
  | "cloud-drizzle"
  | "cloud-rain"
  | "cloud-rain-wind"
  | "cloud-snow"
  | "snowflake"
  | "cloud-lightning";

export interface WeatherCondition {
  label: string;
  icon: WeatherIconName;
}

// Códigos WMO: https://open-meteo.com/en/docs#weathervariables
export function getCondition(code: number, isDay = true): WeatherCondition {
  switch (code) {
    case 0:
      return { label: "Céu limpo", icon: isDay ? "sun" : "moon" };
    case 1:
      return { label: "Poucas nuvens", icon: isDay ? "cloud-sun" : "cloud-moon" };
    case 2:
      return { label: "Parcialmente nublado", icon: isDay ? "cloud-sun" : "cloud-moon" };
    case 3:
      return { label: "Nublado", icon: "cloud" };
    case 45:
    case 48:
      return { label: "Neblina", icon: "cloud-fog" };
    case 51:
    case 53:
    case 55:
      return { label: "Garoa", icon: "cloud-drizzle" };
    case 56:
    case 57:
      return { label: "Garoa congelante", icon: "cloud-drizzle" };
    case 61:
      return { label: "Chuva fraca", icon: "cloud-rain" };
    case 63:
      return { label: "Chuva", icon: "cloud-rain" };
    case 65:
      return { label: "Chuva forte", icon: "cloud-rain-wind" };
    case 66:
    case 67:
      return { label: "Chuva congelante", icon: "cloud-rain" };
    case 71:
      return { label: "Neve fraca", icon: "cloud-snow" };
    case 73:
      return { label: "Neve", icon: "cloud-snow" };
    case 75:
      return { label: "Neve forte", icon: "snowflake" };
    case 77:
      return { label: "Grãos de neve", icon: "snowflake" };
    case 80:
      return { label: "Pancadas de chuva fracas", icon: "cloud-rain" };
    case 81:
      return { label: "Pancadas de chuva", icon: "cloud-rain" };
    case 82:
      return { label: "Pancadas de chuva fortes", icon: "cloud-rain-wind" };
    case 85:
    case 86:
      return { label: "Pancadas de neve", icon: "cloud-snow" };
    case 95:
      return { label: "Trovoadas", icon: "cloud-lightning" };
    case 96:
    case 99:
      return { label: "Trovoadas com granizo", icon: "cloud-lightning" };
    default:
      return { label: "Condição desconhecida", icon: "cloud" };
  }
}

