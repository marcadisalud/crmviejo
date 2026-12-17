import Link from "next/link";
import type { RowDataPacket } from "mysql2";
import { rows } from "@/lib/db";
import type { MenuItem } from "@/lib/menu";

const scope = `JOIN usuario_franquicia F ON F.fk_franquicia=C.fk_franquicia
  JOIN usuario U ON U.pk_usuario=F.fk_usuario AND U.usu_activo=1 AND U.usu_root=1 AND U.usu_borrado=0
  WHERE U.pk_usuario=?`;

type Props = {item:MenuItem;userId:number;query:{year?:string;page?:string}};

export async function Report({item,userId,query}:Props) {
  const back = <Link className="back-link" href="/modulos">← Módulos</Link>;
  if (item.men_link==="combinacliente.php") {
    const page = Math.max(1,Math.min(100000,parseInt(query.page ?? "1",10)||1));
    const groups = await rows<RowDataPacket>(`SELECT TRIM(C.cli_email) email, COUNT(*) total
      FROM cliente C ${scope} AND C.cli_borrado=0 AND TRIM(C.cli_email) LIKE '%@%'
      GROUP BY TRIM(C.cli_email) HAVING COUNT(*)>1 ORDER BY total DESC,email LIMIT 26 OFFSET ?`,
      [userId,(page-1)*25]);
    return <>{back}<h1>Revisar clientas duplicadas</h1>
      <p>Revisa las fichas que comparten un correo electrónico.</p>
      <div className="surface activity">{groups.slice(0,25).map(row =>
        <Link key={row.email} className="module-link" href={"/clientes?"+new URLSearchParams({q:row.email})}>
          {row.email} · {row.total} fichas</Link>)}
        {!groups.length && <p>Sin coincidencias.</p>}
        <nav className="pagination">{page>1 && <Link href={"?page="+(page-1)}>Anterior</Link>}
          Página {page}{groups.length>25 && <Link href={"?page="+(page+1)}>Siguiente</Link>}</nav>
      </div></>;
  }
  const current = new Date().getFullYear();
  const year = Number(query.year);
  const selected = Number.isInteger(year) && year>=1900 && year<=current+1 ? year : current;
  const sales = item.men_link==="graficas_ventas.php";
  const funnel = item.men_link==="embudo_conversion.php";
  const appointments = item.men_link==="graficas_citas.php";
  const source = sales ? "venta" : appointments ? "evento" : "cliente";
  const date = sales ? "ven_fecha" : appointments ? "eve_fecha" : "cli_fechacreacion";
  const deleted = sales ? "ven_borrado" : appointments ? "eve_borrado" : "cli_borrado";
  const period = funnel ? "S.estcli_orden, S.estcli_nombre" : "MONTH(C."+date+")";
  const result = await rows<RowDataPacket>(`SELECT ${funnel ? period : period+" AS monthNumber"}, ${sales ? "SUM(C.ven_total)" : "COUNT(*)"} total
    FROM ${source} C ${funnel ? "JOIN estadocliente S ON S.pk_estadocliente=C.fk_estadocliente AND S.estcli_embudo=1" : ""}
    ${scope} AND C.${deleted}=0 AND C.${date}>=? AND C.${date}<?
    GROUP BY ${period} ORDER BY 1`,[userId,selected+"-01-01",(selected+1)+"-01-01"]);
  const points = funnel ? result.map(row=>({name:row.estcli_nombre,value:Number(row.total)})) :
    Array.from({length:12},(_,i)=>({
      name:new Date(selected,i,1).toLocaleString("es-ES",{month:"long"}),
      value:Number(result.find(row=>Number(row.monthNumber)===i+1)?.total ?? 0)
    }));
  const max = Math.max(1,...points.map(point=>Math.abs(point.value)));
  return <>{back}<h1>{item.men_nombre}</h1>
    <form className="search-form surface module-search"><label htmlFor="year">Año</label>
      <input id="year" type="number" min="1900" max={current+1} name="year" defaultValue={selected}/>
      <button>Consultar</button></form>
    <section className="surface activity">
      <h2>{funnel ? "Clientas por estado del embudo" : sales ? "Importe de ventas" : appointments ? "Citas por mes" : "Nuevas clientas por mes"}</h2>
      {!result.length && <p>Sin datos para este año.</p>}
      {points.map(point=><div key={point.name} className="report-line">
        <span>{point.name}</span><meter min={0} max={max} value={Math.abs(point.value)} aria-label={point.name}/>
        <strong>{point.value.toLocaleString("es-ES",{minimumFractionDigits:sales ? 2 : 0})}</strong>
      </div>)}
    </section></>;
}
