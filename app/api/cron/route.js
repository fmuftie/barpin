import { parseEmployeeCsv } from "@/lib/csv";
import { writeEmployeeCache } from "@/lib/blob-cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request) {
  const authHeader = request.headers.get("authorization");

  if (!process.env.CRON_SECRET ||
      authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return Response.json(
      { success: false, message: "Unauthorized" },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    if (!process.env.GOOGLE_SHEET_CSV_URL) {
      throw new Error("GOOGLE_SHEET_CSV_URL belum dikonfigurasi.");
    }

    const response = await fetch(process.env.GOOGLE_SHEET_CSV_URL, {
      cache: "no-store",
      signal: AbortSignal.timeout(25000),
      headers: { Accept: "text/csv,text/plain;q=0.9,*/*;q=0.8" },
    });

    if (!response.ok) {
      throw new Error(`Google Sheets CSV mengembalikan HTTP ${response.status}.`);
    }

    const csvText = await response.text();
    const data = parseEmployeeCsv(csvText);
    const totalData = Object.keys(data).length;

    if (totalData === 0) {
      throw new Error("Data kosong; cache lama tidak akan ditimpa.");
    }

    const updatedAt = new Date().toISOString();
    const snapshot = {
      schemaVersion: 1,
      updatedAt,
      totalData,
      data,
    };

    const blob = await writeEmployeeCache(snapshot);

    return Response.json(
      {
        success: true,
        totalData,
        updatedAt,
        storage: "private-vercel-blob",
        pathname: blob.pathname,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    // Tidak menghapus cache lama jika proses sinkronisasi gagal.
    console.error("Cron sync failed:", error);
    return Response.json(
      { success: false, message: "Sinkronisasi gagal. Cache sebelumnya dipertahankan." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
