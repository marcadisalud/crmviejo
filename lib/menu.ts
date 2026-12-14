import type { RowDataPacket } from "mysql2";
import { rows } from "./db";

export type MenuItem = RowDataPacket & {
  pk_menu: number;
  men_nombre: string;
  men_link: string | null;
  fk_menu: number;
  men_orden: number;
};

export async function allowedMenu(userId: number) {
  return rows<MenuItem>(
    `SELECT M.pk_menu, M.men_nombre, M.men_link, M.fk_menu, M.men_orden
     FROM menu M INNER JOIN usuario_menu UM ON UM.fk_menu=M.pk_menu AND UM.fk_usuario=?
     WHERE M.men_borrado=0 AND M.men_activo=1 AND M.men_mostrarenmenu=1
     ORDER BY M.fk_menu, M.men_orden`,
    [userId]
  );
}

export function legacyUrl(link: string | null) {
  if (!link || !/^[a-zA-Z0-9_-]+\.php(?:\?[a-zA-Z0-9_=&%-]+)?$/.test(link)) return null;
  const base = process.env.LEGACY_CRM_URL;
  if (!base) return null;
  return `${base.replace(/\/$/, "")}/${link}`;
}
