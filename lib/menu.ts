import type { RowDataPacket } from "mysql2";
import { rows } from "./db";

export type MenuItem = RowDataPacket & {
  pk_menu: number;
  men_nombre: string;
  men_link: string | null;
  fk_menu: number;
  men_orden: number;
  editableListing: number | null;
};

export async function allowedMenu(userId: number) {
  return rows<MenuItem>(
    `SELECT M.pk_menu, M.men_nombre, M.men_link, M.fk_menu, M.men_orden,
       (SELECT MAX(L.pk_listado) FROM componente C
        JOIN usuario_permiso_componente P ON P.fk_componente=C.pk_componente AND P.fk_usuario=UM.fk_usuario
        JOIN listado L ON L.fk_componente=C.pk_componente
        WHERE C.fk_menu=M.pk_menu AND C.com_activo=1 AND C.com_borrado=0 AND C.com_nivel=1
          AND P.fk_permiso IN (1,2,5,6) AND L.lis_operacion_edicion=1 AND L.lis_activo=1
          AND L.lis_borrado=0 AND L.fk_campo_bloqueo=0 AND L.lis_manual=0) editableListing
     FROM menu M INNER JOIN usuario_menu UM ON UM.fk_menu=M.pk_menu AND UM.fk_usuario=?
     WHERE M.men_borrado=0 AND M.men_activo=1 AND M.men_mostrarenmenu=1
       AND (M.men_link IS NULL OR EXISTS (
         SELECT 1 FROM componente C JOIN usuario_permiso_componente P
           ON P.fk_componente=C.pk_componente AND P.fk_usuario=UM.fk_usuario
         WHERE C.fk_menu=M.pk_menu AND C.com_nivel=1 AND C.com_activo=1
           AND C.com_borrado=0 AND P.fk_permiso IN (1,2,3,5,6)))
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
