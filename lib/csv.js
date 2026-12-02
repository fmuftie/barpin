import { parse } from "csv-parse/sync";

const ID_PATTERN = /^[a-zA-Z0-9-]{1,30}$/;

export function parseEmployeeCsv(csvText) {
  const rows = parse(csvText, {
    bom: true,
    skip_empty_lines: true,
    relax_column_count: false,
    trim: true,
  });

  if (rows.length < 2) {
    throw new Error("CSV tidak berisi data pegawai.");
  }

  const header = rows[0].map((value) =>
    String(value ?? "").trim().toLowerCase()
  );

  const expected = ["nomor id", "nama", "gender", "departemen"];
  if (expected.some((column, index) => header[index] !== column) || header.length !== 4) {
    throw new Error(
      "Header CSV harus berurutan: Nomor ID, Nama, Gender, Departemen."
    );
  }

  const data = Object.create(null);

  for (const row of rows.slice(1)) {
    if (row.length !== 4) {
      throw new Error("Ada baris CSV yang jumlah kolomnya bukan empat.");
    }

    const [rawId, rawNama, rawGender, rawDepartemen] = row;
    const id = String(rawId ?? "").trim();

    if (!id) continue;
    if (!ID_PATTERN.test(id)) {
      throw new Error(`Format Nomor ID tidak valid: ${id}`);
    }
    if (Object.hasOwn(data, id)) {
      throw new Error(`Nomor ID duplikat ditemukan: ${id}`);
    }

    data[id] = {
      nomorId: id,
      nama: String(rawNama ?? "").trim(),
      gender: String(rawGender ?? "").trim(),
      departemen: String(rawDepartemen ?? "").trim(),
    };
  }

  return data;
}
