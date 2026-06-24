const express = require("express");
const jwt = require("jsonwebtoken");
const pool = require("../db");
const router = express.Router();

// ─── LOGIN ───────────────────────────────────────────────
router.post("/login", async (req, res) => {
  const { username, password } = req.body;

  try {
    // Check admin credentials from DB
    const adminResult = await pool.query(
      "SELECT * FROM admin_credentials WHERE id = 1"
    );
    const admin = adminResult.rows[0];

    if (username === admin.username && password === admin.password) {
      const token = jwt.sign(
        { username, role: "admin" },
        process.env.JWT_SECRET,
        { expiresIn: "8h" }
      );
      return res.json({ token, role: "admin" });
    }

    // Doctor login — email as username, phone as password
    const doctorResult = await pool.query(
      "SELECT * FROM doctors WHERE email = $1 AND phone = $2",
      [username, password]
    );
    if (doctorResult.rows.length === 0) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
    const doctor = doctorResult.rows[0];
    const token = jwt.sign(
      { id: doctor.id, full_name: doctor.full_name, role: "doctor" },
      process.env.JWT_SECRET,
      { expiresIn: "8h" }
    );
    return res.json({ token, role: "doctor", doctor });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── UPDATE ADMIN CREDENTIALS ────────────────────────────
router.put("/update-admin", async (req, res) => {
  const { currentPassword, newUsername, newPassword } = req.body;

  try {
    // Get current credentials from DB
    const result = await pool.query(
      "SELECT * FROM admin_credentials WHERE id = 1"
    );
    const admin = result.rows[0];

    // Verify current password
    if (currentPassword !== admin.password) {
      return res.status(401).json({ error: "Current password is incorrect." });
    }

    // Update in DB
    const updatedUsername = newUsername || admin.username;
    const updatedPassword = newPassword || admin.password;

    await pool.query(
      "UPDATE admin_credentials SET username = $1, password = $2, updated_at = NOW() WHERE id = 1",
      [updatedUsername, updatedPassword]
    );

    res.json({ message: "Credentials updated successfully." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;