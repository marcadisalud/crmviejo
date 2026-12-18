import Link from "next/link";
import { ListObjectsV2Command, S3Client } from "@aws-sdk/client-s3";
import { requireUser } from "@/lib/auth";
import { notFound } from "next/navigation";
import { allowedMenu } from "@/lib/menu";
import { Shell } from "@/components/shell";

const bucket = process.env.BUCKET_NAME;
const collections = ["archivosMarcadi", "archivos", "archivosDemoBenuren",
  "archivosIMED", "archivosPalex", "archivosSonoscape"];

export default async function Documents({ searchParams }: {
  searchParams: Promise<{ cursor?: string; folder?: string; q?: string }>;
}) {
  const user = await requireUser();
  if (!user.root && !(await allowedMenu(user.id)).some(item => item.men_link === "archivos.php")) notFound();
  const visibleCollections = user.root ? collections : ["archivosMarcadi"];
  const query = await searchParams;
  const folder = query.folder && !query.folder.includes("..") && !query.folder.startsWith("/")
    ? query.folder.replace(/\\/g, "/") : "";
  const collection = visibleCollections.find(name => folder === name || folder.startsWith(name + "/"));
  const path = collection ? folder.replace(/\/$/, "") + "/" : "";
  const search = String(query.q ?? "").trim().slice(0, 100);
  const normalize = (value: string) => value.normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").toLowerCase();
  let folders: string[] = [];
  let files: string[] = [];
  let cursor: string | undefined;
  if (bucket && collection) {
    const client = new S3Client({ region: process.env.BUCKET_REGION || "us-east-1" });
    let nextToken = search ? undefined : query.cursor;
    do {
      const result = await client.send(new ListObjectsV2Command({
        Bucket: bucket, Prefix: path, Delimiter: "/", MaxKeys: search ? 1000 : 100,
        ContinuationToken: nextToken,
      }));
      folders.push(...(result.CommonPrefixes ?? []).flatMap(entry => entry.Prefix ? [entry.Prefix] : []));
      files.push(...(result.Contents ?? []).flatMap(entry => entry.Key && entry.Key !== path ? [entry.Key] : []));
      nextToken = result.NextContinuationToken;
      if (!search) {
        cursor = nextToken;
        break;
      }
    } while (nextToken);
    if (search) {
      folders = folders.filter(key => normalize(key.slice(path.length)).includes(normalize(search)));
      files = files.filter(key => normalize(key.slice(path.length)).includes(normalize(search)));
    }
  }
  const totalMatches = folders.length + files.length;
  if (search) {
    folders = folders.slice(0, 200);
    files = files.slice(0, Math.max(0, 200 - folders.length));
  }
  const parent = folder.includes("/") ? folder.replace(/\/$/, "").slice(0, folder.replace(/\/$/, "").lastIndexOf("/")) : "";
  return <Shell user={user} active="/documentos">
    <h1>Documentos</h1>
    {!bucket && <p className="empty-state">El almacenamiento está pendiente de activar en Amplify.</p>}
    {folder && <Link href={"/documentos?folder="+encodeURIComponent(parent)}>← Volver a la carpeta anterior</Link>}
    {collection && <form className="search-form surface module-search" action="/documentos">
      <input type="hidden" name="folder" value={folder}/>
      <input name="q" defaultValue={search} aria-label="Buscar en esta carpeta"
        placeholder="Buscar carpeta o archivo por nombre"/>
      <button>Buscar</button>
      {search && <Link href={"/documentos?folder="+encodeURIComponent(folder)}>Limpiar</Link>}
    </form>}
    {search && totalMatches > 200 && <p role="status">Hay {totalMatches} coincidencias. Escribe más letras para acotar la búsqueda.</p>}
    <div className="surface activity">
      {!collection && visibleCollections.map(name => <Link className="module-link" key={name}
        href={"/documentos?folder="+encodeURIComponent(name)}>📁 {name}</Link>)}
      {folders.map(key => <Link className="module-link" key={key}
        href={"/documentos?folder="+encodeURIComponent(key.replace(/\/$/, ""))}>
        📁 {key.slice(path.length).replace(/[\\/]$/, "")}</Link>)}
      {files.map(key => <Link className="module-link" key={key}
        href={"/documentos/abrir?key="+encodeURIComponent(key)} target="_blank" rel="noopener noreferrer">
        {key.slice(path.length)}</Link>)}
      {bucket && collection && !folders.length && !files.length && <p>{search ? "Sin coincidencias." : "Esta carpeta está vacía."}</p>}
      {cursor && <Link href={"/documentos?"+new URLSearchParams({folder,cursor})}>Más documentos</Link>}
    </div>
  </Shell>;
}
