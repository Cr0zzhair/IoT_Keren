module.exports = function registerExportCsv(app, supabase) {
  app.get("/api/export/csv", async (req, res) => {
    const source = req.query.source || "real";
    const sensorType = req.query.sensor_type || "mq";

    if (!["real", "simulation"].includes(source) || !["mq", "tgs"].includes(sensorType)) {
      return res.status(400).json({
        error: "Source tidak valid"
      });
    }

    const rows = [];
    const pageSize = 500;

    for (let offset = 0; ; offset += pageSize) {
      const { data, error } = await supabase
        .from("readings")
        .select(`
          id,
          timestamp,
          elapsed_time_sec,
          mq2,
          mq4,
          mq135,
          mq138,
          temperature_c,
          humidity_pct,
          tgs2600_v,
          tgs2602_v,
          tgs822_v,
          pressure_hpa,
          uptime_ms,
          measurements!inner (
            sample_id,
            repetition,
            status,
            source,
            samples (
              name,
              temulawak_pct,
              kunyit_pct
            )
          )
        `)
        .eq("measurements.source", source)
        .eq("measurements.sensor_type", sensorType)
        .eq("measurements.status", "selesai")
        .order("id")
        .range(offset, offset + pageSize - 1);

      if (error) {
        console.error(error.message);

        return res.status(500).json({
          error: "Gagal mengekspor CSV"
        });
      }

      rows.push(...data);

      if (data.length < pageSize) break;
    }

    const sensorColumns = sensorType === "tgs" ? ["tgs2600_v", "tgs2602_v", "tgs822_v"] : ["mq2", "mq4", "mq135", "mq138"];
    const envColumns = sensorType === "tgs" ? ["temperature_c", "humidity_pct", "pressure_hpa", "uptime_ms"] : ["temperature_c", "humidity_pct"];
    const headers = [
      "timestamp",
      "sample_id",
      "sample_name",
      "repetition",
      "elapsed_time_sec",
      "temulawak_pct",
      "kunyit_pct",
      ...sensorColumns,
      ...envColumns
    ];

    const escapeCsv = (value) => {
      if (value == null) return "";

      return `"${String(value).replace(/"/g, '""')}"`;
    };

    const csvRows = rows.map((r) => {
      const m = r.measurements;
      const s = m.samples;

      return [
        r.timestamp,
        m.sample_id,
        s.name,
        m.repetition,
        r.elapsed_time_sec,
        s.temulawak_pct,
        s.kunyit_pct,
        ...sensorColumns.map((key) => r[key]),
        ...envColumns.map((key) => r[key])
      ].map(escapeCsv).join(",");
    });

    const csv = [
      headers.join(","),
      ...csvRows
    ].join("\r\n");

    res.setHeader(
      "Content-Type",
      "text/csv; charset=utf-8"
    );

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="herbal_sense_${source}${sensorType === "tgs" ? "_tgs" : ""}.csv"`
    );

    res.send(csv);
  });
};
