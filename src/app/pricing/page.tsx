import { redirect } from "next/navigation";

// This page was removed on 2026-12-17. Old links land on the home
// page instead of a dead end.
export default function RemovedPage() {
  redirect("/");
}
