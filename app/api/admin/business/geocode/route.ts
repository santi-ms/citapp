import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";

export const dynamic = "force-dynamic";

// POST /api/admin/business/geocode → convierte dirección a coordenadas usando Nominatim
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { address } = await req.json();
  if (!address?.trim()) return NextResponse.json({ error: "Dirección requerida" }, { status: 400 });

  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(address)}&format=json&limit=1&addressdetails=1`;

  const res = await fetch(url, {
    headers: {
      "User-Agent": "Appreservas/1.0 (reservas app)",
      "Accept-Language": "es",
    },
  });

  if (!res.ok) return NextResponse.json({ error: "Error al consultar el servicio de mapas" }, { status: 502 });

  const data = await res.json();
  if (!data.length) return NextResponse.json({ error: "No se encontró esa dirección. Intentá ser más específico." }, { status: 404 });

  return NextResponse.json({ lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon), display: data[0].display_name });
}
