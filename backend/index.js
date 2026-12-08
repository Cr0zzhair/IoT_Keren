require("dotenv").config();

const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");
const { createClient } = require("@supabase/supabase-js");

// ==========================================
// 1. SERVER CONFIGURATION
// ==========================================

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || "127.0.0.1";

app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

// ==========================================
// 2. SOCKET.IO CONFIGURATION
// ==========================================

const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"]
  }
});

io.on("connection", (socket) => {
  console.log("Frontend terhubung:", socket.id);

  socket.on("disconnect", () => {
    console.log("Frontend terputus:", socket.id);
  });
});

// ==========================================
// 3. SUPABASE CONNECTION
// ==========================================

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  }
);

const { createBridge } = require("./usbSerial");
const usb = createBridge({
  io, supabase,
  async saveReading(payload) {
    const response = await fetch(`http://127.0.0.1:${PORT}/api/readings`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload), signal: AbortSignal.timeout(10000),
    });
    const result = await response.json();
    if (!response.ok) throw Object.assign(new Error(result.error), { status: response.status });
    return result;
  },
});
io.on("connection", (socket) => usb.sendSnapshot(socket));
app.get("/api/usb/status", (req, res) => res.json(usb.getStatus()));
app.post("/api/usb/pause", (req, res) => {
  if (typeof req.body?.paused !== "boolean") return res.status(400).json({ error: "Status jeda USB tidak valid" });
  if (usb.isRecording()) return res.status(409).json({ error: "Batalkan sesi pengukuran sebelum melepas port USB" });
  usb.setPaused(req.body.paused);
  res.json(usb.getStatus());
});
app.post("/api/usb/port", (req, res) => {
  const port = req.body?.port || "";
  if (usb.isRecording()) return res.status(409).json({ error: "Pengukuran USB masih berjalan" });
  if (typeof port !== "string" || (port && !usb.getStatus().ports.some((item) => item.port === port))) {
    return res.status(400).json({ error: "Port USB tidak tersedia" });
  }
  usb.setPort(port);
  res.json(usb.getStatus());
});
app.post("/api/measurements/:id/cancel", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ error: "ID sesi tidak valid" });
  const { data, error } = await supabase.from("measurements")
    .update({ status: "batal", finished_at: new Date().toISOString() })
    .eq("id", id).eq("status", "mengukur").eq("source", "real").eq("sensor_type", "tgs")
    .select().maybeSingle();
  if (error) return res.status(500).json({ error: "Gagal membatalkan sesi" });
  if (!data) return res.status(409).json({ error: "Sesi sudah berakhir" });
  usb.detachMeasurement(id);
  res.json(data);
});
process.once("exit", () => usb.stop());

// ==========================================
// 4. SERVER STATUS
// ==========================================

app.get("/", (req, res) => {
  res.json({
    message: "Herbal Sense Backend",
    status: "running"
  });
});

// ==========================================
// 5. GET MASTER SAMPLES
// ==========================================

app.get("/api/samples", async (req, res) => {
  const { data, error } = await supabase
    .from("samples")
    .select("*")
    .order("sample_id");

  if (error) {
    console.error(error.message);

    return res.status(500).json({
      error: "Gagal mengambil data sampel"
    });
  }

  res.json(data);
});

// ==========================================
// 6. GET MEASUREMENT HISTORY
// ==========================================

app.get("/api/history", async (req, res) => {
  const source = req.query.source || "real";
  if (!["real", "simulation"].includes(source)) {
    return res.status(400).json({ error: "Source tidak valid" });
  }

  const data = [];
  const pageSize = 500;
  for (let offset = 0; ; offset += pageSize) {
    let query = supabase
      .from("measurements")
      .select("id, finished_at, sample_id, repetition, status, source, sensor_type, label, confidence")
      .eq("status", "selesai")
      .eq("source", source)
      .order("finished_at", { ascending: false })
      .order("id", { ascending: false })
      .range(offset, offset + pageSize - 1);

    // Pertahankan perilaku API lama untuk pemanggil tanpa parameter ini.
    if (req.query.include_unclassified !== "true") {
      query = query.not("label", "is", null);
    }
    const { data: page, error } = await query;
    if (error) {
      console.error(error.message);
      return res.status(500).json({ error: "Gagal mengambil riwayat pengujian" });
    }
    data.push(...page);
    if (page.length < pageSize) break;
  }

  const history = data.map((item) => ({
    ...item,
    timestamp: item.finished_at,
  }));

  res.json(history);
});

