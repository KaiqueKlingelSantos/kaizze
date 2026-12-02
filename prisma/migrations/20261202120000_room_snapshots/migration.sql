-- Estado das salas em andamento (sobrevive a reinícios e deploys).
CREATE TABLE "RoomSnapshot" (
    "code" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RoomSnapshot_pkey" PRIMARY KEY ("code")
);

CREATE INDEX "RoomSnapshot_updatedAt_idx" ON "RoomSnapshot"("updatedAt");
