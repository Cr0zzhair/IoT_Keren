const { spawn } = require("node:child_process");
const { createInterface } = require("node:readline");
const path = require("node:path");

function parseSensorCsv(line) {
  const columns = line.trim().split(",").map((value) => value.trim());

  if (
    columns.length !== 7 ||
    !/^\d+(?:\.\d+)?$/.test(columns[0])
  ) return null;

  const values = columns.map((value) =>
    /^(?:nan|-nan|null|)$/i.test(value) ? null : Number(value)
  );

  if (
    values.some((value) => value != null && !Number.isFinite(value))
  ) return null;

  const [
    uptime,
    tgs2600,
    tgs2602,
    tgs822,
    temperature,
    humidity,
    pressure
  ] = values;

  const uptimeMs = Math.round(uptime * 1000);

  if (
    !Number.isSafeInteger(uptimeMs) ||
    uptimeMs < 0 ||
    [tgs2600, tgs2602, tgs822].some(
      (value) => value != null && Math.abs(value) > 6.144
    ) ||
    (humidity != null && (humidity < 0 || humidity > 100)) ||
    (pressure != null && pressure <= 0)
  ) return null;

  return {
    uptime_ms: uptimeMs,
    tgs2600_v: tgs2600,
    tgs2602_v: tgs2602,
    tgs822_v: tgs822,
    temperature_c: temperature,
    humidity_pct: humidity,
    pressure_hpa: pressure,
    timestamp: new Date().toISOString(),
    source: "real",
    sensor_type: "tgs",
    transport: "usb",
  };
}

// PARSER FORMAT SERIAL FIRMWARE BLYNK
function createTextParser() {
  let block = null;

  const keys = {
    TGS2600: 1,
    TGS2602: 2,
    TGS822: 3,
    Suhu: 4,
    Kelembapan: 5,
    Tekanan: 6,
  };

  return function parseText(line) {
    const uptime = line.match(
      /\bUptime\s+(\d+):(\d{2}):(\d{2})\b/i
    );

    if (uptime) {
      block = [
        Number(uptime[1]) * 3600 +
        Number(uptime[2]) * 60 +
        Number(uptime[3])
      ];

      return null;
    }

    if (!block) return null;

    const field = line.match(
      /^\s*(TGS2600|TGS2602|TGS822|Suhu|Kelembapan|Tekanan)\s*:\s*(-?\d+(?:\.\d+)?|nan)\s*(?:V|C|%|hPa)\s*$/i
    );

    if (!field) return null;

    const key = Object.keys(keys).find(
      (k) => k.toLowerCase() === field[1].toLowerCase()
    );

    block[keys[key]] = field[2];

    if (key !== "Tekanan") return null;

    const complete = Array.from(
      { length: 7 },
      (_, i) => block[i]
    ).every((v) => v != null);

    const reading = complete
      ? parseSensorCsv(block.join(","))
      : null;

    block = null;

    return reading;
  };
}

