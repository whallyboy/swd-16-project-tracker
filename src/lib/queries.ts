import { sql } from "@/lib/db";

export type TaskStatus = "todo" | "doing" | "done";
export type TaskPriority = "low" | "medium" | "high";

export interface Project {
  id: number;
  name: string;
  description: string | null;
  color: string | null;
  created_at: string;
  total_tasks: number;
  done_tasks: number;
}

export interface Task {
  id: number;
  project_id: number;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  created_at: string;
}

export interface TaskFilters {
  status?: TaskStatus;
  priority?: TaskPriority;
  q?: string;
}

function toDateOnly(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

function toIsoString(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

function normalizeTask(row: Record<string, unknown>): Task {
  return {
    id: Number(row.id),
    project_id: Number(row.project_id),
    title: String(row.title),
    status: row.status as TaskStatus,
    priority: row.priority as TaskPriority,
    due_date: toDateOnly(row.due_date),
    created_at: toIsoString(row.created_at),
  };
}

export async function getProjects(userId: number): Promise<Project[]> {
  const rows = await sql`
    SELECT
      p.id,
      p.name,
      p.description,
      p.color,
      p.created_at,
      COUNT(t.id)::int AS total_tasks,
      COUNT(t.id) FILTER (WHERE t.status = 'done')::int AS done_tasks
    FROM projects AS p
    LEFT JOIN tasks AS t ON t.project_id = p.id
    WHERE p.owner_id = ${userId}
    GROUP BY p.id
    ORDER BY p.created_at DESC, p.id DESC
  `;

  return rows as Project[];
}

export async function getProject(userId: number, id: number): Promise<Project | null> {
  const rows = await sql`
    SELECT
      p.id,
      p.name,
      p.description,
      p.color,
      p.created_at,
      COUNT(t.id)::int AS total_tasks,
      COUNT(t.id) FILTER (WHERE t.status = 'done')::int AS done_tasks
    FROM projects AS p
    LEFT JOIN tasks AS t ON t.project_id = p.id
    WHERE p.id = ${id} AND p.owner_id = ${userId}
    GROUP BY p.id
  `;

  return (rows[0] as Project | undefined) ?? null;
}

export async function getTasks(
  userId: number,
  projectId: number,
  filters: TaskFilters = {},
): Promise<Task[]> {
  const status = filters.status ?? null;
  const priority = filters.priority ?? null;
  const query = filters.q?.trim() ? filters.q.trim() : null;

  const rows = await sql`
    SELECT
      t.id,
      t.project_id,
      t.title,
      t.status,
      t.priority,
      t.due_date,
      t.created_at
    FROM tasks AS t
    JOIN projects AS p ON t.project_id = p.id
    WHERE t.project_id = ${projectId}
      AND p.owner_id = ${userId}
      AND (${status}::text IS NULL OR t.status = ${status})
      AND (${priority}::text IS NULL OR t.priority = ${priority})
      AND (${query}::text IS NULL OR t.title ILIKE '%' || ${query} || '%')
    ORDER BY
      CASE t.priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END,
      t.due_date ASC NULLS LAST,
      t.id ASC
  `;

  return rows.map(normalizeTask);
}

export interface StatsOverview {
  total_projects: number;
  total_tasks: number;
  todo: number;
  doing: number;
  done: number;
  high: number;
  medium: number;
  low: number;
  overdue: number;
}

export interface ProjectCompletion {
  id: number;
  name: string;
  color: string | null;
  total: number;
  done: number;
}

export async function getStats(userId: number): Promise<{
  overview: StatsOverview;
  overdue: Task[];
}> {
  const [overviewRows, overdueRows] = await sql.transaction([
    sql`
      SELECT
        (SELECT COUNT(*)::int FROM projects WHERE owner_id = ${userId}) AS total_projects,
        COUNT(*)::int AS total_tasks,
        COUNT(*) FILTER (WHERE status = 'todo')::int AS todo,
        COUNT(*) FILTER (WHERE status = 'doing')::int AS doing,
        COUNT(*) FILTER (WHERE status = 'done')::int AS done,
        COUNT(*) FILTER (WHERE priority = 'high')::int AS high,
        COUNT(*) FILTER (WHERE priority = 'medium')::int AS medium,
        COUNT(*) FILTER (WHERE priority = 'low')::int AS low,
        COUNT(*) FILTER (
          WHERE due_date IS NOT NULL
            AND due_date < CURRENT_DATE
            AND status <> 'done'
        )::int AS overdue
      FROM tasks
      WHERE project_id IN (SELECT id FROM projects WHERE owner_id = ${userId})
    `,
    sql`
      SELECT t.id, t.project_id, t.title, t.status, t.priority, t.due_date, t.created_at
      FROM tasks AS t
      JOIN projects AS p ON t.project_id = p.id
      WHERE p.owner_id = ${userId}
        AND t.due_date IS NOT NULL
        AND t.due_date < CURRENT_DATE
        AND t.status <> 'done'
      ORDER BY t.due_date ASC, t.id ASC
    `,
  ]);

  return {
    overview: overviewRows[0] as StatsOverview,
    overdue: overdueRows.map(normalizeTask),
  };
}

export async function getProjectCompletion(userId: number): Promise<ProjectCompletion[]> {
  const rows = await sql`
    SELECT
      p.id,
      p.name,
      p.color,
      COUNT(t.id)::int AS total,
      COUNT(t.id) FILTER (WHERE t.status = 'done')::int AS done
    FROM projects AS p
    LEFT JOIN tasks AS t ON t.project_id = p.id
    WHERE p.owner_id = ${userId}
    GROUP BY p.id
    ORDER BY p.name ASC
  `;

  return rows as ProjectCompletion[];
}