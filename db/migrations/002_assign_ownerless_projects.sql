-- One-off: assign existing ownerless projects to a specific user
-- Replace :user_id with the actual user ID from the users table
-- Run this after the user has signed in and has a row in users table

-- Example usage:
-- psql "$DATABASE_URL" -v user_id=1 -f db/migrations/002_assign_ownerless_projects.sql

UPDATE projects
SET owner_id = :user_id
WHERE owner_id IS NULL;