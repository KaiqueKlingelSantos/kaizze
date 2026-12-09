-- Métricas de uso agregadas por dia (sem dado pessoal).
CREATE TABLE "DailyMetric" (
    "day" DATE NOT NULL,
    "event" TEXT NOT NULL,
    "device" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "DailyMetric_pkey" PRIMARY KEY ("day","event","device")
);
