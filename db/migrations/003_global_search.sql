-- Global Search Feature
-- No new tables required; searches existing projects and tasks tables.
-- This migration adds a GIN trigram index for faster ILIKE searches on large datasets.
-- Run in Neon SQL Editor.

-- Enable pg_trgm extension for trigram indexes (if not already enabled)
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Add GIN trigram indexes for faster ILIKE pattern matching
-- These are optional but recommended for production datasets >10k rows

-- Index for projects.name and projects.description
CREATE INDEX IF NOT EXISTS idx_projects_name_trgm ON projects USING GIN (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_projects_description_trgm ON projects USING GIN (description gin_trgm_ops);

-- Index for tasks.title
CREATE INDEX IF NOT EXISTS idx_tasks_title_trgm ON tasks USING GIN (title gin_trgm_ops);

-- Note: ILIKE with leading wildcard (%term%) cannot use standard B-tree indexes.
-- pg_trgm GIN indexes support leading wildcard searches efficiently.
-- For small datasets (<5k rows), sequential scan is fast enough and indexes aren't needed.