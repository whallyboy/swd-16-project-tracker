"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { sql } from "@/lib/db";
import {
  ProjectInput,
  TaskInput,
  TaskRef,
  StatusUpdate,
  ProjectRef,
  SearchInput,
  type ActionState,
} from "@/lib/validation";
import { requireUser } from "@/lib/session";

function toFieldErrors(error: z.ZodError): Record<string, string[]> {
  const errors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path[0] !== undefined ? String(issue.path[0]) : "form";
    (errors[key] ??= []).push(issue.message);
  }
  return errors;
}

function checkRowCount(result: { count: number }, action: string): ActionState | null {
  if (result.count === 0) {
    return { ok: false, errors: { form: [`${action}: no matching row found (forbidden or not found)`] } };
  }
  return null;
}

export async function createProject(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { id: userId } = await requireUser();
  const parsed = ProjectInput.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    color: formData.get("color") ?? "",
    status: formData.get("status") ?? "not_started",
  });

  if (!parsed.success) {
    return { ok: false, errors: toFieldErrors(parsed.error) };
  }

  const { name, description, color, status } = parsed.data;

  await sql`
    INSERT INTO projects (name, description, color, status, owner_id)
    VALUES (${name}, ${description}, ${color === "" ? "#6366f1" : color}, ${status}, ${userId})
  `;

  revalidatePath("/");
  return { ok: true };
}

export async function createTask(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { id: userId } = await requireUser();
  const parsed = TaskInput.safeParse({
    projectId: formData.get("projectId"),
    title: formData.get("title"),
    status: formData.get("status") ?? "todo",
    priority: formData.get("priority") ?? "medium",
    due_date: formData.get("due_date") ?? "",
  });

  if (!parsed.success) {
    return { ok: false, errors: toFieldErrors(parsed.error) };
  }

  const { projectId, title, status, priority, due_date } = parsed.data;

  const result = await sql`
    INSERT INTO tasks (project_id, title, status, priority, due_date)
    SELECT ${projectId}, ${title}, ${status}, ${priority}, ${due_date ?? null}
    FROM projects
    WHERE projects.id = ${projectId} AND projects.owner_id = ${userId}
    RETURNING 1
  `;

  const err = checkRowCount({ count: result.length }, "createTask");
  if (err) return err;

  revalidatePath("/");
  revalidatePath(`/projects/${projectId}`);
  return { ok: true };
}

export async function updateTaskStatus(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { id: userId } = await requireUser();
  const ref = TaskRef.safeParse({
    taskId: formData.get("taskId"),
    projectId: formData.get("projectId"),
  });
  const status = StatusUpdate.safeParse({ status: formData.get("status") });

  if (!ref.success) {
    return { ok: false, errors: toFieldErrors(ref.error) };
  }
  if (!status.success) {
    return { ok: false, errors: toFieldErrors(status.error) };
  }

  const { taskId, projectId } = ref.data;

  const result = await sql`
    UPDATE tasks
    SET status = ${status.data.status}
    FROM projects
    WHERE tasks.id = ${taskId}
      AND tasks.project_id = projects.id
      AND projects.owner_id = ${userId}
      AND tasks.project_id = ${projectId}
    RETURNING 1
  `;

  const err = checkRowCount({ count: result.length }, "updateTaskStatus");
  if (err) return err;

  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/");
  return { ok: true };
}

export async function deleteTask(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { id: userId } = await requireUser();
  const ref = TaskRef.safeParse({
    taskId: formData.get("taskId"),
    projectId: formData.get("projectId"),
  });

  if (!ref.success) {
    return { ok: false, errors: toFieldErrors(ref.error) };
  }

  const { taskId, projectId } = ref.data;

  const result = await sql`
    DELETE FROM tasks
    USING projects
    WHERE tasks.id = ${taskId}
      AND tasks.project_id = projects.id
      AND projects.owner_id = ${userId}
      AND tasks.project_id = ${projectId}
    RETURNING 1
  `;

  const err = checkRowCount({ count: result.length }, "deleteTask");
  if (err) return err;

  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/");
  return { ok: true };
}

export async function deleteProject(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { id: userId } = await requireUser();
  const parsed = ProjectRef.safeParse({ projectId: formData.get("projectId") });

  if (!parsed.success) {
    return { ok: false, errors: toFieldErrors(parsed.error) };
  }

  const { projectId } = parsed.data;

  const result = await sql`
    DELETE FROM projects
    WHERE id = ${projectId} AND owner_id = ${userId}
    RETURNING 1
  `;

  const err = checkRowCount({ count: result.length }, "deleteProject");
  if (err) return err;

  revalidatePath("/");
  redirect("/");
}

export async function deleteAccount(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { id: userId } = await requireUser();
  const confirm = formData.get("confirm");

  if (confirm !== "DELETE") {
    return { ok: false, errors: { form: ["Please type DELETE to confirm"] } };
  }

  await sql`DELETE FROM users WHERE id = ${userId}`;

  const { signOut } = await import("@/auth");
  await signOut({ redirectTo: "/" });
  return { ok: true };
}

export async function globalSearch(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState & { results?: Awaited<ReturnType<typeof import("@/lib/queries").globalSearch>> }> {
  const { id: userId } = await requireUser();
  const parsed = SearchInput.safeParse({ q: formData.get("q") });

  if (!parsed.success) {
    return { ok: false, errors: toFieldErrors(parsed.error) };
  }

  const { globalSearch } = await import("@/lib/queries");
  const results = await globalSearch(userId, parsed.data.q);

  return { ok: true, results };
}