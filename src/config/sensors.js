// Daftar sensor: SATU-SATUNYA tempat untuk menambah/mengganti sensor.
// key   = nama kolom di JSON dari ESP32 (harus sama persis)
// label = tulisan yang tampil di layar
// max   = nilai maksimum gauge, warn = batas status "Tinggi"
export const SENSORS = [
  { key: "mq2",   label: "MQ-2",   color: "#22a447", max: 1000, warn: 700 },
  { key: "mq4",   label: "MQ-4",   color: "#3b82f6", max: 1000, warn: 750 },
  { key: "mq135", label: "MQ-135", color: "#f59e0b", max: 1000, warn: 650 },
  { key: "mq138", label: "MQ-138", color: "#a855f7", max: 1000, warn: 750 },
];

export const TGS_SENSORS = [
  { key: "tgs2600_v", label: "TGS2600", color: "#22a447", max: 6.144, unit: "V" },
  { key: "tgs2602_v", label: "TGS2602", color: "#3b82f6", max: 6.144, unit: "V" },
  { key: "tgs822_v", label: "TGS822", color: "#f59e0b", max: 6.144, unit: "V", optional: true },
];
