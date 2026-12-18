"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { authenticate, clearSession, requireUser, setSession } from "@/lib/auth";
import { execute } from "@/lib/db";
import { getResource } from "@/lib/resources";

export async function loginAction(_: string | null, form: FormData) {
  const login = String(form.get("login") || "").trim();
  const password = String(form.get("password") || "");
  if (!login || !password) return "Introduce usuario y contraseña.";
  const user = await authenticate(login, password);
  if (!user) return "Usuario o contraseña incorrectos.";
  await setSession(user);
  redirect("/");
}

export async function logoutAction() {
  await clearSession();
  redirect("/login");
}

export async function saveRecord(form: FormData) {
  const user = await requireUser();
  if (!user.root) throw new Error("Acceso denegado");
  const section = String(form.get("section") || "");
  const resource = getResource(section);
  const id = Number(form.get("id"));
  if (!resource || !Number.isSafeInteger(id) || id < 1) return;
  const name = String(form.get("name") || "").trim().slice(0, 255);
  const note = String(form.get("note") || "").trim();
  if (!name) return;
  const updates = [`${resource.name}=?`, `${resource.note}=?`];
  const values: (string | number | null)[] = [name, note];
  if (resource.email) {
    updates.push(`${resource.email}=?`);
    values.push(String(form.get("email") || "").trim().slice(0, 255));
  }
  if (resource.phone) {
    updates.push(`${resource.phone}=?`);
    values.push(String(form.get("phone") || "").trim().slice(0, 100));
  }
  values.push(id);
  await execute(`UPDATE ${resource.table} SET ${updates.join(", ")} WHERE ${resource.id}=? AND ${resource.where}`, values);
  revalidatePath(`/${section}`);
  revalidatePath(`/${section}/${id}`);
  redirect(`/${section}/${id}?guardado=1`);
}
