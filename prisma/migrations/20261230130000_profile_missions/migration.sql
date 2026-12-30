-- Missões: tabela nova, ligada ao perfil (apagar o perfil apaga as missões).
-- Não mexe em nenhuma tabela existente. Para desfazer: DROP TABLE "ProfileMission";
-- CreateTable
CREATE TABLE "ProfileMission" (
    "profileId" TEXT NOT NULL,
    "missionId" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "progress" INTEGER NOT NULL DEFAULT 0,
    "reward" INTEGER NOT NULL DEFAULT 0,
    "completedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProfileMission_pkey" PRIMARY KEY ("profileId","missionId","period")
);

-- CreateIndex
CREATE INDEX "ProfileMission_profileId_completedAt_idx" ON "ProfileMission"("profileId", "completedAt");

-- AddForeignKey
ALTER TABLE "ProfileMission" ADD CONSTRAINT "ProfileMission_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

