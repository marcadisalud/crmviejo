import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { currentUser } from "@/lib/auth";

const collections = ["archivosMarcadi", "archivos", "archivosDemoBenuren",
  "archivosIMED", "archivosPalex", "archivosSonoscape"];

export async function GET(request: Request) {
  const user = await currentUser();
  if (!user?.root) return new Response("Acceso denegado", { status: 403 });
  const bucket = process.env.BUCKET_NAME;
  const key = new URL(request.url).searchParams.get("key");
  if (!bucket || !key || !collections.some(name => key.startsWith(name + "/")) ||
    key.includes("..") || key.includes("\\") || key.endsWith("/")) {
    return new Response("Documento no disponible", { status: 404 });
  }
  const url = await getSignedUrl(
    new S3Client({ region: process.env.BUCKET_REGION || "us-east-1" }),
    new GetObjectCommand({ Bucket: bucket, Key: key }), { expiresIn: 60 },
  );
  return Response.redirect(url, 302);
}
