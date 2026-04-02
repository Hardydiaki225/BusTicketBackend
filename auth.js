const express = require("express");
const router = express.Router();
const db = require("./database");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const SECRET = "busticket_secret_2026";

// POST /api/auth/register
router.post("/register", async (req, res) => {
    try {
        const { nom, prenom, email, telephone, mot_de_passe } = req.body;

        if (!nom || !prenom || !mot_de_passe) {
            return res.status(400).json({ error: "Nom, prenom et mot de passe sont obligatoires" });
        }

        if (!email && !telephone) {
            return res.status(400).json({ error: "Email ou telephone est obligatoire" });
        }

        const hashedPassword = await bcrypt.hash(mot_de_passe, 10);

        const [result] = await db.execute(
            "INSERT INTO users (nom, prenom, email, telephone, mot_de_passe) VALUES (?, ?, ?, ?, ?)",
            [nom, prenom, email || null, telephone || null, hashedPassword]
        );

        const token = jwt.sign(
            { id: result.insertId, nom, prenom, email, telephone },
            SECRET,
            { expiresIn: "30d" }
        );

        res.json({
            success: true,
            token,
            user: { id: result.insertId, nom, prenom, email, telephone }
        });

    } catch (err) {
        if (err.code === "ER_DUP_ENTRY") {
            return res.status(400).json({ error: "Email ou telephone deja utilise" });
        }
        res.status(500).json({ error: err.message });
    }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
    try {
        const { identifiant, mot_de_passe } = req.body;

        if (!identifiant || !mot_de_passe) {
            return res.status(400).json({ error: "Identifiant et mot de passe obligatoires" });
        }

        const [rows] = await db.execute(
            "SELECT * FROM users WHERE email = ? OR telephone = ?",
            [identifiant, identifiant]
        );

        if (rows.length === 0) {
            return res.status(401).json({ error: "Utilisateur non trouve" });
        }

        const user = rows[0];
        const passwordOk = await bcrypt.compare(mot_de_passe, user.mot_de_passe);

        if (!passwordOk) {
            return res.status(401).json({ error: "Mot de passe incorrect" });
        }

        const token = jwt.sign(
            { id: user.id, nom: user.nom, prenom: user.prenom, email: user.email, telephone: user.telephone },
            SECRET,
            { expiresIn: "30d" }
        );

        res.json({
            success: true,
            token,
            user: { id: user.id, nom: user.nom, prenom: user.prenom, email: user.email, telephone: user.telephone }
        });

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;