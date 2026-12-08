module.exports = function registerReadingsApi(app, supabase, io) {
  // ESP32 mengambil sesi TGS yang dimulai dari dashboard.
  app.get("/api/measurements/active", async (req, res) => {
    const { data: measurement, error } = await supabase.from("measurements")
      .select("*").eq("source", "real").eq("sensor_type", "tgs")
      .eq("status", "mengukur").maybeSingle();
    if (error) return res.status(500).json({ error: "Gagal mengambil sesi aktif" });
    if (!measurement) return res.json({ measurement: null, next_elapsed_time_sec: 0 });
    const { data, error: readingError } = await supabase.from("readings")
      .select("elapsed_time_sec").eq("measurement_id", measurement.id)
      .order("elapsed_time_sec", { ascending: false }).limit(1);
    if (readingError) return res.status(500).json({ error: "Gagal memeriksa pembacaan terakhir" });
    res.json({ measurement, next_elapsed_time_sec: data.length ? data[0].elapsed_time_sec + 1 : 0 });
  });

  app.post("/api/readings", async (req, res) => {
    const input = req.body || {};
    const sensorType = input.sensor_type || "mq";
    const mqKeys = ["mq2", "mq4", "mq135", "mq138"];
    const tgsKeys = ["tgs2600_v", "tgs2602_v", "tgs822_v"];
    const optionalKeys = ["temperature_c", "humidity_pct", "pressure_hpa", "uptime_ms"];
    const validMq = mqKeys.every((key) => Number.isInteger(input[key]) && input[key] >= 0 && input[key] <= 2147483647);
    const validTgs = ["tgs2600_v", "tgs2602_v"].every((key) => Number.isFinite(input[key])) &&
      tgsKeys.every((key) => input[key] == null || (Number.isFinite(input[key]) && Math.abs(input[key]) <= 6.144));
    const invalid = !Number.isSafeInteger(input.measurement_id) || input.measurement_id < 1 ||
      !Number.isInteger(input.elapsed_time_sec) || input.elapsed_time_sec < 0 || input.elapsed_time_sec > 59 ||
      !["mq", "tgs"].includes(sensorType) ||
      (sensorType === "mq" ? !validMq : !validTgs) ||
      optionalKeys.some((key) => input[key] != null && !Number.isFinite(input[key])) ||
      (input.humidity_pct != null && (input.humidity_pct < 0 || input.humidity_pct > 100)) ||
      (input.pressure_hpa != null && input.pressure_hpa <= 0) ||
      (input.uptime_ms != null && (!Number.isSafeInteger(input.uptime_ms) || input.uptime_ms < 0)) ||
      (input.timestamp != null && (typeof input.timestamp !== "string" ||
        !/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(input.timestamp) || !Number.isFinite(Date.parse(input.timestamp))));
    if (invalid) return res.status(400).json({ error: "Data sensor tidak valid" });

    const payload = {
      measurement_id: input.measurement_id, elapsed_time_sec: input.elapsed_time_sec,
      sensor_type: sensorType,
    };
    for (const key of [...mqKeys, ...tgsKeys, ...optionalKeys]) payload[key] = input[key] ?? null;
    if (input.timestamp != null) payload.timestamp = input.timestamp;
    if ((sensorType === "tgs" && mqKeys.some((key) => payload[key] != null)) ||
        (sensorType === "mq" && tgsKeys.some((key) => payload[key] != null))) {
      return res.status(400).json({ error: "Kolom sensor tidak sesuai jenis sesi" });
    }

    // Penguncian sesi, penyimpanan, retry, dan penyelesaian berjalan dalam satu transaksi.
    const { data, error } = await supabase.rpc("ingest_sensor_reading", { p_reading: payload });
    if (error) {
      console.error(error.message);
      const status = ["P0001", "23505"].includes(error.code) ? 409 : error.code === "23514" ? 400 : 500;
      return res.status(status).json({ error: status === 500 ? "Gagal menyimpan data sensor" : error.message });
    }
    const { reading, measurement, created } = data;
    const event = {
      ...reading, sample_id: measurement.sample_id, repetition: measurement.repetition,
      status: measurement.status, label: measurement.label, confidence: measurement.confidence,
      source: measurement.source, sensor_type: measurement.sensor_type,
    };
    if (created) io.emit("reading", event);
    res.status(created ? 201 : 200).json(event);
  });
};
