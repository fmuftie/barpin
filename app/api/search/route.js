import { readEmployeeCache } from "@/lib/blob-cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ID_PATTERN = /^[a-zA-Z0-9-]{1,30}$/;

// Best-effort limiter per serverless instance.
// Untuk proteksi lintas-instance, aktifkan Vercel Firewall rate limiting.
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 30;
const requests = new Map();

function isRateLimited(ip) {
  const now = Date.now();
  const current = requests.get(ip);

  if (!current || now - current.startedAt >= WINDOW_MS) {
    requests.set(ip, { startedAt: now, count: 1 });
    return false;
  }

  current.count += 1;
  return current.count > MAX_REQUESTS;
}

export async function POST(request) {
  try {
    const body = await request.json();

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      Object.keys(body).length !== 1 ||
      typeof body.id !== "string"
    ) {
      return Response.json(
        { success: false, message: "Parameter pencarian tidak valid." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const id = body.id.trim();
    if (!ID_PATTERN.test(id)) {
      return Response.json(
        { success: false, message: "Format Nomor ID tidak valid." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    // Vercel memasok x-forwarded-for. Gunakan konfigurasi firewall
    // untuk rate limit produksi lintas serverless instance.
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    if (isRateLimited(ip)) {
      return Response.json(
        { success: false, message: "Terlalu banyak pencarian. Coba lagi dalam satu menit." },
        { status: 429, headers: { "Cache-Control": "no-store" } }
      );
    }

    const snapshot = await readEmployeeCache();

    if (!snapshot?.data || typeof snapshot.data !== "object") {
      return Response.json(
        { success: false, message: "Data belum tersedia. Silakan coba kembali nanti." },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }

    const result = snapshot.data[id];

    if (!result) {
      return Response.json(
        { success: false, message: "Nomor ID tidak ditemukan." },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      );
    }

    return Response.json(
      {
        success: true,
        data: result,
        updatedAt: snapshot.updatedAt,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Search failed:", error);
    return Response.json(
      { success: false, message: "Terjadi kesalahan pada server." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
