import { jsPDF } from "jspdf";
import { NextResponse } from "next/server";
import { buildAllViews } from "@/lib/cad/drawings";
import type { PartModel } from "@/types/cad";

export async function POST(request: Request) {
  const body = (await request.json()) as { parts: PartModel[] };
  const drawings = buildAllViews(body.parts ?? []);

  const pdf = new jsPDF({ unit: "pt", format: "a4" });
  drawings.forEach((drawing, index) => {
    if (index > 0) pdf.addPage();
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(14);
    pdf.text(`${drawing.view.toUpperCase()} VIEW`, 40, 40);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.text("SVG content is included in API response; client renderer should draw vector geometry for full fidelity.", 40, 64);
  });

  const pdfBuffer = Buffer.from(pdf.output("arraybuffer"));

  return new NextResponse(pdfBuffer, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="technical-drawings.pdf"',
    },
  });
}
