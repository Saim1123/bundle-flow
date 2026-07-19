-- BundleFlow full schema migration

CREATE TYPE "BundleType" AS ENUM (
  'FIXED',
  'MIX_AND_MATCH',
  'BUY_X_GET_Y',
  'VOLUME',
  'FREQUENTLY_BOUGHT_TOGETHER'
);

CREATE TYPE "BundleStatus" AS ENUM (
  'ACTIVE',
  'INACTIVE',
  'ARCHIVED',
  'DRAFT'
);

CREATE TYPE "DiscountType" AS ENUM (
  'PERCENTAGE',
  'FIXED_AMOUNT',
  'FREE'
);

-- Session table
CREATE TABLE IF NOT EXISTS "Session" (
  "id"                  TEXT NOT NULL PRIMARY KEY,
  "shop"                TEXT NOT NULL,
  "state"               TEXT NOT NULL,
  "isOnline"            BOOLEAN NOT NULL DEFAULT false,
  "scope"               TEXT,
  "expires"             TIMESTAMP(3),
  "accessToken"         TEXT NOT NULL,
  "userId"              BIGINT,
  "firstName"           TEXT,
  "lastName"            TEXT,
  "email"               TEXT,
  "accountOwner"        BOOLEAN NOT NULL DEFAULT false,
  "locale"              TEXT,
  "collaborator"        BOOLEAN DEFAULT false,
  "emailVerified"       BOOLEAN DEFAULT false,
  "refreshToken"        TEXT,
  "refreshTokenExpires" TIMESTAMP(3)
);

-- Shop
CREATE TABLE "Shop" (
  "id"         TEXT NOT NULL PRIMARY KEY,
  "shopDomain" TEXT NOT NULL UNIQUE,
  "createdAt"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Bundle
CREATE TABLE "Bundle" (
  "id"             TEXT NOT NULL PRIMARY KEY,
  "shopId"         TEXT NOT NULL REFERENCES "Shop"("id") ON DELETE CASCADE,
  "name"           TEXT NOT NULL,
  "description"    TEXT,
  "type"           "BundleType" NOT NULL,
  "status"         "BundleStatus" NOT NULL DEFAULT 'DRAFT',
  "config"         JSONB NOT NULL DEFAULT '{}',
  "cartTransformId" TEXT,
  "functionId"     TEXT,
  "coverImageUrl"  TEXT,
  "createdAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "publishedAt"    TIMESTAMP(3)
);

CREATE INDEX "Bundle_shopId_idx" ON "Bundle"("shopId");
CREATE INDEX "Bundle_type_idx" ON "Bundle"("type");
CREATE INDEX "Bundle_status_idx" ON "Bundle"("status");

-- BundleItem
CREATE TABLE "BundleItem" (
  "id"        TEXT NOT NULL PRIMARY KEY,
  "bundleId"  TEXT NOT NULL REFERENCES "Bundle"("id") ON DELETE CASCADE,
  "productId" TEXT NOT NULL,
  "variantId" TEXT,
  "quantity"  INTEGER NOT NULL DEFAULT 1,
  "position"  INTEGER NOT NULL DEFAULT 0,
  "isReward"  BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "BundleItem_bundleId_idx" ON "BundleItem"("bundleId");

-- BundleCollection
CREATE TABLE "BundleCollection" (
  "id"           TEXT NOT NULL PRIMARY KEY,
  "bundleId"     TEXT NOT NULL REFERENCES "Bundle"("id") ON DELETE CASCADE,
  "collectionId" TEXT NOT NULL,
  "position"     INTEGER NOT NULL DEFAULT 0,
  "createdAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "BundleCollection_bundleId_idx" ON "BundleCollection"("bundleId");

-- BundleDiscount
CREATE TABLE "BundleDiscount" (
  "id"        TEXT NOT NULL PRIMARY KEY,
  "bundleId"  TEXT NOT NULL UNIQUE REFERENCES "Bundle"("id") ON DELETE CASCADE,
  "type"      "DiscountType" NOT NULL,
  "value"     DOUBLE PRECISION NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- BundleAnalytics
CREATE TABLE "BundleAnalytics" (
  "id"         TEXT NOT NULL PRIMARY KEY,
  "bundleId"   TEXT NOT NULL REFERENCES "Bundle"("id") ON DELETE CASCADE,
  "date"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "views"      INTEGER NOT NULL DEFAULT 0,
  "addToCarts" INTEGER NOT NULL DEFAULT 0,
  "purchases"  INTEGER NOT NULL DEFAULT 0,
  "revenue"    DOUBLE PRECISION NOT NULL DEFAULT 0
);

CREATE INDEX "BundleAnalytics_bundleId_idx" ON "BundleAnalytics"("bundleId");
CREATE INDEX "BundleAnalytics_date_idx" ON "BundleAnalytics"("date");

-- Settings
CREATE TABLE "Settings" (
  "id"                   TEXT NOT NULL PRIMARY KEY,
  "shopId"               TEXT NOT NULL UNIQUE REFERENCES "Shop"("id") ON DELETE CASCADE,
  "currency"             TEXT NOT NULL DEFAULT 'USD',
  "defaultDiscountType"  "DiscountType" NOT NULL DEFAULT 'PERCENTAGE',
  "cartTransformEnabled" BOOLEAN NOT NULL DEFAULT true,
  "analyticsEnabled"     BOOLEAN NOT NULL DEFAULT true,
  "preferences"          JSONB NOT NULL DEFAULT '{}',
  "createdAt"            TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"            TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
