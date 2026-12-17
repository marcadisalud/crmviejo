import type { RowDataPacket } from "mysql2";
import catalog from "./catalog.json";
import { rows } from "./db";

const simple = new Set(["formapago","tipo_incidencia","tipo_maquina","tipo_suministro","tipo_baja","tipo_elemento","tipo_materialcorporativo","motivocancelacion","estadoseguimiento","financiacion"]);

export async function catalogPermissions(userId:number, menuId:number) {
  const [entry] = await rows<RowDataPacket>(`SELECT m.men_link, p.fk_permiso permission, l.lis_operacion_alta alta,
    l.lis_operacion_edicion editar, l.lis_operacion_eliminado eliminar
    FROM usuario_menu u JOIN menu m ON m.pk_menu=u.fk_menu
    JOIN componente c ON c.fk_menu=m.pk_menu AND c.com_nivel=1 AND c.com_activo=1 AND c.com_borrado=0
    JOIN listado l ON l.fk_componente=c.pk_componente AND l.lis_activo=1 AND l.lis_borrado=0
    JOIN usuario_permiso_componente p ON p.fk_componente=c.pk_componente AND p.fk_usuario=u.fk_usuario
    WHERE u.fk_usuario=? AND m.pk_menu=? AND m.men_activo=1 AND m.men_borrado=0 AND m.men_mostrarenmenu=1 LIMIT 1`,[userId,menuId]);
  if (!entry || !Object.hasOwn(catalog,entry.men_link)) return null;
  const spec = catalog[entry.men_link as keyof typeof catalog];
  if (!simple.has(spec.table)) return null;
  return {
    spec, active:spec.name.replace(/_nombre$/,"_activo"),
    create:Boolean(entry.alta && [1,5].includes(entry.permission)),
    edit:Boolean(entry.editar && [1,2,5,6].includes(entry.permission)),
    remove:Boolean(entry.eliminar && spec.deleted && [1,6].includes(entry.permission))
  };
}