function createBridge({ io, supabase, saveReading }) {
  let parseText = createTextParser();

  let state = {
    state: "waiting",
    port: null,
    ports: [],
    message: "Mencari ESP32 pada USB",
    interval_ms: null,
    recording_error: "",
  };

  let latest = null;
  let previousUptime = null;
  let active = null;
  let queue = [];
  let saving = false;
  let retryTimer;
  let worker;
  let restartTimer;
  let generation = 0;
  let stopped = false;
  let selectedPort = process.env.SERIAL_PORT || "";
  let previewId = 0;

  function update(changes) {
    state = { ...state, ...changes };
    io.emit("usb_status", getStatus());
  }

  async function cancelRecording(message) {
    const session = active;

    active = null;
    queue = [];

    update({ recording_error: message });

    if (session) {
      const { error } = await supabase
        .from("measurements")
        .update({
          status: "batal",
          finished_at: new Date().toISOString()
        })
        .eq("id", session.measurement.id)
        .eq("status", "mengukur");

      if (error) {
        console.error(
          "Gagal membatalkan sesi USB:",
          error.message
        );
      }
    }
  }

  async function flush() {
    if (saving || stopped || !queue.length) return;

    saving = true;

    const entry = queue[0];
    let delay = 0;

    try {
      const result = await saveReading(entry);

      if (
        state.recording_error ===
        "Penyimpanan tertunda, backend sedang mencoba ulang"
      ) {
        update({ recording_error: "" });
      }

      if (queue[0] === entry) queue.shift();

      if (
        result.status === "selesai" &&
        active?.measurement.id === entry.measurement_id
      ) {
        active = null;
        update({ recording_error: "" });
      }
    } catch (error) {
      if (error.status >= 400 && error.status < 500) {
        await cancelRecording(error.message);
      } else {
        delay = 1000;

        update({
          recording_error:
            "Penyimpanan tertunda, backend sedang mencoba ulang"
        });
      }
    } finally {
      saving = false;

      if (queue.length && !stopped) {
        retryTimer = setTimeout(flush, delay);
      }
    }
  }

  function ingestLine(line) {
    // Mendukung CSV dan output Serial Blynk
    const reading = parseSensorCsv(line) || parseText(line);

    if (!reading) return;

    if (reading.uptime_ms === previousUptime) return;

    if (
      previousUptime != null &&
      reading.uptime_ms > previousUptime
    ) {
      state.interval_ms =
        reading.uptime_ms - previousUptime;
    }

    previousUptime = reading.uptime_ms;

    latest = {
      ...reading,
      preview_id: ++previewId,
      status: "preview"
    };

    update({
      message: `Menerima data sensor dari ${state.port || "USB"}`
    });

    if (
      active &&
      reading.tgs2600_v != null &&
      reading.tgs2602_v != null
    ) {
      if (active.firstUptime == null) {
        active.firstUptime = reading.uptime_ms;
      }

      const index = Math.round(
        (reading.uptime_ms - active.firstUptime) / 1000
      );

      if (
        index < active.nextIndex - 1 ||
        index > active.nextIndex
      ) {
        void cancelRecording(
          "Sesi dihentikan karena interval serial berubah atau ESP32 reset. Gunakan sketch USB 1 detik lalu mulai sesi baru."
        );
      } else if (
        index === active.nextIndex &&
        index < 60
      ) {
        const measurement = active.measurement;

        const payload = {
          measurement_id: measurement.id,
          sensor_type: "tgs",
          elapsed_time_sec: index,
          timestamp: reading.timestamp,
          uptime_ms: reading.uptime_ms,
          tgs2600_v: reading.tgs2600_v,
          tgs2602_v: reading.tgs2602_v,
          tgs822_v: reading.tgs822_v,
          temperature_c: reading.temperature_c,
          humidity_pct: reading.humidity_pct,
          pressure_hpa: reading.pressure_hpa,
        };

        queue.push(payload);
        active.nextIndex++;

        latest = {
          ...latest,
          measurement_id: measurement.id,
          sample_id: measurement.sample_id,
          repetition: measurement.repetition,
          elapsed_time_sec: index,
          status: "mengukur",
        };

        void flush();
      }
    }

    io.emit("telemetry", latest);
  }

  function handleWorkerEvent(event) {
    if (event.type === "ports") {
      update({ ports: event.ports });
    }

    if (event.type === "line") {
      ingestLine(event.line);
    }

    if (event.type === "status") {
      const wasConnected = state.state === "connected";

      if (event.state !== "connected") {
        previousUptime = null;
        parseText = createTextParser();

        if (
          wasConnected &&
          active &&
          active.nextIndex < 60
        ) {
          void cancelRecording(
            "USB terputus saat pengukuran. Sambungkan ESP32 dan mulai sesi baru."
          );
        }
      }

      update({
        state: event.state,
        port: event.port || null,
        message: event.message,
        ...(event.state === "connected"
          ? {}
          : { interval_ms: null }),
      });
    }
  }

  function start() {
    if (process.platform !== "win32") {
      update({
        state: "error",
        message: "Pembaca USB ini menggunakan Windows"
      });

      return;
    }

    stopped = false;

    const currentGeneration = ++generation;

    worker = spawn(
      "powershell.exe",
      [
        "-NoLogo",
        "-NoProfile",
        "-NonInteractive",
        "-File",
        path.join(__dirname, "usbReader.ps1"),
        "-ParentProcessId",
        String(process.pid),
        "-Port",
        selectedPort
      ],
      {
        windowsHide: true,
        stdio: ["ignore", "pipe", "pipe"]
      }
    );

    const lines = createInterface({
      input: worker.stdout
    });

    lines.on("line", (line) => {
      if (currentGeneration !== generation) return;

      try {
        handleWorkerEvent(
          JSON.parse(line.replace(/^\uFEFF/, ""))
        );
      } catch {
        // Abaikan output selain event JSON.
      }
    });

    worker.stderr.on("data", () =>
      update({
        state: "error",
        message:
          "Pembaca USB gagal berjalan. Periksa izin PowerShell pada Windows."
      })
    );

    worker.on("error", () =>
      update({
        state: "error",
        message: "Pembaca USB gagal dijalankan"
      })
    );

    worker.on("exit", () => {
      lines.close();

      if (
        !stopped &&
        currentGeneration === generation
      ) {
        handleWorkerEvent({
          type: "status",
          state: "error",
          message:
            "Pembaca USB berhenti, mencoba kembali"
        });

        restartTimer = setTimeout(start, 3000);
      }
    });
  }

  function stop() {
    stopped = true;
    generation++;

    clearTimeout(restartTimer);
    clearTimeout(retryTimer);

    worker?.kill();
  }

  function beginMeasurement(measurement) {
    active = {
      measurement,
      firstUptime: null,
      nextIndex: 0
    };

    update({ recording_error: "" });
  }

  function canRecord() {
    return (
      state.state === "connected" &&
      state.interval_ms >= 750 &&
      state.interval_ms <= 1250 &&
      latest?.tgs2600_v != null &&
      latest?.tgs2602_v != null
    );
  }

  function getStatus() {
    return {
      ...state,
      can_record: canRecord(),
      recording: active != null
    };
  }

  return {
    start,
    stop,
    ingestLine,
    handleWorkerEvent,
    beginMeasurement,
    canRecord,
    getStatus,

    isRecording() {
      return active != null;
    },

    detachMeasurement(id) {
      if (active?.measurement.id === id) {
        active = null;
        queue = [];
        update({ recording_error: "" });
      }
    },

    setPaused(paused) {
      if (paused) {
        stop();

        previousUptime = null;
        parseText = createTextParser();

        update({
          state: "paused",
          port: null,
          interval_ms: null,
          message: "Port USB dilepas untuk Arduino IDE"
        });
      } else {
        update({
          state: "waiting",
          message: "Mencari ESP32 pada USB"
        });

        start();
      }
    },

    setPort(port) {
      const paused = state.state === "paused";

      stop();

      selectedPort = port;
      previousUptime = null;
      latest = null;
      parseText = createTextParser();

      update({
        state: paused ? "paused" : "waiting",
        port: null,
        interval_ms: null
      });

      if (!paused) start();
    },

    sendSnapshot(socket) {
      socket.emit("usb_status", getStatus());

      if (state.state === "connected" && latest) {
        socket.emit("telemetry", latest);
      }
    },
  };
}

module.exports = {
  parseSensorCsv,
  createBridge
};