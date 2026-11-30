import { auth } from "@/auth";
import { redirect } from "next/navigation";
import SettingsClient from "./settings-client";

export const metadata = {
  title: "Settings - Project Tracker",
};

export default async function SettingsPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const user = session.user;

  return <SettingsClient user={user} />;
}