import mysql, { type RowDataPacket } from "mysql2/promise";
import { rdsCa } from "./rds-ca";

let pool: ReturnType<typeof mysql.createPool>;

function getPool() {
  if (pool) return pool;
  const production = process.env.NODE_ENV === "production" && !process.env.APP_URL?.startsWith("http://127.0.0.1");
  if (production && (!process.env.DB_HOST || !process.env.DB_USER || !process.env.DB_PASSWORD || !process.env.DB_NAME)) {
    throw new Error("Falta la configuración de MariaDB para el entorno publicado.");
  }

  const host = process.env.DB_HOST || "127.0.0.1";
  const isVirginiaRds = host.endsWith(".us-east-1.rds.amazonaws.com");
  const certificate = process.env.DB_SSL_CA?.replace(/\\n/g, "\n") || (isVirginiaRds ? rdsCa : undefined);

  pool = mysql.createPool({
    host,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "crm_marcadi",
    ssl: certificate ? { ca: certificate, rejectUnauthorized: true, verifyIdentity: true } : undefined,
    waitForConnections: true,
    connectionLimit: 4,
    dateStrings: true,
  });
  return pool;
}

export async function rows<T extends RowDataPacket>(sql: string, values: (string | number | null)[] = []): Promise<T[]> {
  const [result] = await getPool().execute<T[]>(sql, values);
  return result;
}

export async function execute(sql: string, values: (string | number | null)[] = []) {
  return getPool().execute(sql, values);
}
