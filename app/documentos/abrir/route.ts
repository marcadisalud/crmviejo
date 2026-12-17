import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { currentUser } from "@/lib/auth";

export async function GET(request: Request) {
  if (!await currentUser()) return new Response("Acceso denegado", { status: 401 });
  const bucket = process.env.BUCKET_NAME;
  const key = new URL(request.url).searchParams.get("key");
  if (!bucket || !key || !key.startsWith("archivosMarcadi/") ||
    key.includes("..") || key.includes("\\") || key.endsWith("/")) {
    return new Response("Documento no disponible", { status: 404 });
  }
  const url = await getSignedUrl(
    new S3Client({ region: process.env.BUCKET_REGION || "us-east-1" }),
    new GetObjectCommand({ Bucket: bucket, Key: key }), { expiresIn: 60 },
  );
  return Response.redirect(url, 302);
}
