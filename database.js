const mysql = require("mysql2/promise");

const pool = mysql.createPool({
    host: "localhost",
    user: "root",
    password: "",
    database: "busticket_db",
    waitForConnections: true,
    connectionLimit: 10,
    authPlugins: undefined,
    socketPath: undefined
});

pool.getConnection()
    .then(conn => {
        console.log("✅ Connecte a MySQL busticket_db");
        conn.release();
    })
    .catch(err => {
        console.error("❌ Erreur MySQL:", err.message);
    });

module.exports = pool;