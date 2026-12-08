// Daftar sampel yang diuji. sample_id dikirim oleh ESP32/backend.
export const SAMPLES = {
  S00: { name: "Chamber Kosong", composition: "-" },
  S01: { name: "Temulawak",      composition: "100% Temulawak" },
  S02: { name: "Kunyit",         composition: "100% Kunyit" },
  S03: { name: "Campuran A",     composition: "70% Temulawak, 30% Kunyit" },
  S04: { name: "Campuran D",     composition: "30% Temulawak, 70% Kunyit" },
};

export function sampleInfo(id, samples = SAMPLES) {
  return samples[id] ?? { name: id ?? "-", composition: "-" };
}
