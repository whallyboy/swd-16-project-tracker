import { sql } from "@/lib/db";

export type TaskStatus = "todo" | "doing" | "done";
export type TaskPriority = "low" | "medium" | "high";

export type ProjectStatus = "not_started" | "in_progress" | "done";

export interface Project {
  id: number;
  name: string;
  description: string | null;
  color: string | null;
  status: ProjectStatus;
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
      p.status,
      p.created_at,
      COUNT(t.id)::int AS total_tasks,
      COUNT(t.id) FILTER (WHERE t.status = 'done')::int AS done_tasks
    FROM projects AS p
    LEFT JOIN tasks AS t ON t.project_id = p.id
    WHERE p.owner_id = ${userId}
    GROUP BY p.id, p.status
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

export interface SearchResultProject {
  id: number;
  name: string;
  description: string | null;
  color: string | null;
  match_type: "name" | "description";
  match_snippet: string;
}

export interface SearchResultTask {
  id: number;
  project_id: number;
  project_name: string;
  project_color: string | null;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  match_snippet: string;
}

export interface GlobalSearchResults {
  projects: SearchResultProject[];
  tasks: SearchResultTask[];
}

function highlightMatch(text: string | null, query: string): string {
  if (!text || !query) return text ?? "";
  const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
  return text.replace(regex, "<mark>$1</mark>");
}

function snippet(text: string | null, query: string, maxLength = 160): string {
  if (!text || !query) return text?.slice(0, maxLength) ?? "";
  const lowerText = text.toLowerCase();
  const lowerQuery = query.toLowerCase();
  const index = lowerText.indexOf(lowerQuery);
  if (index === -1) return text.slice(0, maxLength);
  const start = Math.max(0, index - 60);
  const end = Math.min(text.length, start + maxLength);
  let result = text.slice(start, end);
  if (start > 0) result = "…" + result;
  if (end < text.length) result = result + "…";
  return highlightMatch(result, query);
}

export async function globalSearch(userId: number, query: string): Promise<GlobalSearchResults> {
  const trimmedQuery = query.trim();
  if (!trimmedQuery) return { projects: [], tasks: [] };

  const pattern = `%${trimmedQuery}%`;

  const [projectRows, taskRows] = await sql.transaction([
    sql`
      SELECT
        p.id,
        p.name,
        p.description,
        p.color,
        CASE
          WHEN p.name ILIKE ${pattern} THEN 'name'
          ELSE 'description'
        END AS match_type
      FROM projects AS p
      WHERE p.owner_id = ${userId}
        AND (p.name ILIKE ${pattern} OR p.description ILIKE ${pattern})
      ORDER BY
        CASE WHEN p.name ILIKE ${pattern} THEN 0 ELSE 1 END,
        p.created_at DESC
      LIMIT 20
    `,
    sql`
      SELECT
        t.id,
        t.project_id,
        t.title,
        t.status,
        t.priority,
        t.due_date,
        p.name AS project_name,
        p.color AS project_color
      FROM tasks AS t
      JOIN projects AS p ON t.project_id = p.id
      WHERE p.owner_id = ${userId}
        AND t.title ILIKE ${pattern}
      ORDER BY
        CASE t.priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END,
        t.due_date ASC NULLS LAST,
        t.id ASC
      LIMIT 50
    `,
  ]);

  const projects: SearchResultProject[] = projectRows.map((row) => ({
    id: Number(row.id),
    name: String(row.name),
    description: row.description ?? null,
    color: row.color ?? null,
    match_type: row.match_type as "name" | "description",
    match_snippet: row.match_type === "name"
      ? highlightMatch(String(row.name), trimmedQuery)
      : snippet(row.description ?? null, trimmedQuery),
  }));

  const tasks: SearchResultTask[] = taskRows.map((row) => ({
    id: Number(row.id),
    project_id: Number(row.project_id),
    project_name: String(row.project_name),
    project_color: row.project_color ?? null,
    title: String(row.title),
    status: row.status as TaskStatus,
    priority: row.priority as TaskPriority,
    due_date: row.due_date ?? null,
    match_snippet: highlightMatch(String(row.title), trimmedQuery),
  }));

  return { projects, tasks };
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