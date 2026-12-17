import Link from "next/link";
import { notFound } from "next/navigation";
import { Search } from "lucide-react";
import type { RowDataPacket } from "mysql2";
import type { MenuItem } from "@/lib/menu";
import { editableFields, findListing } from "@/lib/listings";
import { saveListing } from "../actions";
import { rows } from "@/lib/db";

type Query = { q?:string; page?:string; record?:string; sort?:string; order?:string; status?:string };

function label(field:string) {
  const name = field.replace(/^[^_]+_/, "").replaceAll("_"," ")
    .replace(/^fecha(?! )/, "fecha ").replace(/^nombre(?! )/, "nombre ")
    .replace(/creacion/g,"creación").replace(/telefono/g,"teléfono").trim();
  return name.charAt(0).toUpperCase()+name.slice(1);
}

function display(value:unknown) {
  if (value == null || value === "") return "—";
  return String(value).replace(/^(\d{4})-(\d{2})-(\d{2})(?= |$)/,"$3/$2/$1");
}

export async function Listing({userId,item,query}: {userId:number;item:MenuItem;query:Query}) {
  const spec = findListing(item);
  if (!spec) notFound();
  const {id,fields,table,filters} = spec;
  const term = String(query.q ?? "").trim().slice(0,100);
  const page = Math.max(1,Math.min(100000,parseInt(query.page ?? "1",10)||1));
  const sort = fields.find(field => field === query.sort) ?? id;
  const order = query.order === "asc" ? "ASC" : "DESC";
  const record = query.record;
  const editable = editableFields(item);
  const values: (string|number)[] = [userId];
  const where = ["U.usu_activo=1","U.usu_borrado=0","U.usu_root=1", ...filters];
  if (record) {
    where.push("C."+id+"=?");
    values.push(record);
  } else if (term) {
    const matches = [id,...fields].map(field => "C."+field+" LIKE ?");
    where.push("("+matches.join(" OR ")+")");
    values.push(...matches.map(() => "%"+term+"%"));
  }
  const columns = [id,...fields].map(field => "C."+field);
  const data = await rows<RowDataPacket>(`SELECT ${columns.join(", ")}
    FROM ${table} C JOIN usuario U ON U.pk_usuario=?
    WHERE ${where.join(" AND ")}
    ORDER BY C.${sort} ${order}, C.${id} DESC LIMIT 26 OFFSET ?`,
    [...values,record ? 0 : (page-1)*25]);
  const href = (extra:Record<string,string>) => "/modulos/"+item.pk_menu+"?"+
    new URLSearchParams({q:term,page:String(page),sort,order:order.toLowerCase(),...extra});
  if (record && !data.length) notFound();
  return <>
    <div className="module-heading"><div>
      <Link className="back-link" href={record ? href({}) : "/modulos"}>← {record ? item.men_nombre : "Módulos"}</Link>
      <h1>{item.men_nombre}{record && " #"+record}</h1>
    </div></div>
    {record && query.status==="saved" && <p role="status">Cambios guardados.</p>}
    {record && query.status==="conflict" && <p role="alert">La ficha cambió. Revisa los datos actuales antes de guardar.</p>}
    {record && query.status==="invalid" && <p role="alert">Revisa el nombre y la longitud de los campos.</p>}
    {record && editable.length>0 && <details className="surface activity">
      <summary>Editar ficha</summary>
      <form className="form-stack" action={saveListing.bind(null,item.pk_menu,record)}>
        {editable.map(({field,limit}) => <label key={field}>{label(field)}
          <input type="hidden" name={"before_"+field} value={data[0][field] ?? ""}/>
          {limit>255 ? <textarea name={field} maxLength={limit} defaultValue={data[0][field] ?? ""}/> :
            <input name={field} maxLength={limit} required={field.endsWith("_nombre")} defaultValue={data[0][field] ?? ""}/>}
        </label>)}
        <button className="primary-button">Guardar cambios</button>
      </form>
    </details>}
    {record ? <dl className="surface activity detail-grid">
      {fields.map(field => <div key={field}><dt className="muted">{label(field)}</dt>
        <dd style={{margin:"6px 0",overflowWrap:"anywhere",whiteSpace:"pre-wrap"}}>{display(data[0][field])}</dd></div>)}
    </dl> : <div className="surface directory">
      <form className="search-form"><Search size={18}/><input aria-label="Buscar registros" placeholder="Buscar por código o datos de la ficha" name="q" defaultValue={term}/>
        <button>Buscar</button>{term && <Link href={"/modulos/"+item.pk_menu}>Limpiar</Link>}
      </form>
      <div className="table-wrap"><table><thead><tr>
        {[id,...fields.slice(0,4)].map(field => <th key={field}>
          <Link prefetch={false} href={href({page:"1",sort:field,order:sort===field && order==="ASC"?"desc":"asc"})}>
            {field===id?"Código":label(field)}{sort===field && (order==="ASC"?" ↑":" ↓")}</Link>
        </th>)}
      </tr></thead><tbody>{data.slice(0,25).map(row => <tr key={row[id]}>
        <td><Link className="record-name" prefetch={false} href={href({record:String(row[id])})}>Ver #{row[id]}</Link></td>
        {fields.slice(0,4).map(field => <td key={field}>{display(row[field]).slice(0,100)}</td>)}
      </tr>)}</tbody></table></div>
      {!data.length && <p className="empty-state">Sin resultados</p>}
      <nav className="pagination">Página {page}<div>
        {page>1 && <Link href={href({page:String(page-1)})}>Anterior</Link>}
        {data.length>25 && <Link href={href({page:String(page+1)})}>Siguiente</Link>}
      </div></nav>
    </div>}
  </>;
}
