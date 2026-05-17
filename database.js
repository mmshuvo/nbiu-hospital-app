const sqlite3 = require("sqlite3").verbose();
const path = require("path");
const db = new sqlite3.Database(path.join(__dirname, "hospital.db"));

// Helper
function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
}

async function init() {
  // Create tables
  await run(
    `CREATE TABLE IF NOT EXISTS patients (id TEXT PRIMARY KEY, name TEXT, age INTEGER, gender TEXT, contact TEXT, diagnosis TEXT, status TEXT, doctorId TEXT)`,
  );
  await run(
    `CREATE TABLE IF NOT EXISTS doctors (id TEXT PRIMARY KEY, name TEXT, specialization TEXT, phone TEXT, department TEXT, status TEXT)`,
  );
  await run(
    `CREATE TABLE IF NOT EXISTS appointments (id TEXT PRIMARY KEY, patientId TEXT, doctorId TEXT, date TEXT, time TEXT, status TEXT)`,
  );
  await run(
    `CREATE TABLE IF NOT EXISTS opd_queue (token INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, ageGender TEXT, doctor TEXT, priority TEXT, complaint TEXT, time TEXT)`,
  );
  await run(
    `CREATE TABLE IF NOT EXISTS bills (id TEXT PRIMARY KEY, patientId TEXT, amount REAL, paid REAL, due REAL, status TEXT, date TEXT)`,
  );
  await run(
    `CREATE TABLE IF NOT EXISTS pharmacy (name TEXT PRIMARY KEY, stock INTEGER, unit TEXT, expiry TEXT, status TEXT)`,
  );
  await run(
    `CREATE TABLE IF NOT EXISTS lab_tests (id TEXT PRIMARY KEY, patientId TEXT, testName TEXT, requestedBy TEXT, date TEXT, status TEXT, result TEXT)`,
  );
  await run(
    `CREATE TABLE IF NOT EXISTS inventory (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, quantity INTEGER, unit TEXT, category TEXT)`,
  );
  await run(
    `CREATE TABLE IF NOT EXISTS staff (id TEXT PRIMARY KEY, name TEXT, role TEXT, contact TEXT, status TEXT)`,
  );
  await run(
    `CREATE TABLE IF NOT EXISTS admin_settings (id INTEGER PRIMARY KEY DEFAULT 1, name TEXT, email TEXT, phone TEXT, address TEXT, hospital_name TEXT)`,
  );
  await run(
    `CREATE TABLE IF NOT EXISTS prescriptions (id TEXT PRIMARY KEY, patientId TEXT, doctorId TEXT, date TEXT, medicines TEXT, notes TEXT)`,
  );

  // Admin settings
  const adminRow = await new Promise((resolve) =>
    db.get(`SELECT * FROM admin_settings WHERE id = 1`, (err, row) =>
      resolve(row),
    ),
  );
  if (!adminRow) {
    await run(
      `INSERT INTO admin_settings (id, name, email, phone, address, hospital_name) VALUES (1, 'Admin User', 'admin@nbiu.edu.bd', '+880 1711-123456', 'Rajshahi, Bangladesh', 'NBIU Hospital, Rajshahi')`,
    );
  }

  // Seed 15 doctors
  const docCount = await new Promise((resolve) =>
    db.get(`SELECT COUNT(*) as c FROM doctors`, (err, row) => resolve(row.c)),
  );
  if (docCount === 0) {
    const doctors = [
      [
        "D-101",
        "Dr. Abdul Karim",
        "Cardiologist",
        "01711-111111",
        "Cardiology",
        "On Duty",
      ],
      [
        "D-102",
        "Dr. Nasrin Akter",
        "General Medicine",
        "01812-222222",
        "Medicine",
        "On Duty",
      ],
      [
        "D-103",
        "Dr. Sabina Khatun",
        "Gynecologist",
        "01913-333333",
        "Gynecology",
        "On Duty",
      ],
      [
        "D-104",
        "Dr. M. Alam",
        "Cardiothoracic Surgeon",
        "01614-444444",
        "Surgery",
        "On Duty",
      ],
      [
        "D-105",
        "Dr. Rafiqul Hasan",
        "Orthopedic Surgeon",
        "01515-555555",
        "Orthopedics",
        "On Duty",
      ],
      [
        "D-106",
        "Dr. Shahida Begum",
        "Pediatrician",
        "01722-666666",
        "Pediatrics",
        "On Duty",
      ],
      [
        "D-107",
        "Dr. Farid Ahmed",
        "Neurologist",
        "01833-777777",
        "Neurology",
        "On Duty",
      ],
      [
        "D-108",
        "Dr. Rina Parvin",
        "Dermatologist",
        "01944-888888",
        "Dermatology",
        "On Duty",
      ],
      [
        "D-109",
        "Dr. Hasan Mahmud",
        "ENT Specialist",
        "01555-999999",
        "ENT",
        "On Duty",
      ],
      [
        "D-110",
        "Dr. Nusrat Jahan",
        "Psychiatrist",
        "01666-000000",
        "Psychiatry",
        "On Duty",
      ],
      [
        "D-111",
        "Dr. Tariqul Islam",
        "Urologist",
        "01777-111111",
        "Urology",
        "On Duty",
      ],
      [
        "D-112",
        "Dr. Shamim Ara",
        "Nephrologist",
        "01888-222222",
        "Nephrology",
        "On Duty",
      ],
      [
        "D-113",
        "Dr. Kamal Hossain",
        "Gastroenterologist",
        "01999-333333",
        "Gastro",
        "On Duty",
      ],
      [
        "D-114",
        "Dr. Lima Khan",
        "Endocrinologist",
        "01500-444444",
        "Endocrinology",
        "On Duty",
      ],
      [
        "D-115",
        "Dr. Rezaul Karim",
        "Rheumatologist",
        "01611-555555",
        "Rheumatology",
        "On Duty",
      ],
    ];
    const stmt = db.prepare(`INSERT INTO doctors VALUES (?,?,?,?,?,?)`);
    doctors.forEach((d) => stmt.run(d));
    stmt.finalize();
  }

  // Seed 50 patients
  const patientCount = await new Promise((resolve) =>
    db.get(`SELECT COUNT(*) as c FROM patients`, (err, row) => resolve(row.c)),
  );
  if (patientCount === 0) {
    const firstNames = [
      "Rahim",
      "Fatema",
      "Jamal",
      "Ripa",
      "Motiur",
      "Shakil",
      "Lima",
      "Tanvir",
      "Nadia",
      "Kamal",
      "Shila",
      "Rakib",
      "Sumaiya",
      "Farhan",
      "Tania",
      "Imran",
      "Sadia",
      "Mahfuz",
      "Zara",
      "Shafiq",
      "Taslima",
      "Rashed",
      "Sharmin",
      "Anwar",
      "Jesmin",
      "Habib",
      "Shanta",
      "Shohag",
      "Rokeya",
      "Mizan",
      "Nasrin",
      "Khalid",
      "Tahmina",
      "Shakib",
      "Moumita",
      "Rafiq",
      "Farzana",
      "Zahid",
      "Afroza",
      "Rony",
      "Shirin",
      "Zakir",
      "Shila",
      "Maksud",
      "Nahid",
      "Saiful",
      "Rubina",
      "Nurul",
      "Samira",
      "Jewel",
    ];
    const lastNames = [
      "Uddin",
      "Begum",
      "Hossain",
      "Akter",
      "Ahmed",
      "Islam",
      "Khan",
      "Chowdhury",
      "Rahman",
      "Ali",
    ];
    const diagnoses = [
      "Hypertension",
      "Diabetes",
      "Dengue",
      "Cold",
      "Fever",
      "Chest Pain",
      "Asthma",
      "Arthritis",
      "Migraine",
      "Infection",
    ];
    const statuses = [
      "Outpatient",
      "Inpatient",
      "Admitted",
      "Critical",
      "Scheduled",
    ];
    const doctorIds = [
      "D-101",
      "D-102",
      "D-103",
      "D-104",
      "D-105",
      "D-106",
      "D-107",
      "D-108",
      "D-109",
      "D-110",
      "D-111",
      "D-112",
      "D-113",
      "D-114",
      "D-115",
    ];

    const stmt = db.prepare(`INSERT INTO patients VALUES (?,?,?,?,?,?,?,?)`);
    for (let i = 1; i <= 50; i++) {
      const id = `P-${2000 + i}`;
      const firstName = firstNames[(i - 1) % firstNames.length];
      const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
      const name = `${firstName} ${lastName}`;
      const age = 20 + Math.floor(Math.random() * 60);
      const gender = Math.random() > 0.5 ? "M" : "F";
      const contact = `017${10000000 + i}`;
      const diagnosis = diagnoses[Math.floor(Math.random() * diagnoses.length)];
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      const doctorId = doctorIds[Math.floor(Math.random() * doctorIds.length)];
      stmt.run(id, name, age, gender, contact, diagnosis, status, doctorId);
    }
    stmt.finalize();
  }

  // Seed 100 medicines
  const pharmCount = await new Promise((resolve) =>
    db.get(`SELECT COUNT(*) as c FROM pharmacy`, (err, row) => resolve(row.c)),
  );
  if (pharmCount === 0) {
    const meds = [];
    for (let i = 1; i <= 100; i++) {
      let name;
      if (i <= 10) {
        const base = [
          "Paracetamol 500mg",
          "Amoxicillin 250mg",
          "Metformin 500mg",
          "Atorvastatin 20mg",
          "Losartan 50mg",
          "Ceftriaxone 1g",
          "Azithromycin 500mg",
          "Omeprazole 20mg",
          "Salbutamol Inhaler",
          "Insulin Injection",
        ];
        name = base[i - 1];
      } else {
        name = `Medicine-${i}`;
      }
      const stock = 50 + Math.floor(Math.random() * 200);
      const unit = i % 3 === 0 ? "Tab" : i % 3 === 1 ? "Cap" : "Vial";
      const expiry = `Dec ${2026 + (i % 3)}`;
      let status = "OK";
      if (stock < 20) status = "Critical";
      else if (stock < 50) status = "Low";
      meds.push([name, stock, unit, expiry, status]);
    }
    const stmt = db.prepare(`INSERT INTO pharmacy VALUES (?,?,?,?,?)`);
    meds.forEach((m) => stmt.run(m));
    stmt.finalize();
  }

  // Seed 30 lab tests
  const labCount = await new Promise((resolve) =>
    db.get(`SELECT COUNT(*) as c FROM lab_tests`, (err, row) => resolve(row.c)),
  );
  if (labCount === 0) {
    const tests = [];
    for (let i = 1; i <= 30; i++) {
      const id = `LAB-${i}`;
      const patientId = `P-${2000 + i}`;
      let testName;
      if (i <= 10) {
        const base = [
          "CBC",
          "Blood Glucose",
          "Lipid Profile",
          "Urinalysis",
          "X-Ray Chest",
          "ECG",
          "Thyroid Profile",
          "Liver Function",
          "Kidney Function",
          "MRI Brain",
        ];
        testName = base[i - 1];
      } else {
        testName = `Test-${i}`;
      }
      const requestedBy = `Dr. ${(i % 15) + 1}`;
      const date = `2025-05-${18 - (i % 10)}`;
      const status =
        i % 3 === 0 ? "Ready" : i % 3 === 1 ? "Pending" : "Processing";
      const result =
        status === "Ready" ? (i % 2 === 0 ? "Normal" : "Abnormal") : "";
      tests.push([id, patientId, testName, requestedBy, date, status, result]);
    }
    const stmt = db.prepare(`INSERT INTO lab_tests VALUES (?,?,?,?,?,?,?)`);
    tests.forEach((t) => stmt.run(t));
    stmt.finalize();
  }

  // Seed minimal appointments, bills, opd_queue, inventory, staff
  const apptCount = await new Promise((resolve) =>
    db.get(`SELECT COUNT(*) as c FROM appointments`, (err, row) =>
      resolve(row.c),
    ),
  );
  if (apptCount === 0) {
    await run(
      `INSERT INTO appointments VALUES ('APT-001','P-2001','D-101','2025-05-17','10:00','Pending')`,
    );
    await run(
      `INSERT INTO appointments VALUES ('APT-002','P-2002','D-102','2025-05-17','11:30','Confirmed')`,
    );
  }
  const billCount = await new Promise((resolve) =>
    db.get(`SELECT COUNT(*) as c FROM bills`, (err, row) => resolve(row.c)),
  );
  if (billCount === 0) {
    await run(
      `INSERT INTO bills VALUES ('INV-001','P-2001',3200,3200,0,'Paid','2025-05-17')`,
    );
    await run(
      `INSERT INTO bills VALUES ('INV-002','P-2002',8500,5000,3500,'Partial','2025-05-17')`,
    );
  }
  const queueCount = await new Promise((resolve) =>
    db.get(`SELECT COUNT(*) as c FROM opd_queue`, (err, row) => resolve(row.c)),
  );
  if (queueCount === 0) {
    await run(
      `INSERT INTO opd_queue (name,ageGender,doctor,priority,complaint,time) VALUES ('Rahim Uddin','45/M','Dr. Karim','Urgent','Chest pain','09:00')`,
    );
    await run(
      `INSERT INTO opd_queue (name,ageGender,doctor,priority,complaint,time) VALUES ('Fatema Begum','32/F','Dr. Nasrin','Regular','Fever','09:15')`,
    );
  }
  const invCount = await new Promise((resolve) =>
    db.get(`SELECT COUNT(*) as c FROM inventory`, (err, row) => resolve(row.c)),
  );
  if (invCount === 0) {
    await run(
      `INSERT INTO inventory (name,quantity,unit,category) VALUES ('Surgical Gloves',240,'pairs','PPE')`,
    );
    await run(
      `INSERT INTO inventory (name,quantity,unit,category) VALUES ('Disposable Syringes',85,'units','Consumables')`,
    );
  }
  const staffCount = await new Promise((resolve) =>
    db.get(`SELECT COUNT(*) as c FROM staff`, (err, row) => resolve(row.c)),
  );
  if (staffCount === 0) {
    await run(
      `INSERT INTO staff VALUES ('S-001','Abdul Karim','Doctor','01711-111111','Active')`,
    );
    await run(
      `INSERT INTO staff VALUES ('S-002','Nasrin Akter','Doctor','01812-222222','Active')`,
    );
  }

  // Seed sample prescriptions
  const prescCount = await new Promise((resolve) =>
    db.get(`SELECT COUNT(*) as c FROM prescriptions`, (err, row) =>
      resolve(row.c),
    ),
  );
  if (prescCount === 0) {
    const sampleMeds = JSON.stringify([
      {
        name: "Paracetamol 500mg",
        dose: "1 tab",
        duration: "3 days",
        frequency: "3x daily",
      },
      {
        name: "Amoxicillin 250mg",
        dose: "1 cap",
        duration: "5 days",
        frequency: "2x daily",
      },
    ]);
    await run(
      `INSERT INTO prescriptions VALUES ('PRX-001','P-2001','D-101','2025-05-17',?, 'Take after meals')`,
      [sampleMeds],
    );
  }

  console.log(
    "✅ Database seeded with 50 patients, 15 doctors, 100 medicines, 30 lab tests, 1 sample prescription",
  );
}

init().catch(console.error);

module.exports = db;
