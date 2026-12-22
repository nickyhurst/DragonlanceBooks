import mysql from "mysql2/promise";

function setting(name: string): string {
  const value = process.env[name];
  if (value === undefined) throw new Error("Missing configuration: " + name);
  return value;
}

export const pool = mysql.createPool({
  host: setting("DB_HOST"),
  user: setting("DB_USER"),
  password: setting("DB_PASSWORD"),
  database: setting("DB_NAME"),
  port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
  waitForConnections: true,
  connectionLimit: 10,
});
