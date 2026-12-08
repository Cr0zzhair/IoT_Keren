ALTER TABLE public.measurements
  ADD COLUMN sensor_type text NOT NULL DEFAULT 'mq' CHECK (sensor_type IN ('mq','tgs'));
ALTER TABLE public.readings
  ALTER COLUMN mq2 DROP NOT NULL,
  ALTER COLUMN mq4 DROP NOT NULL,
  ALTER COLUMN mq135 DROP NOT NULL,
  ALTER COLUMN mq138 DROP NOT NULL,
  ADD COLUMN tgs2600_v double precision CHECK (tgs2600_v BETWEEN -6.144 AND 6.144),
  ADD COLUMN tgs2602_v double precision CHECK (tgs2602_v BETWEEN -6.144 AND 6.144),
  ADD COLUMN tgs822_v double precision CHECK (tgs822_v BETWEEN -6.144 AND 6.144),
  ADD COLUMN pressure_hpa double precision CHECK (pressure_hpa > 0 AND pressure_hpa < 'Infinity'::float8),
  ADD COLUMN uptime_ms bigint CHECK (uptime_ms >= 0),
  ADD CONSTRAINT readings_sensor_payload_check CHECK (
    (mq2 IS NOT NULL AND mq4 IS NOT NULL AND mq135 IS NOT NULL AND mq138 IS NOT NULL
     AND tgs2600_v IS NULL AND tgs2602_v IS NULL AND tgs822_v IS NULL)
    OR (mq2 IS NULL AND mq4 IS NULL AND mq135 IS NULL AND mq138 IS NULL
        AND tgs2600_v IS NOT NULL AND tgs2602_v IS NOT NULL)
  );
CREATE UNIQUE INDEX measurements_one_active_tgs_real
  ON public.measurements (source, sensor_type)
  WHERE status = 'mengukur' AND source = 'real' AND sensor_type = 'tgs';

CREATE FUNCTION public.ingest_sensor_reading(p_reading jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE
  session public.measurements;
  reading public.readings;
  created boolean := false;
  reading_count integer;
BEGIN
  SELECT * INTO session FROM public.measurements
    WHERE id = (p_reading->>'measurement_id')::bigint FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Sesi pengukuran tidak ditemukan' USING ERRCODE = 'P0001';
  END IF;
  IF session.sensor_type <> p_reading->>'sensor_type' THEN
    RAISE EXCEPTION 'Jenis sensor berbeda dengan sesi pengukuran' USING ERRCODE = 'P0001';
  END IF;

  SELECT * INTO reading FROM public.readings
    WHERE measurement_id = session.id AND elapsed_time_sec = (p_reading->>'elapsed_time_sec')::int;
  IF FOUND THEN
    IF NOT (to_jsonb(reading) @> (p_reading - 'sensor_type' - 'timestamp'))
       OR (p_reading->>'timestamp' IS NOT NULL AND
           reading.timestamp <> (p_reading->>'timestamp')::timestamptz) THEN
      RAISE EXCEPTION 'Nomor pembacaan sudah dipakai untuk nilai yang berbeda' USING ERRCODE = '23505';
    END IF;
  ELSE
    IF session.status <> 'mengukur' THEN
      RAISE EXCEPTION 'Sesi pengukuran tidak aktif' USING ERRCODE = 'P0001';
    END IF;
    INSERT INTO public.readings (
      measurement_id, elapsed_time_sec, timestamp,
      mq2, mq4, mq135, mq138, tgs2600_v, tgs2602_v, tgs822_v,
      temperature_c, humidity_pct, pressure_hpa, uptime_ms
    ) VALUES (
      session.id, (p_reading->>'elapsed_time_sec')::int,
      COALESCE((p_reading->>'timestamp')::timestamptz, clock_timestamp()),
      (p_reading->>'mq2')::int, (p_reading->>'mq4')::int,
      (p_reading->>'mq135')::int, (p_reading->>'mq138')::int,
      (p_reading->>'tgs2600_v')::float8, (p_reading->>'tgs2602_v')::float8,
      (p_reading->>'tgs822_v')::float8, (p_reading->>'temperature_c')::float8,
      (p_reading->>'humidity_pct')::float8, (p_reading->>'pressure_hpa')::float8,
      (p_reading->>'uptime_ms')::bigint
    ) RETURNING * INTO reading;
    created := true;
  END IF;

  SELECT count(*) INTO reading_count FROM public.readings WHERE measurement_id = session.id;
  IF reading_count = 60 AND session.status = 'mengukur' THEN
    UPDATE public.measurements SET status = 'selesai',
      finished_at = GREATEST(clock_timestamp(), started_at)
      WHERE id = session.id RETURNING * INTO session;
  END IF;
  RETURN jsonb_build_object('reading', to_jsonb(reading), 'measurement', to_jsonb(session), 'created', created);
END;
$$;
REVOKE ALL ON FUNCTION public.ingest_sensor_reading(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ingest_sensor_reading(jsonb) TO service_role;
