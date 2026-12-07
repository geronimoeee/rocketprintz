// Menampilkan angka dengan format Indonesia: koma untuk pecahan
// dan titik untuk ribuan, misalnya 1.000 atau 20,1.
export const formatNumber = (value: number | string | undefined) =>
  Number(value ?? 0).toLocaleString("id-ID", { maximumFractionDigits: 3 });

// Membaca isian pengguna; koma diperbolehkan sebagai tanda pecahan.
export const parseNumber = (text: string) =>
  Number(text.trim().replace(",", "."));
