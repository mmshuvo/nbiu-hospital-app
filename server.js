const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const path = require("path");
const fs = require("fs");
const jwt = require("jsonwebtoken");
const db = require("./database");

const app = express();
const PORT = 3000;
const JWT_SECRET = "hospital_secret_key_change_me";

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, "public")));

// ---------- LOGIN ENDPOINT ----------
app.post("/api/login", (req, res) => {
  const { username, password } = req.body;
  try {
    const adminData = fs.readFileSync(
      path.join(__dirname, "admin.txt"),
      "utf8",
    );
    const [storedUser, storedPass] = adminData.trim().split(":");
    if (username === storedUser && password === storedPass) {
      const token = jwt.sign({ username, role: "admin" }, JWT_SECRET, {
        expiresIn: "24h",
      });
      res.json({ success: true, token });
    } else {
      res.status(401).json({ success: false, error: "Invalid credentials" });
    }
  } catch (err) {
    res
      .status(500)
      .json({ success: false, error: "Server error reading credentials" });
  }
});

// ---------- AUTH MIDDLEWARE ----------
function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];
  if (!token) return res.status(401).json({ error: "Missing token" });
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: "Invalid token" });
    req.user = user;
    next();
  });
}

// ---------- PROTECTED API ROUTES (all require token) ----------
// Patients
app.get("/api/patients", authenticateToken, (req, res) => {
  db.all(`SELECT * FROM patients`, (err, rows) => res.json(rows));
});
app.post("/api/patients", authenticateToken, (req, res) => {
  const { id, name, age, gender, contact, diagnosis, status, doctorId } =
    req.body;
  db.run(
    `INSERT INTO patients VALUES (?,?,?,?,?,?,?,?)`,
    [id, name, age, gender, contact, diagnosis, status, doctorId],
    (err) => (err ? res.status(500).json(err) : res.json({ success: true })),
  );
});
app.delete("/api/patients/:id", authenticateToken, (req, res) => {
  db.run(`DELETE FROM patients WHERE id = ?`, req.params.id, () =>
    res.json({ success: true }),
  );
});

// Doctors
app.get("/api/doctors", authenticateToken, (req, res) => {
  db.all(`SELECT * FROM doctors`, (err, rows) => res.json(rows));
});
app.post("/api/doctors", authenticateToken, (req, res) => {
  const { id, name, specialization, phone, department, status } = req.body;
  db.run(
    `INSERT INTO doctors VALUES (?,?,?,?,?,?)`,
    [id, name, specialization, phone, department, status],
    () => res.json({ success: true }),
  );
});
app.delete("/api/doctors/:id", authenticateToken, (req, res) => {
  db.run(`DELETE FROM doctors WHERE id = ?`, req.params.id, () =>
    res.json({ success: true }),
  );
});
// ---------- PRESCRIPTIONS ----------
app.get("/api/prescriptions", authenticateToken, (req, res) => {
  db.all(`SELECT * FROM prescriptions ORDER BY date DESC`, (err, rows) => {
    if (err) res.status(500).json({ error: err.message });
    else res.json(rows);
  });
});

app.post("/api/prescriptions", authenticateToken, (req, res) => {
  const { id, patientId, doctorId, date, medicines, notes } = req.body;
  db.run(
    `INSERT INTO prescriptions (id, patientId, doctorId, date, medicines, notes) VALUES (?,?,?,?,?,?)`,
    [id, patientId, doctorId, date, JSON.stringify(medicines), notes],
    function (err) {
      err ? res.status(500).json(err) : res.json({ success: true });
    },
  );
});

app.put("/api/prescriptions/:id", authenticateToken, (req, res) => {
  const { patientId, doctorId, date, medicines, notes } = req.body;
  db.run(
    `UPDATE prescriptions SET patientId=?, doctorId=?, date=?, medicines=?, notes=? WHERE id=?`,
    [
      patientId,
      doctorId,
      date,
      JSON.stringify(medicines),
      notes,
      req.params.id,
    ],
    function (err) {
      err ? res.status(500).json(err) : res.json({ success: true });
    },
  );
});

app.delete("/api/prescriptions/:id", authenticateToken, (req, res) => {
  db.run(`DELETE FROM prescriptions WHERE id=?`, req.params.id, () =>
    res.json({ success: true }),
  );
});
// Appointments
app.get("/api/appointments", authenticateToken, (req, res) => {
  db.all(`SELECT * FROM appointments`, (err, rows) => res.json(rows));
});
app.post("/api/appointments", authenticateToken, (req, res) => {
  const { id, patientId, doctorId, date, time, status } = req.body;
  db.run(
    `INSERT INTO appointments VALUES (?,?,?,?,?,?)`,
    [id, patientId, doctorId, date, time, status],
    () => res.json({ success: true }),
  );
});
app.delete("/api/appointments/:id", authenticateToken, (req, res) => {
  db.run(`DELETE FROM appointments WHERE id = ?`, req.params.id, () =>
    res.json({ success: true }),
  );
});
app.put("/api/appointments/:id/status", authenticateToken, (req, res) => {
  db.run(
    `UPDATE appointments SET status = ? WHERE id = ?`,
    [req.body.status, req.params.id],
    () => res.json({ success: true }),
  );
});

