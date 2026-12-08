const API_URL = "http://127.0.0.1:3000";

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const random = (min, max) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

async function post(path, body) {
  const response = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(JSON.stringify(data));
  }

  return data;
}

async function simulate() {
  const measurement = await post("/api/measurements", {
    sample_id: "S01",
    repetition: 1,
    source: "simulation"
  });

  console.log("Measurement ID:", measurement.id);

  for (let i = 0; i < 60; i++) {
    const reading = await post("/api/readings", {
      measurement_id: measurement.id,
      elapsed_time_sec: i,
      mq2: random(300, 350),
      mq4: random(400, 500),
      mq135: random(180, 250),
      mq138: random(350, 400),
      temperature_c: 28.5,
      humidity_pct: 66.2
    });

    console.log(`[${i + 1}/60] Tersimpan, ID: ${reading.id}`);

    if (i < 59) await sleep(1000);
  }

  console.log("Simulasi selesai: 60 data tersimpan.");
}

simulate().catch(error => {
  console.error("Simulasi gagal:", error.message);
  process.exitCode = 1;
});