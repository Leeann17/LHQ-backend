const express = require("express");
const cors = require("cors");
const pool = require("./db");
const createTables = require("./schema");
const authRouter = require("./auth");

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());
app.use("/auth", authRouter);

// ─── APPOINTMENTS ───────────────────────────────────────
app.get("/appointments", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM appointments ORDER BY created_at DESC");
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/appointments", async (req, res) => {
  try {
    const { patient, hospital, date, time, doctor_id } = req.body;

    if (doctor_id) {
      const conflict = await pool.query(
        "SELECT id FROM appointments WHERE doctor_id = $1 AND date = $2 AND time = $3 AND status != 'Cancelled'",
        [doctor_id, date, time]
      );
      if (conflict.rows.length > 0) {
        return res.status(400).json({ error: "This time slot is already booked." });
      }
    }

    const result = await pool.query(
      "INSERT INTO appointments (patient, hospital, date, time, status, doctor_id) VALUES ($1, $2, $3, $4, 'Pending', $5) RETURNING *",
      [patient, hospital, date, time, doctor_id || null]
    );

    const doc = doctor_id
      ? await pool.query("SELECT full_name FROM doctors WHERE id = $1", [doctor_id])
      : null;
    const docName = doc?.rows[0]?.full_name ? `Dr ${doc.rows[0].full_name}` : "No doctor assigned";
    await pool.query(
      "INSERT INTO notifications (message) VALUES ($1)",
      [`New appointment for ${patient} — ${docName} on ${date} at ${time}`]
    );

    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/appointments/:id", async (req, res) => {
  try {
    const { patient, hospital, date, time } = req.body;
    const result = await pool.query(
      "UPDATE appointments SET patient = $1, hospital = $2, date = $3, time = $4 WHERE id = $5 RETURNING *",
      [patient, hospital, date, time, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/appointments/:id/status", async (req, res) => {
  try {
    const { status } = req.body;
    const result = await pool.query(
      "UPDATE appointments SET status = $1 WHERE id = $2 RETURNING *",
      [status, req.params.id]
    );
    const appt = result.rows[0];
    await pool.query(
      "INSERT INTO notifications (message) VALUES ($1)",
      [`Appointment for ${appt.patient} on ${appt.date} at ${appt.time} marked as ${status}`]
    );
    res.json(appt);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/appointments/:id", async (req, res) => {
  try {
    await pool.query("DELETE FROM appointments WHERE id = $1", [req.params.id]);
    res.json({ message: "Appointment deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── NOTIFICATIONS ───────────────────────────────────────
app.get("/notifications", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM notifications ORDER BY created_at DESC LIMIT 20"
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/notifications/read-all", async (req, res) => {
  try {
    await pool.query("UPDATE notifications SET is_read = true");
    res.json({ message: "All marked as read" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/notifications/:id/read", async (req, res) => {
  try {
    await pool.query("UPDATE notifications SET is_read = true WHERE id = $1", [req.params.id]);
    res.json({ message: "Marked as read" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── HOSPITALS ───────────────────────────────────────────
app.get("/hospitals", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM hospitals ORDER BY id ASC");
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/hospitals", async (req, res) => {
  try {
    const { name, beds, lat, lng, max_beds, current_patients } = req.body;
    const result = await pool.query(
      "INSERT INTO hospitals (name, beds, lat, lng, max_beds, current_patients) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *",
      [name, beds, lat, lng, max_beds || beds, current_patients || 0]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/hospitals/:id/capacity", async (req, res) => {
  try {
    const { current_patients } = req.body;
    const result = await pool.query(
      "UPDATE hospitals SET current_patients = $1 WHERE id = $2 RETURNING *",
      [current_patients, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/hospitals/:id", async (req, res) => {
  try {
    await pool.query("DELETE FROM hospitals WHERE id = $1", [req.params.id]);
    res.json({ message: "Hospital deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── PATIENTS ────────────────────────────────────────────
app.get("/patients", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM patients ORDER BY created_at DESC");
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/patients", async (req, res) => {
  try {
    const { full_name, phone, email, gender, age } = req.body;
    const result = await pool.query(
      "INSERT INTO patients (full_name, phone, email, gender, age) VALUES ($1, $2, $3, $4, $5) RETURNING *",
      [full_name, phone, email, gender, age]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/patients/:id", async (req, res) => {
  try {
    const { full_name, phone, email, gender, age } = req.body;
    const result = await pool.query(
      "UPDATE patients SET full_name = $1, phone = $2, email = $3, gender = $4, age = $5 WHERE id = $6 RETURNING *",
      [full_name, phone, email, gender, age, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/patients/:id", async (req, res) => {
  try {
    await pool.query("DELETE FROM patients WHERE id = $1", [req.params.id]);
    res.json({ message: "Patient deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── DOCTORS ─────────────────────────────────────────────
app.get("/doctors", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM doctors ORDER BY created_at DESC");
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/doctors", async (req, res) => {
  try {
    const { full_name, specialization, phone, email, status } = req.body;
    const result = await pool.query(
      "INSERT INTO doctors (full_name, specialization, phone, email, status) VALUES ($1, $2, $3, $4, $5) RETURNING *",
      [full_name, specialization, phone, email, status]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/doctors/:id", async (req, res) => {
  try {
    const { full_name, specialization, phone, email, status } = req.body;
    const result = await pool.query(
      "UPDATE doctors SET full_name = $1, specialization = $2, phone = $3, email = $4, status = $5 WHERE id = $6 RETURNING *",
      [full_name, specialization, phone, email, status, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/doctors/:id", async (req, res) => {
  try {
    await pool.query("DELETE FROM doctors WHERE id = $1", [req.params.id]);
    res.json({ message: "Doctor deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── DOCTOR SCHEDULES ─────────────────────────────────────
app.get("/doctors/availability", async (req, res) => {
  try {
    const { doctor_id, day, time } = req.query;
    const result = await pool.query(
      `SELECT * FROM doctor_schedules 
       WHERE doctor_id = $1 
       AND day_of_week = $2 
       AND start_time <= $3 
       AND end_time >= $3`,
      [doctor_id, day, time]
    );
    res.json({ available: result.rows.length > 0 });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/doctors/:id/available-slots", async (req, res) => {
  try {
    const { date } = req.query;
    if (!date) return res.status(400).json({ error: "date query param required" });

    const dayOfWeek = new Date(date).toLocaleDateString("en-US", { weekday: "long" });

    const schedule = await pool.query(
      "SELECT * FROM doctor_schedules WHERE doctor_id = $1 AND day_of_week = $2",
      [req.params.id, dayOfWeek]
    );

    if (schedule.rows.length === 0) return res.json({ slots: [] });

    const { start_time, end_time } = schedule.rows[0];

    const slots = [];
    let current = new Date(`${date}T${start_time}`);
    const end = new Date(`${date}T${end_time}`);
    while (current < end) {
      slots.push(current.toTimeString().slice(0, 5));
      current.setMinutes(current.getMinutes() + 30);
    }

    const booked = await pool.query(
      "SELECT time FROM appointments WHERE doctor_id = $1 AND date = $2 AND status != 'Cancelled'",
      [req.params.id, date]
    );
    const bookedTimes = booked.rows.map((r) => r.time);
    const available = slots.filter((s) => !bookedTimes.includes(s));

    res.json({ slots: available });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/doctors/:id/schedules", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM doctor_schedules WHERE doctor_id = $1 ORDER BY day_of_week, start_time",
      [req.params.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/doctors/:id/schedules", async (req, res) => {
  try {
    const { day_of_week, start_time, end_time } = req.body;
    const result = await pool.query(
      "INSERT INTO doctor_schedules (doctor_id, day_of_week, start_time, end_time) VALUES ($1, $2, $3, $4) RETURNING *",
      [req.params.id, day_of_week, start_time, end_time]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/doctors/schedules/:id", async (req, res) => {
  try {
    await pool.query("DELETE FROM doctor_schedules WHERE id = $1", [req.params.id]);
    res.json({ message: "Schedule deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── MEDICAL RECORDS ─────────────────────────────────────
app.get("/medical-records", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT mr.*, p.full_name as patient_name, d.full_name as doctor_name
      FROM medical_records mr
      LEFT JOIN patients p ON mr.patient_id = p.id
      LEFT JOIN doctors d ON mr.doctor_id = d.id
      ORDER BY mr.created_at DESC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/medical-records/patient/:patient_id", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT mr.*, p.full_name as patient_name, d.full_name as doctor_name
      FROM medical_records mr
      LEFT JOIN patients p ON mr.patient_id = p.id
      LEFT JOIN doctors d ON mr.doctor_id = d.id
      WHERE mr.patient_id = $1
      ORDER BY mr.created_at DESC
    `, [req.params.patient_id]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/medical-records", async (req, res) => {
  try {
    const { patient_id, doctor_id, diagnosis, notes, prescription } = req.body;
    if (!patient_id) return res.status(400).json({ error: "patient_id is required" });
    const result = await pool.query(
      "INSERT INTO medical_records (patient_id, doctor_id, diagnosis, notes, prescription) VALUES ($1, $2, $3, $4, $5) RETURNING *",
      [patient_id, doctor_id || null, diagnosis, notes, prescription]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/medical-records/:id", async (req, res) => {
  try {
    const { diagnosis, notes, prescription } = req.body;
    const result = await pool.query(
      "UPDATE medical_records SET diagnosis = $1, notes = $2, prescription = $3 WHERE id = $4 RETURNING *",
      [diagnosis, notes, prescription, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/medical-records/:id", async (req, res) => {
  try {
    await pool.query("DELETE FROM medical_records WHERE id = $1", [req.params.id]);
    res.json({ message: "Record deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── START ───────────────────────────────────────────────
createTables().then(() => {
  app.listen(PORT, () => console.log(`Backend running on http://localhost:${PORT}`));
});