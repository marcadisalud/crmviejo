"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { allowedMenu } from "@/lib/menu";
import { execute, rows } from "@/lib/db";
import type { RowDataPacket } from "mysql2";

export async function syncAmadeoPassword(form: FormData) {
  const user = await requireUser();
  if (!user.root || !(await allowedMenu(user.id)).some(item => item.men_link === "usuarios.php"))
    throw new Error("Acceso denegado");
  const password = form.get("password");
  const confirmation = form.get("confirmation");
  if (typeof password !== "string" || password.length < 1 || password.length > 255 || password !== confirmation)
    redirect("/cuentas/amadeo?error=1");
  const normalized = password.replace(/['><\\"|()]/g, "");
  if (!normalized) redirect("/cuentas/amadeo?error=1");
  const key = await rows<RowDataPacket & { secret: string }>(
    "SELECT CAST(AES_DECRYPT(con_llavepass_users, ?) AS CHAR) AS secret FROM configuracion WHERE pk_configuracion=1",
    [process.env.CRM_SYSTEM_KEY || ""]);
  if (!key[0]?.secret) throw new Error("No se pudo leer la configuración de acceso");
  await execute("UPDATE usuario SET usu_clave=AES_ENCRYPT(?, ?) WHERE usu_login='amadeo' AND usu_activo=1 AND usu_borrado=0",
    [normalized, key[0].secret]);
  redirect("/cuentas/amadeo?updated=1");
}
