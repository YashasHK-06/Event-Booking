import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export const CITIES = ["Bengaluru", "Mumbai", "Delhi", "Chennai"] as const;
const COORDS: Record<string, [number, number]> = {
  Bengaluru: [12.97, 77.59], Mumbai: [19.08, 72.88], Delhi: [28.61, 77.21], Chennai: [13.08, 80.27],
};
const KEY = "eventora.city";

type CityState = { city: string; setCity: (c: string) => void; locate: () => Promise<string> };
const Ctx = createContext<CityState | null>(null);

export function nearestCity(lat: number, lon: number): string {
  let best = "Bengaluru";
  let bestD = Infinity;
  for (const [name, [a, b]] of Object.entries(COORDS)) {
    const d = (a - lat) ** 2 + (b - lon) ** 2;
    if (d < bestD) { bestD = d; best = name; }
  }
  return best;
}

export function CityProvider({ children }: { children: ReactNode }) {
  const [city, setCityState] = useState("Bengaluru");
  useEffect(() => {
    const saved = window.localStorage.getItem(KEY);
    if (saved && (CITIES as readonly string[]).includes(saved)) setCityState(saved);
  }, []);
  const setCity = (c: string) => {
    setCityState(c);
    window.localStorage.setItem(KEY, c);
  };
  // Geolocation is opt-in: only called from an explicit button press.
  const locate = () =>
    new Promise<string>((resolve, reject) => {
      if (!("geolocation" in navigator)) return reject(new Error("Location is not available in this browser"));
      navigator.geolocation.getCurrentPosition(
        (p) => { const c = nearestCity(p.coords.latitude, p.coords.longitude); setCity(c); resolve(c); },
        () => reject(new Error("Location permission denied — pick a city instead")),
        { timeout: 8000 },
      );
    });
  return <Ctx.Provider value={{ city, setCity, locate }}>{children}</Ctx.Provider>;
}
export function useCity() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useCity outside CityProvider");
  return v;
}