#include <Wire.h>
#include <Adafruit_ADS1X15.h>
#include <Adafruit_BME280.h>

constexpr int SDA_PIN = 6;
constexpr int SCL_PIN = 7;
constexpr bool TGS822_READY = false;
Adafruit_ADS1115 ads;
Adafruit_BME280 bme;
bool adsReady = false;
bool bmeReady = false;

void outputLine(const char *line) {
  Serial.println(line);
#if ARDUINO_USB_CDC_ON_BOOT
  Serial0.println(line);
#endif
}

void i2cRecover() {
  pinMode(SDA_PIN, INPUT_PULLUP);
  pinMode(SCL_PIN, OUTPUT);
  for (int i = 0; i < 9; i++) {
    digitalWrite(SCL_PIN, LOW); delayMicroseconds(10);
    digitalWrite(SCL_PIN, HIGH); delayMicroseconds(10);
  }
  pinMode(SCL_PIN, INPUT_PULLUP);
}

void setup() {
  Serial.begin(115200);
#if ARDUINO_USB_CDC_ON_BOOT
  Serial0.begin(115200);
#endif
  delay(2000);
  i2cRecover();
  Wire.begin(SDA_PIN, SCL_PIN, 100000);
  Wire.setTimeOut(50);
  adsReady = ads.begin(0x48, &Wire);
  if (adsReady) ads.setGain(GAIN_TWOTHIRDS);
  for (int i = 0; i < 3 && !bmeReady; i++) {
    bmeReady = bme.begin(0x76, &Wire) || bme.begin(0x77, &Wire);
    if (!bmeReady) delay(100);
  }
  if (bmeReady) bme.readTemperature();
  outputLine(adsReady ? "ADS1115: OK" : "ADS1115: NOT DETECTED");
  outputLine(bmeReady ? "BME280: OK" : "BME280: NOT DETECTED");
  outputLine("Uptime_s,TGS2600_V,TGS2602_V,TGS822_V,Temperature_C,Humidity_pct,Pressure_hPa");
}

void loop() {
  static uint32_t nextSample = millis();
  if (static_cast<int32_t>(millis() - nextSample) < 0) { delay(1); return; }
  const uint32_t captured = millis();
  nextSample += 1000;
  // Mulai jadwal baru apabila perangkat sempat berhenti cukup lama.
  if (static_cast<int32_t>(captured - nextSample) >= 1000) nextSample = captured + 1000;
  float tgs2600 = NAN, tgs2602 = NAN, tgs822 = NAN;
  float temperature = NAN, humidity = NAN, pressure = NAN;
  if (adsReady) {
    tgs2600 = ads.computeVolts(ads.readADC_SingleEnded(0));
    tgs2602 = ads.computeVolts(ads.readADC_SingleEnded(1));
    if (TGS822_READY) tgs822 = ads.computeVolts(ads.readADC_SingleEnded(2));
  }
  if (bmeReady) {
    temperature = bme.readTemperature();
    humidity = bme.readHumidity();
    pressure = bme.readPressure() / 100.0F;
  }
  char csv[200];
  snprintf(csv, sizeof(csv), "%.3f,%.3f,%.3f,%.3f,%.2f,%.2f,%.2f", captured / 1000.0,
    tgs2600, tgs2602, tgs822, temperature, humidity, pressure);
  outputLine(csv);
}
