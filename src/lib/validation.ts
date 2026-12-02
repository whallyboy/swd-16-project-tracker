import { z } from "zod";

export const statusEnum = z.enum(["todo", "doing", "done"]);
export const projectStatusEnum = z.enum(["not_started", "in_progress", "done"]);
export const priorityEnum = z.enum(["low", "medium", "high"]);

export type TaskStatus = z.infer<typeof statusEnum>;
export type TaskPriority = z.infer<typeof priorityEnum>;
export type ProjectStatus = z.infer<typeof projectStatusEnum>;

const hexColorPattern = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/;

const optionalDueDate = z
  .string()
  .trim()
  .refine((v) => v === "" || isoDatePattern.test(v), "Use YYYY-MM-DD")
  .refine((v) => v === "" || !Number.isNaN(Date.parse(v)), "Invalid date")
  .transform((v) => (v === "" ? undefined : v));

export const ProjectInput = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(120, "Max 120 characters"),
  description: z
    .string()
    .trim()
    .max(500, "Max 500 characters")
    .optional()
    .default(""),
  color: z
    .string()
    .trim()
    .optional()
    .default("")
    .refine((v) => v === "" || hexColorPattern.test(v), {
      message: "Use a hex colour like #6366f1",
    }),
  status: projectStatusEnum.optional().default("not_started"),
});

export const TaskInput = z.object({
  projectId: z.coerce.number().int().positive("Invalid project"),
  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .max(200, "Max 200 characters"),
  status: statusEnum.optional().default("todo"),
  priority: priorityEnum.optional().default("medium"),
  due_date: optionalDueDate,
});

export const TaskRef = z.object({
  taskId: z.coerce.number().int().positive("Invalid task"),
  projectId: z.coerce.number().int().positive("Invalid project"),
});

export const StatusUpdate = z.object({
  status: statusEnum,
});

export const ProjectRef = z.object({
  projectId: z.coerce.number().int().positive("Invalid project"),
});

export const SearchInput = z.object({
  q: z.string().trim().min(1, "Search query is required").max(100, "Max 100 characters"),
});

export type ActionState =
  | { ok: true }
  | { ok: false; errors: Record<string, string[]> };