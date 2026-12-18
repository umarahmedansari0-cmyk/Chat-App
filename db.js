import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;

const db = new Pool({
    user: "postgres",
    host: "localhost",
    database: "Nexora",
    password: "123456",
    port: 5432
});

db.on("connect", () => {
    console.log("PostgreSQL Database Connected");
});

db.on("error", (error) => {
    console.error("PostgreSQL Error:", error);
});

export default db;