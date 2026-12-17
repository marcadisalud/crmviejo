import Link from "next/link";
import { ListObjectsV2Command, S3Client } from "@aws-sdk/client-s3";
import { requireUser } from "@/lib/auth";
import { Shell } from "@/components/shell";

const bucket = process.env.BUCKET_NAME;
const collections = ["archivosMarcadi", "archivos", "archivosDemoBenuren",
  "archivosIMED", "archivosPalex", "archivosSonoscape"];

export default async function Documents({ searchParams }: {
  searchParams: Promise<{ cursor?: string; folder?: string }>;
}) {
  const user = await requireUser();
  const query = await searchParams;
  const folder = query.folder && !query.folder.includes("..") && !query.folder.startsWith("/")
    ? query.folder.replace(/\\/g, "/") : "";
  const collection = collections.find(name => folder === name || folder.startsWith(name + "/"));
  const path = collection ? folder.replace(/\/$/, "") + "/" : "";
  let folders: string[] = [];
  let files: string[] = [];
  let cursor: string | undefined;
  if (bucket && collection) {
    const result = await new S3Client({ region: process.env.BUCKET_REGION || "us-east-1" })
      .send(new ListObjectsV2Command({
        Bucket: bucket, Prefix: path, Delimiter: "/", MaxKeys: 100,
        ContinuationToken: query.cursor,
      }));
    folders = (result.CommonPrefixes ?? []).flatMap(entry => entry.Prefix ? [entry.Prefix] : []);
    files = (result.Contents ?? []).flatMap(entry => entry.Key && entry.Key !== path ? [entry.Key] : []);
    cursor = result.NextContinuationToken;
  }
  const parent = folder.includes("/") ? folder.replace(/\/$/, "").slice(0, folder.replace(/\/$/, "").lastIndexOf("/")) : "";
  return <Shell user={user} active="/documentos">
    <h1>Documentos</h1>
    {!bucket && <p className="empty-state">El almacenamiento está pendiente de activar en Amplify.</p>}
    {folder && <Link href={"/documentos?folder="+encodeURIComponent(parent)}>← Volver a la carpeta anterior</Link>}
    <div className="surface activity">
      {!collection && collections.map(name => <Link className="module-link" key={name}
        href={"/documentos?folder="+encodeURIComponent(name)}>📁 {name}</Link>)}
      {folders.map(key => <Link className="module-link" key={key}
        href={"/documentos?folder="+encodeURIComponent(key.replace(/\/$/, ""))}>
        📁 {key.slice(path.length).replace(/\/$/, "")}</Link>)}
      {files.map(key => <Link className="module-link" key={key}
        href={"/documentos/abrir?key="+encodeURIComponent(key)} target="_blank" rel="noopener noreferrer">
        {key.slice(path.length)}</Link>)}
      {bucket && collection && !folders.length && !files.length && <p>Esta carpeta está vacía.</p>}
      {cursor && <Link href={"/documentos?"+new URLSearchParams({folder,cursor})}>Más documentos</Link>}
    </div>
  </Shell>;
}
