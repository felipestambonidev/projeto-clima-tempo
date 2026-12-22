export type UnitSystem = "metric" | "imperial";

export interface City {
  id: number;
  name: string;
  country: string;
  countryCode: string;
  region?: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

export interface CurrentWeather {
  time: string;
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  precipitation: number;
  weatherCode: number;
  isDay: boolean;
  cloudCover: number;
  pressure: number;
  windSpeed: number;
  windDirection: number;
  windGusts: number;
}

export interface HourlyPoint {
  time: string;
  temperature: number;
  precipitationProbability: number;
  precipitation: number;
  weatherCode: number;
  isDay: boolean;
}

export interface DailyPoint {
  date: string;
  weatherCode: number;
  temperatureMax: number;
  temperatureMin: number;
  precipitationSum: number;
  precipitationProbability: number;
  uvIndexMax: number;
  windSpeedMax: number;
  sunrise: string;
  sunset: string;
}

export interface Forecast {
  latitude: number;
  longitude: number;
  timezone: string;
  units: UnitSystem;
  current: CurrentWeather;
  hourly: HourlyPoint[];
  daily: DailyPoint[];
}

export interface CitySnapshot {
  city: FeaturedCity;
  temperature: number;
  weatherCode: number;
  isDay: boolean;
}

export interface UserLocation {
  place: {
    name: string;
    region?: string;
    country?: string;
    latitude: number;
    longitude: number;
  };
  temperature: number;
  weatherCode: number;
  isDay: boolean;
}

export interface FeaturedCity {
  name: string;
  country: string;
  latitude: number;
  longitude: number;
}
