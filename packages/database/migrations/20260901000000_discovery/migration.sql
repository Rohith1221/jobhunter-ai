ALTER TABLE "Company" ADD COLUMN "normalizedName" TEXT;
CREATE UNIQUE INDEX "Company_normalizedName_key" ON "Company"("normalizedName");
ALTER TABLE "Job" ADD COLUMN "details" JSONB;
