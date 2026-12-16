import "dotenv/config";
import { app, prisma } from "./app";
const port = Number(process.env.PORT || process.env.API_PORT || 4000);
const server = app.listen(port, () => console.log(JSON.stringify({ level: "info", message: "PropertySphere API listening", port })));
async function shutdown() { server.close(async () => { await prisma.$disconnect(); process.exit(0); }); }
process.on("SIGTERM", shutdown); process.on("SIGINT", shutdown);
