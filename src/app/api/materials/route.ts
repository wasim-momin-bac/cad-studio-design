import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/api/auth";
import { getSupabaseServiceClient } from "@/lib/supabase/server-client";

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ materials: [], message: "Missing Supabase server env vars." }, { status: 200 });
  }

  const { data, error } = await supabase.from("materials").select("*").order("name", { ascending: true });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const materials = data.map((material) => ({
    id: material.id,
    name: material.name,
    density: Number(material.density),
    youngModulus: Number(material.tensile_strength),
    yieldStrength: Number(material.tensile_strength),
    thermalConductivity: Number(material.thermal_conductivity),
    costPerKg: Number(material.cost_per_kg),
  }));

  return NextResponse.json({ materials }, { status: 200 });
}

export async function POST(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: "Missing Supabase server env vars." }, { status: 500 });
  }

  const body = (await request.json()) as {
    name: string;
    density: number;
    tensileStrength: number;
    thermalConductivity: number;
    costPerKg: number;
  };

  const { data, error } = await supabase
    .from("materials")
    .insert({
      name: body.name,
      density: body.density,
      tensile_strength: body.tensileStrength,
      thermal_conductivity: body.thermalConductivity,
      cost_per_kg: body.costPerKg,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ material: data }, { status: 201 });
}
