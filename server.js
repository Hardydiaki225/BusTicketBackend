const express = require("express");
const cors = require("cors");
const db = require("./database");
const authRoutes = require("./auth");

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);

// GET /api/trajets
app.get("/api/trajets", async (req, res) => {
    try {
        const { depart, arrivee, date } = req.query;
        const [rows] = await db.execute(
            "SELECT * FROM trajets WHERE ville_depart = ? AND ville_arrivee = ?",
            [depart, arrivee]
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/trajets/:id/sieges
app.get("/api/trajets/:id/sieges", async (req, res) => {
    try {
        const [reservations] = await db.execute(
            "SELECT numero_siege FROM reservations WHERE trajet_id = ?",
            [req.params.id]
        );
        const siegesOccupes = reservations.map(r => r.numero_siege);
        const sieges = Array.from({length: 32}, (_, i) => ({
            numero: i + 1,
            occupe: siegesOccupes.includes(i + 1)
        }));
        res.json(sieges);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/reservations
app.post("/api/reservations", async (req, res) => {
    try {
        const { trajet_id, numero_siege, nom, prenom, telephone } = req.body;

        const [dejaPris] = await db.execute(
            "SELECT * FROM reservations WHERE trajet_id = ? AND numero_siege = ?",
            [trajet_id, numero_siege]
        );

        if (dejaPris.length > 0) {
            return res.status(400).json({ error: "Ce siege est deja pris" });
        }

        const code = "TKT-" + Math.floor(100000 + Math.random() * 900000);

        const [result] = await db.execute(
            "INSERT INTO reservations (trajet_id, numero_siege, nom, prenom, telephone, code_ticket, statut, montant) VALUES (?, ?, ?, ?, ?, ?, 'EN_ATTENTE', 3500)",
            [trajet_id, numero_siege, nom, prenom, telephone, code]
        );

        await db.execute(
            "UPDATE trajets SET places_disponibles = places_disponibles - 1 WHERE id = ?",
            [trajet_id]
        );

        res.json({
            id: result.insertId,
            codeTicket: code,
            montantTotal: 3500,
            date: new Date().toLocaleDateString("fr-FR")
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/paiements
app.post("/api/paiements", async (req, res) => {
    try {
        const { reservation_id } = req.body;
        await db.execute(
            "UPDATE reservations SET statut = 'CONFIRME' WHERE id = ?",
            [reservation_id]
        );
        res.json({ success: true, transactionId: "TXN-" + Date.now() });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/reservations/:code
app.get("/api/reservations/:code", async (req, res) => {
    try {
        const [rows] = await db.execute(
            "SELECT * FROM reservations WHERE code_ticket = ?",
            [req.params.code]
        );
        if (rows.length === 0) return res.status(404).json({ error: "Ticket non trouve" });
        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

const PORT = 3000;
app.listen(PORT, "0.0.0.0", () => {
    console.log("✅ BusTicket API sur http://localhost:" + PORT);
    console.log("📱 Android emulateur: http://10.0.2.2:" + PORT);
});