// Data tersimpan untuk memulihkan grafik dan jumlah data saat halaman dibuka.
app.get("/api/readings", async (req, res) => {
  const source = req.query.source || "real";
  const limit = Number(req.query.limit || 3600);
  if (!["real", "simulation"].includes(source) ||
      !Number.isInteger(limit) || limit < 1 || limit > 3600) {
    return res.status(400).json({ error: "Parameter data sensor tidak valid" });
  }

  const readings = [];
  const pageSize = 500;
  let total = 0;
  let beforeId;
  while (readings.length < limit) {
    let query = supabase.from("readings")
      .select(`*, measurements!inner(sample_id, repetition, status, label, confidence, source, sensor_type)`,
        { count: "exact" })
      .eq("measurements.source", source)
      .order("id", { ascending: false })
      .limit(Math.min(pageSize, limit - readings.length));
    if (beforeId != null) query = query.lt("id", beforeId);
    const { data, count, error } = await query;
    if (error) {
      console.error(error.message);
      return res.status(500).json({ error: "Gagal mengambil data sensor" });
    }
    if (beforeId == null) total = count;
    readings.push(...data.map(({ measurements, ...reading }) => ({ ...reading, ...measurements })));
    if (data.length < pageSize) break;
    beforeId = data[data.length - 1].id;
  }

  res.json({ total, readings: readings.reverse() });
});

// ==========================================
// 7. CREATE MEASUREMENT SESSION
// ==========================================

app.post("/api/measurements", async (req, res) => {
  const { sample_id, repetition, source, sensor_type = "mq" } = req.body || {};
  if (req.body?.transport === "usb" && !usb.canRecord()) {
    return res.status(409).json({ error: "Sambungkan ESP32 dan gunakan data serial dengan interval 1 detik untuk pengukuran" });
  }

  // Validasi data pengukuran
  if (
    typeof sample_id !== "string" ||
    !sample_id.trim() ||
    !Number.isInteger(repetition) ||
    repetition < 1 ||
    repetition > 5 ||
    !["real", "simulation"].includes(source) ||
    !["mq", "tgs"].includes(sensor_type) ||
    (req.body?.transport === "usb" && (source !== "real" || sensor_type !== "tgs"))
  ) {
    return res.status(400).json({
      error: "Data pengukuran tidak valid"
    });
  }

  // Simpan sesi pengukuran
  const { data, error } = await supabase
    .from("measurements")
    .insert({
      sample_id,
      repetition,
      source,
      sensor_type,
      status: "mengukur"
    })
    .select()
    .single();

  if (error) {
    console.error(error.message);

    return res.status(error.code === "23503" ? 400 : error.code === "23505" ? 409 : 500).json({
      error: error.code === "23505" ? "Masih ada sesi TGS yang sedang mengukur" : "Gagal membuat sesi pengukuran"
    });
  }

  console.log("Measurement dibuat:", data.id);
  if (req.body?.transport === "usb") usb.beginMeasurement(data);

  res.status(201).json(data);
});

// ==========================================
// 8. RECEIVE AND STORE SENSOR READINGS
// ==========================================

require("./readingsApi")(app, supabase, io);

// ==========================================
// 11. START SERVER
// ==========================================

// EXPORT CSV
require("./exportCsv")(app, supabase);

// START SERVER
server.listen(PORT, HOST, () => {
  usb.start();
  console.log("======================================");
  console.log("HERBAL SENSE BACKEND");
  console.log(`Server: http://localhost:${PORT}`);
  console.log(`Listen: ${HOST}:${PORT}`);
  console.log("Socket.IO: Active");
  console.log("======================================");
});
