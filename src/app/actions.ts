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
  type ActionState,
} from "@/lib/validation";

function toFieldErrors(error: z.ZodError): Record<string, string[]> {
  const errors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path[0] !== undefined ? String(issue.path[0]) : "form";
    (errors[key] ??= []).push(issue.message);
  }
  return errors;
}

export async function createProject(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = ProjectInput.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    color: formData.get("color") ?? "",
  });

  if (!parsed.success) {
    return { ok: false, errors: toFieldErrors(parsed.error) };
  }

  const { name, description, color } = parsed.data;

  await sql`
    INSERT INTO projects (name, description, color)
    VALUES (${name}, ${description}, ${color === "" ? "#6366f1" : color})
  `;

  revalidatePath("/");
  return { ok: true };
}

export async function createTask(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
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

  await sql`
    INSERT INTO tasks (project_id, title, status, priority, due_date)
    VALUES (${projectId}, ${title}, ${status}, ${priority}, ${due_date ?? null})
  `;

  revalidatePath("/");
  revalidatePath(`/projects/${projectId}`);
  return { ok: true };
}

export async function updateTaskStatus(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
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

  await sql`
    UPDATE tasks
    SET status = ${status.data.status}
    WHERE id = ${taskId} AND project_id = ${projectId}
  `;

  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/");
  return { ok: true };
}

export async function deleteTask(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const ref = TaskRef.safeParse({
    taskId: formData.get("taskId"),
    projectId: formData.get("projectId"),
  });

  if (!ref.success) {
    return { ok: false, errors: toFieldErrors(ref.error) };
  }

  const { taskId, projectId } = ref.data;

  await sql`
    DELETE FROM tasks
    WHERE id = ${taskId} AND project_id = ${projectId}
  `;

  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/");
  return { ok: true };
}

export async function deleteProject(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = ProjectRef.safeParse({ projectId: formData.get("projectId") });

  if (!parsed.success) {
    return { ok: false, errors: toFieldErrors(parsed.error) };
  }

  const { projectId } = parsed.data;

  await sql`DELETE FROM projects WHERE id = ${projectId}`;

  revalidatePath("/");
  redirect("/");
}