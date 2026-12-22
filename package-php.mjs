import { cpSync, mkdirSync, copyFileSync } from "node:fs";

mkdirSync("deploy/api", { recursive: true });
cpSync("client/dist", "deploy", { recursive: true });
cpSync("server/public/covers", "deploy/covers", { recursive: true });
copyFileSync("api/owner.php", "deploy/api/owner.php");
copyFileSync("api/books.php", "deploy/api/books.php");
