import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { rows } from "./db";
import type { RowDataPacket } from "mysql2";

type User = { id: number; name: string; login: string; root: boolean };
type UserRow = RowDataPacket & { pk_usuario: number; usu_nombre: string; usu_login: string; usu_root: number };
function sessionSecret() {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) throw new Error("SESSION_SECRET debe tener al menos 32 caracteres.");
  return value;
}

function signature(value: string) {
  return createHmac("sha256", sessionSecret()).update(value).digest("hex");
}

export async function currentUser(): Promise<User | null> {
  const raw = (await cookies()).get("marcadi_session")?.value;
  if (!raw) return null;
  const [payload, received] = raw.split(".");
  if (!payload || !received || received.length !== 64) return null;
  const expected = signature(payload);
  if (!timingSafeEqual(Buffer.from(received), Buffer.from(expected))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString()) as User & { expires: number };
    if (data.expires < Date.now()) return null;
    const active = await rows<RowDataPacket & { usu_root: number }>(
      `SELECT U.usu_root FROM usuario U JOIN tipo_usuario T ON T.pk_tipo_usuario=U.fk_tipo_usuario
       WHERE U.pk_usuario=? AND U.usu_activo=1 AND U.usu_borrado=0
         AND T.tipusu_accesopanel=1 AND T.tipusu_activo=1
         AND (U.usu_fecha_finacceso IS NULL OR U.usu_fecha_finacceso='0000-00-00' OR U.usu_fecha_finacceso>=CURRENT_DATE()) LIMIT 1`,
      [data.id]
    );
    if (!active.length) return null;
    return { id: data.id, name: data.name, login: data.login, root: active[0].usu_root === 1 };
  } catch {
    return null;
  }
}

export async function requireUser() {
  const user = await currentUser();
  if (!user) redirect("/login");
  return user;
}

export async function authenticate(login: string, password: string): Promise<User | null> {
  // El formulario PHP elimina estos caracteres antes de comparar el cifrado AES.
  const legacyLogin = login.trim().replace(/['><\\"|()]/g, "");
  const legacyPassword = password.replace(/['><\\"|()]/g, "");
  const key = await rows<RowDataPacket & { secret: string }>(
    "SELECT CAST(AES_DECRYPT(con_llavepass_users, ?) AS CHAR) AS secret FROM configuracion WHERE pk_configuracion=1",
    [process.env.CRM_SYSTEM_KEY || ""]
  );
  if (!key[0]?.secret) throw new Error("No se pudo leer la configuración de acceso.");
  const users = await rows<UserRow>(
    `SELECT pk_usuario, usu_nombre, usu_login, usu_root FROM usuario
     JOIN tipo_usuario T ON T.pk_tipo_usuario=usuario.fk_tipo_usuario
     WHERE usu_login=? AND usu_clave=AES_ENCRYPT(?,?) AND usu_activo=1 AND usu_borrado=0
       AND T.tipusu_accesopanel=1 AND T.tipusu_activo=1
       AND (usu_fecha_finacceso IS NULL OR usu_fecha_finacceso='0000-00-00' OR usu_fecha_finacceso>=CURRENT_DATE()) LIMIT 1`,
    [legacyLogin, legacyPassword, key[0].secret]
  );
  const user = users[0];
  return user ? { id: user.pk_usuario, name: user.usu_nombre, login: user.usu_login, root: user.usu_root === 1 } : null;
}

export async function setSession(user: User) {
  const payload = Buffer.from(JSON.stringify({ ...user, expires: Date.now() + 8 * 60 * 60 * 1000 })).toString("base64url");
  (await cookies()).set("marcadi_session", `${payload}.${signature(payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.APP_URL?.startsWith("https://") || false,
    path: "/",
    maxAge: 8 * 60 * 60,
  });
}

export async function clearSession() {
  (await cookies()).delete("marcadi_session");
}
