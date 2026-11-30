"use server";

import { signIn } from "@/auth";

export async function handleGitHubSignIn(formData: FormData) {
  const callbackUrl = formData.get("callbackUrl") as string;
  await signIn("github", { callbackUrl });
}