/** Sem texto livre nem foto, de propósito: não há o que moderar. */
export interface Report {
  id: string;
  latitude: number;
  longitude: number;
  passable: boolean;
  createdAt: string;
}