// OPD Queue
app.get("/api/opd-queue", authenticateToken, (req, res) => {
  db.all(`SELECT * FROM opd_queue ORDER BY token ASC`, (err, rows) =>
    res.json(rows),
  );
});
app.post("/api/opd-queue", authenticateToken, (req, res) => {
  const { name, ageGender, doctor, priority, complaint, time } = req.body;
  db.run(
    `INSERT INTO opd_queue (name,ageGender,doctor,priority,complaint,time) VALUES (?,?,?,?,?,?)`,
    [name, ageGender, doctor, priority, complaint, time],
    function (err) {
      err
        ? res.status(500).json(err)
        : res.json({ success: true, token: this.lastID });
    },
  );
});
app.delete("/api/opd-queue/:token", authenticateToken, (req, res) => {
  db.run(`DELETE FROM opd_queue WHERE token = ?`, req.params.token, () =>
    res.json({ success: true }),
  );
});

// Billing
app.get("/api/bills", authenticateToken, (req, res) => {
  db.all(`SELECT * FROM bills`, (err, rows) => res.json(rows));
});
app.post("/api/bills", authenticateToken, (req, res) => {
  const { id, patientId, amount, paid, due, status, date } = req.body;
  db.run(
    `INSERT INTO bills VALUES (?,?,?,?,?,?,?)`,
    [id, patientId, amount, paid, due, status, date],
    () => res.json({ success: true }),
  );
});
app.put("/api/bills/:id/pay", authenticateToken, (req, res) => {
  db.run(
    `UPDATE bills SET paid = ?, due = ?, status = ? WHERE id = ?`,
    [req.body.paid, req.body.due, req.body.status, req.params.id],
    () => res.json({ success: true }),
  );
});

// Pharmacy
app.get("/api/pharmacy", authenticateToken, (req, res) => {
  db.all(`SELECT * FROM pharmacy`, (err, rows) => res.json(rows));
});
app.put("/api/pharmacy/dispense", authenticateToken, (req, res) => {
  const { name, quantity } = req.body;
  db.get(`SELECT stock FROM pharmacy WHERE name = ?`, [name], (err, row) => {
    const newStock = row.stock - quantity;
    let status = "OK";
    if (newStock < 10) status = "Critical";
    else if (newStock < 50) status = "Low";
    db.run(
      `UPDATE pharmacy SET stock=?, status=? WHERE name=?`,
      [newStock, status, name],
      () => res.json({ success: true }),
    );
  });
});
app.put("/api/pharmacy/reorder", authenticateToken, (req, res) => {
  db.run(
    `UPDATE pharmacy SET stock = stock + ?, status = 'OK' WHERE name = ?`,
    [req.body.addStock || 100, req.body.name],
    () => res.json({ success: true }),
  );
});

// Lab Tests
app.get("/api/lab-tests", authenticateToken, (req, res) => {
  db.all(`SELECT * FROM lab_tests`, (err, rows) => res.json(rows));
});
app.post("/api/lab-tests", authenticateToken, (req, res) => {
  const { id, patientId, testName, requestedBy, date, status, result } =
    req.body;
  db.run(
    `INSERT INTO lab_tests VALUES (?,?,?,?,?,?,?)`,
    [id, patientId, testName, requestedBy, date, status, result],
    () => res.json({ success: true }),
  );
});
app.put("/api/lab-tests/:id/result", authenticateToken, (req, res) => {
  db.run(
    `UPDATE lab_tests SET result = ?, status = ? WHERE id = ?`,
    [req.body.result, req.body.status, req.params.id],
    () => res.json({ success: true }),
  );
});

// Inventory
app.get("/api/inventory", authenticateToken, (req, res) => {
  db.all(`SELECT * FROM inventory`, (err, rows) => res.json(rows));
});
app.post("/api/inventory", authenticateToken, (req, res) => {
  const { name, quantity, unit, category } = req.body;
  db.run(
    `INSERT INTO inventory (name,quantity,unit,category) VALUES (?,?,?,?)`,
    [name, quantity, unit, category],
    function (err) {
      err ? res.status(500).json(err) : res.json({ success: true });
    },
  );
});

// Staff
app.get("/api/staff", authenticateToken, (req, res) => {
  db.all(`SELECT * FROM staff`, (err, rows) => res.json(rows));
});
app.post("/api/staff", authenticateToken, (req, res) => {
  const { id, name, role, contact, status } = req.body;
  db.run(
    `INSERT INTO staff VALUES (?,?,?,?,?)`,
    [id, name, role, contact, status],
    () => res.json({ success: true }),
  );
});
app.delete("/api/staff/:id", authenticateToken, (req, res) => {
  db.run(`DELETE FROM staff WHERE id = ?`, req.params.id, () =>
    res.json({ success: true }),
  );
});

// Admin Profile
app.get("/api/admin/profile", authenticateToken, (req, res) => {
  db.get(`SELECT * FROM admin_settings WHERE id = 1`, (err, row) =>
    res.json(row || {}),
  );
});
app.put("/api/admin/profile", authenticateToken, (req, res) => {
  const { name, email, phone, address, hospital_name } = req.body;
  db.run(
    `UPDATE admin_settings SET name=?, email=?, phone=?, address=?, hospital_name=? WHERE id=1`,
    [name, email, phone, address, hospital_name],
    () => res.json({ success: true }),
  );
});

// Dashboard Stats
app.get("/api/dashboard", authenticateToken, (req, res) => {
  db.get(`SELECT COUNT(*) as totalPatients FROM patients`, (err, patients) => {
    db.get(
      `SELECT COUNT(*) as todayAppointments FROM appointments WHERE date = date('now')`,
      (err, appts) => {
        db.get(
          `SELECT COALESCE(SUM(paid),0) as revenue FROM bills WHERE date = date('now')`,
          (err, rev) => {
            res.json({
              totalPatients: patients.totalPatients,
              todayAppointments: appts.todayAppointments || 0,
              todayRevenue: rev.revenue || 0,
            });
          },
        );
      },
    );
  });
});

app.listen(PORT, () =>
  console.log(`✅ Server running at http://localhost:${PORT}`),
);
