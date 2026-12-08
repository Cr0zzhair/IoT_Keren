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
      .select("id, finished_at, sample_id, repetition, status, source, label, confidence")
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
      .select(`*, measurements!inner(sample_id, repetition, status, label, confidence, source)`,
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
  const { sample_id, repetition, source } = req.body || {};

  // Validasi data pengukuran
  if (
    typeof sample_id !== "string" ||
    !sample_id.trim() ||
    !Number.isInteger(repetition) ||
    repetition < 1 ||
    repetition > 5 ||
    !["real", "simulation"].includes(source)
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
      status: "mengukur"
    })
    .select()
    .single();

  if (error) {
    console.error(error.message);

    return res.status(error.code === "23503" ? 400 : 500).json({
      error: "Gagal membuat sesi pengukuran"
    });
  }

  console.log("Measurement dibuat:", data.id);

  res.status(201).json(data);
});

// ==========================================
// 8. RECEIVE AND STORE SENSOR READINGS
// ==========================================

app.post("/api/readings", async (req, res) => {
  const {
    measurement_id,
    elapsed_time_sec,
    mq2,
    mq4,
    mq135,
    mq138,
    temperature_c,
    humidity_pct
  } = req.body || {};

  const sensorValues = [mq2, mq4, mq135, mq138];

  // Validasi data sensor
  if (
    !Number.isSafeInteger(measurement_id) ||
    measurement_id < 1 ||
    !Number.isInteger(elapsed_time_sec) ||
    elapsed_time_sec < 0 ||
    elapsed_time_sec > 59 ||
    !sensorValues.every(
      (v) =>
        Number.isInteger(v) &&
        v >= 0 &&
        v <= 2147483647
    ) ||
    (
      temperature_c != null &&
      !Number.isFinite(temperature_c)
    ) ||
    (
      humidity_pct != null &&
      (
        !Number.isFinite(humidity_pct) ||
        humidity_pct < 0 ||
        humidity_pct > 100
      )
    )
  ) {
    return res.status(400).json({
      error: "Data sensor tidak valid"
    });
  }

  // Memeriksa sesi pengukuran
  const { data: measurement, error: measurementError } =
    await supabase
      .from("measurements")
      .select(
        "id, status, sample_id, repetition, label, confidence, source"
      )
      .eq("id", measurement_id)
      .maybeSingle();

  if (measurementError) {
    console.error(measurementError.message);

    return res.status(500).json({
      error: "Gagal memeriksa sesi"
    });
  }

  if (!measurement || measurement.status !== "mengukur") {
    return res.status(400).json({
      error: "Sesi pengukuran tidak aktif"
    });
  }

  // Menyimpan data sensor ke Supabase
  const { data, error } = await supabase
    .from("readings")
    .insert({
      measurement_id,
      elapsed_time_sec,
      mq2,
      mq4,
      mq135,
      mq138,
      temperature_c,
      humidity_pct
    })
    .select()
    .single();

  if (error) {
    console.error(error.message);

    return res.status(error.code === "23505" ? 409 : 500).json({
      error: "Gagal menyimpan data sensor"
    });
  }

  console.log("Reading tersimpan:", data.id);

  // ==========================================
  // 9. AUTOMATIC MEASUREMENT COMPLETION
  // ==========================================

  let status = measurement.status;

  // Menghitung jumlah data dalam satu sesi
  const { count, error: countError } = await supabase
    .from("readings")
    .select("id", { count: "exact", head: true })
    .eq("measurement_id", measurement_id);

  if (countError) {
    console.error(
      "Gagal menghitung data:",
      countError.message
    );
  }

  // Menyelesaikan sesi ketika 60 data tersimpan
  if (!countError && count === 60) {
    const { error: finishError } = await supabase
      .from("measurements")
      .update({
        status: "selesai",
        finished_at: new Date().toISOString()
      })
      .eq("id", measurement_id)
      .eq("status", "mengukur");

    if (!finishError) {
      status = "selesai";

      console.log(
        "Pengukuran selesai:",
        measurement_id
      );
    } else {
      console.error(
        "Gagal menyelesaikan pengukuran:",
        finishError.message
      );
    }
  }

  // ==========================================
  // 10. SEND REALTIME DATA TO FRONTEND
  // ==========================================

  io.emit("reading", {
    ...data,
    sample_id: measurement.sample_id,
    repetition: measurement.repetition,
    status,
    label: measurement.label,
    confidence: measurement.confidence,
    source: measurement.source
  });

  console.log("Reading dikirim ke frontend:", data.id);

  res.status(201).json({
    ...data,
    status
  });
});

// ==========================================
// 11. START SERVER
// ==========================================

// EXPORT CSV
require("./exportCsv")(app, supabase);

// START SERVER
server.listen(PORT, "127.0.0.1", () => {
  console.log("======================================");
  console.log("HERBAL SENSE BACKEND");
  console.log(`Server: http://localhost:${PORT}`);
  console.log("Socket.IO: Active");
  console.log("======================================");
});
