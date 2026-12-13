require("dotenv").config();

const path = require("path");
const crypto = require("crypto");
const express = require("express");
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");

const ROLES = ["Student", "Professor", "Admin", "Registrar"];
const POSTING_ROLES = ["Professor", "Admin", "Registrar"];
const CATEGORIES = ["General", "Schedule Change", "Urgent"];
const SESSION_DAYS = 30;

const pool = mysql.createPool({
    host: process.env.DB_HOST || process.env.MYSQLHOST || "localhost",
    port: Number(process.env.DB_PORT || process.env.MYSQLPORT || 3306),
    user: process.env.DB_USER || process.env.MYSQLUSER || "root",
    password: process.env.DB_PASSWORD || process.env.MYSQLPASSWORD || "",
    database: process.env.DB_NAME || process.env.MYSQLDATABASE || "campus_announcement_system",
    waitForConnections: true,
    connectionLimit: 10,
    timezone: "Z"
});

const app = express();

app.use(express.json());

function wrap(handler) {
    return function(req, res, next) {
        Promise.resolve(handler(req, res, next)).catch(next);
    };
}

function fail(res, status, message) {
    return res.status(status).json({ message: message });
}

function toIso(value) {
    return new Date(value).toISOString();
}

function mapUser(row, includeEmail) {
    const user = {
        id: row.id,
        fullName: row.full_name,
        role: row.role,
        sectionId: row.section_id
    };

    if (includeEmail) {
        user.email = row.email;
    }

    return user;
}

const SECTIONS_QUERY =
    "SELECT s.id, s.course_id, s.section_name, s.year_level, c.course_name " +
    "FROM sections s JOIN courses c ON c.id = s.course_id " +
    "ORDER BY c.sort_order, s.year_level, s.section_name";

function mapCourse(row) {
    return {
        id: row.id,
        courseName: row.course_name
    };
}

function mapSection(row) {
    return {
        id: row.id,
        courseId: row.course_id,
        sectionName: row.section_name,
        program: row.course_name,
        yearLevel: row.year_level
    };
}

function mapAnnouncement(row) {
    return {
        id: row.id,
        title: row.title,
        message: row.message,
        category: row.category,
        postedBy: row.posted_by,
        target: row.target,
        datePosted: toIso(row.date_posted)
    };
}

function mapNotification(row) {
    return {
        id: row.id,
        announcementId: row.announcement_id,
        userId: row.user_id,
        channel: row.channel,
        dateSent: toIso(row.date_sent),
        status: row.status
    };
}

function mapReadRecord(row) {
    return {
        announcementId: row.announcement_id,
        userId: row.user_id,
        dateRead: toIso(row.date_read)
    };
}

const authenticate = wrap(async function(req, res, next) {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";

    if (!/^[a-f0-9]{64}$/.test(token)) {
        return fail(res, 401, "Please log in.");
    }

    const [rows] = await pool.query(
        "SELECT u.* FROM sessions s " +
        "JOIN users u ON u.id = s.user_id " +
        "WHERE s.token = ? " +
        "AND s.created_at > UTC_TIMESTAMP(3) - INTERVAL ? DAY",
        [token, SESSION_DAYS]
    );

    if (rows.length === 0) {
        return fail(res, 401, "Please log in.");
    }

    req.token = token;
    req.user = rows[0];

    next();
});

function requirePosterRole(req, res, next) {
    if (!POSTING_ROLES.includes(req.user.role)) {
        return fail(res, 403, "Your account is not allowed to publish announcements.");
    }

    next();
}

function validateSignup(body) {
    const id = String(body.id || "").trim();
    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const role = String(body.role || "");
    const courseId = body.courseId ? String(body.courseId) : null;
    const sectionId = body.sectionId ? String(body.sectionId) : null;

    if (!/^[A-Za-z0-9_-]{3,30}$/.test(id)) {
        return { message: "School ID must be 3 to 30 characters (letters, numbers, - or _)." };
    }

    if (fullName.length < 2 || fullName.length > 100) {
        return { message: "Please enter your full name." };
    }

    if (email.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return { message: "Please enter a valid email address." };
    }

    if (password.length < 8 || password.length > 72) {
        return { message: "Password must be 8 to 72 characters." };
    }

    if (!ROLES.includes(role)) {
        return { message: "Please select a valid role." };
    }

    if (role === "Student" && !courseId) {
        return { message: "Please select your course." };
    }

    if (role === "Student" && !sectionId) {
        return { message: "Please select your section." };
    }

    return {
        values: {
            id: id,
            fullName: fullName,
            email: email,
            password: password,
            role: role,
            courseId: role === "Student" ? courseId : null,
            sectionId: role === "Student" ? sectionId : null
        }
    };
}

app.get("/api/sections", wrap(async function(req, res) {
    const [courses] = await pool.query("SELECT * FROM courses ORDER BY sort_order");
    const [rows] = await pool.query(SECTIONS_QUERY);

    res.json({
        courses: courses.map(mapCourse),
        sections: rows.map(mapSection)
    });
}));

app.post("/api/signup", wrap(async function(req, res) {
    const result = validateSignup(req.body || {});

    if (!result.values) {
        return fail(res, 400, result.message);
    }

    const values = result.values;

    if (values.sectionId) {
        const [sections] = await pool.query(
            "SELECT id FROM sections WHERE id = ? AND course_id = ?",
            [values.sectionId, values.courseId]
        );

        if (sections.length === 0) {
            return fail(res, 400, "Please select a valid course and section.");
        }
    }

    const [existingId] = await pool.query("SELECT id FROM users WHERE id = ?", [values.id]);

    if (existingId.length > 0) {
        return fail(res, 409, "This School ID is already registered.");
    }

    const [existingEmail] = await pool.query("SELECT id FROM users WHERE email = ?", [values.email]);

    if (existingEmail.length > 0) {
        return fail(res, 409, "This email is already registered.");
    }

    const passwordHash = await bcrypt.hash(values.password, 10);

    try {
        await pool.query(
            "INSERT INTO users (id, full_name, email, password_hash, role, section_id, created_at) " +
            "VALUES (?, ?, ?, ?, ?, ?, UTC_TIMESTAMP(3))",
            [values.id, values.fullName, values.email, passwordHash, values.role, values.sectionId]
        );
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return fail(res, 409, "This School ID or email is already registered.");
        }

        throw error;
    }

    res.status(201).json({ message: "Account created." });
}));

app.post("/api/login", wrap(async function(req, res) {
    const identifier = String((req.body || {}).identifier || "").trim().toLowerCase();
    const password = String((req.body || {}).password || "");

    if (identifier === "" || password === "") {
        return fail(res, 400, "Please enter your Email or School ID and password.");
    }

    const [rows] = await pool.query(
        "SELECT * FROM users WHERE LOWER(id) = ? OR LOWER(email) = ? LIMIT 1",
        [identifier, identifier]
    );

    const user = rows[0];
    const passwordMatches = user
        ? await bcrypt.compare(password, user.password_hash)
        : false;

    if (!user || !passwordMatches) {
        return fail(res, 401, "Wrong Email/ID or Password");
    }

    const token = crypto.randomBytes(32).toString("hex");

    await pool.query(
        "INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, UTC_TIMESTAMP(3))",
        [token, user.id]
    );

    await pool.query(
        "DELETE FROM sessions WHERE created_at <= UTC_TIMESTAMP(3) - INTERVAL ? DAY",
        [SESSION_DAYS]
    );

    res.json({ token: token, user: mapUser(user, true) });
}));

app.post("/api/logout", wrap(async function(req, res) {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";

    if (token) {
        await pool.query("DELETE FROM sessions WHERE token = ?", [token]);
    }

    res.json({ message: "Logged out." });
}));

app.get("/api/data", authenticate, wrap(async function(req, res) {
    const user = req.user;
    const isStudent = user.role === "Student";
    const isProfessor = user.role === "Professor";
    const isRegistrar = user.role === "Registrar";

    const [users] = await pool.query("SELECT id, full_name, role, section_id FROM users");
    const [courses] = await pool.query("SELECT * FROM courses ORDER BY sort_order");
    const [sections] = await pool.query(SECTIONS_QUERY);

    let announcements;

    if (isStudent) {
        // Students only see announcements for everyone or for their own section.
        [announcements] = await pool.query(
            "SELECT * FROM announcements WHERE target = 'All' OR target = ? ORDER BY date_posted DESC",
            [user.section_id]
        );
    } else if (isProfessor) {
        // Professors only see the announcements they posted themselves.
        [announcements] = await pool.query(
            "SELECT * FROM announcements WHERE posted_by = ? ORDER BY date_posted DESC",
            [user.id]
        );
    } else if (isRegistrar) {
        // Registrars only see announcements posted by registrars (themselves
        // or other registrars). They never see professors' announcements.
        [announcements] = await pool.query(
            "SELECT * FROM announcements " +
            "WHERE posted_by IN (SELECT id FROM users WHERE role = 'Registrar') " +
            "ORDER BY date_posted DESC"
        );
    } else {
        // Admin can see everything.
        [announcements] = await pool.query("SELECT * FROM announcements ORDER BY date_posted DESC");
    }

    const [notifications] = await pool.query(
        "SELECT * FROM notifications WHERE user_id = ? ORDER BY date_sent DESC",
        [user.id]
    );

    let readRecords;

    if (isStudent) {
        [readRecords] = await pool.query("SELECT * FROM read_records WHERE user_id = ?", [user.id]);
    } else if (isProfessor) {
        // Only the read records of the professor's own announcements.
        [readRecords] = await pool.query(
            "SELECT r.* FROM read_records r " +
            "JOIN announcements a ON a.id = r.announcement_id " +
            "WHERE a.posted_by = ?",
            [user.id]
        );
    } else if (isRegistrar) {
        // Only the read records of announcements posted by registrars.
        [readRecords] = await pool.query(
            "SELECT r.* FROM read_records r " +
            "JOIN announcements a ON a.id = r.announcement_id " +
            "JOIN users u ON u.id = a.posted_by " +
            "WHERE u.role = 'Registrar'"
        );
    } else {
        [readRecords] = await pool.query("SELECT * FROM read_records");
    }

    res.json({
        currentUser: mapUser(user, true),
        users: users.map(function(row) { return mapUser(row, false); }),
        courses: courses.map(mapCourse),
        sections: sections.map(mapSection),
        announcements: announcements.map(mapAnnouncement),
        notifications: notifications.map(mapNotification),
        readRecords: readRecords.map(mapReadRecord)
    });
}));

app.post("/api/announcements", authenticate, requirePosterRole, wrap(async function(req, res) {
    const body = req.body || {};
    const id = String(body.id || "");
    const title = String(body.title || "").trim();
    const message = String(body.message || "").trim();
    const category = String(body.category || "");
    const target = String(body.target || "");

    if (!/^[A-Za-z0-9_-]{1,60}$/.test(id)) {
        return fail(res, 400, "Invalid announcement.");
    }

    if (title === "" || title.length > 150) {
        return fail(res, 400, "Invalid announcement title.");
    }

    if (message === "" || message.length > 3000) {
        return fail(res, 400, "Invalid announcement message.");
    }

    if (!CATEGORIES.includes(category)) {
        return fail(res, 400, "Invalid announcement category.");
    }

    if (target !== "All") {
        const [sections] = await pool.query("SELECT id FROM sections WHERE id = ?", [target]);

        if (sections.length === 0) {
            return fail(res, 400, "Invalid announcement target.");
        }
    }

    await pool.query(
        "INSERT INTO announcements (id, title, message, category, posted_by, target, date_posted) " +
        "VALUES (?, ?, ?, ?, ?, ?, UTC_TIMESTAMP(3))",
        [id, title, message, category, req.user.id, target]
    );

    const [rows] = await pool.query("SELECT * FROM announcements WHERE id = ?", [id]);

    res.status(201).json({ announcement: mapAnnouncement(rows[0]) });
}));

app.post("/api/announcements/:id/notifications", authenticate, requirePosterRole, wrap(async function(req, res) {
    const [announcements] = await pool.query(
        "SELECT * FROM announcements WHERE id = ? AND posted_by = ?",
        [req.params.id, req.user.id]
    );

    if (announcements.length === 0) {
        return fail(res, 404, "Announcement not found.");
    }

    const announcement = announcements[0];

    const [students] = announcement.target === "All"
        ? await pool.query("SELECT id FROM users WHERE role = 'Student'")
        : await pool.query(
            "SELECT id FROM users WHERE role = 'Student' AND section_id = ?",
            [announcement.target]
        );

    if (students.length > 0) {
        const now = new Date();

        const rows = students.map(function(student) {
            return [
                "NOTIF" + crypto.randomUUID(),
                announcement.id,
                student.id,
                "Simulated Email",
                now,
                "Unread"
            ];
        });

        await pool.query(
            "INSERT INTO notifications (id, announcement_id, user_id, channel, date_sent, status) VALUES ?",
            [rows]
        );
    }

    res.status(201).json({ created: students.length });
}));

app.post("/api/notifications/read-all", authenticate, wrap(async function(req, res) {
    await pool.query(
        "UPDATE notifications SET status = 'Read' WHERE user_id = ?",
        [req.user.id]
    );

    res.json({ message: "Done." });
}));

app.post("/api/notifications/:id/read", authenticate, wrap(async function(req, res) {
    const [rows] = await pool.query(
        "SELECT id FROM notifications WHERE id = ? AND user_id = ?",
        [req.params.id, req.user.id]
    );

    if (rows.length === 0) {
        return fail(res, 404, "Notification not found.");
    }

    await pool.query("UPDATE notifications SET status = 'Read' WHERE id = ?", [req.params.id]);

    res.json({ message: "Done." });
}));

app.post("/api/read-records", authenticate, wrap(async function(req, res) {
    if (req.user.role !== "Student") {
        return fail(res, 403, "Only students can mark announcements as read.");
    }

    const announcementId = String((req.body || {}).announcementId || "");

    const [rows] = await pool.query(
        "SELECT id FROM announcements WHERE id = ? AND (target = 'All' OR target = ?)",
        [announcementId, req.user.section_id]
    );

    if (rows.length === 0) {
        return fail(res, 404, "Announcement not found.");
    }

    const [result] = await pool.query(
        "INSERT IGNORE INTO read_records (announcement_id, user_id, date_read) VALUES (?, ?, UTC_TIMESTAMP(3))",
        [announcementId, req.user.id]
    );

    if (result.affectedRows === 0) {
        return res.json({ created: false });
    }

    const [records] = await pool.query(
        "SELECT * FROM read_records WHERE announcement_id = ? AND user_id = ?",
        [announcementId, req.user.id]
    );

    res.status(201).json({ created: true, record: mapReadRecord(records[0]) });
}));

app.use("/api", function(req, res) {
    fail(res, 404, "Not found.");
});

app.use(express.static(path.join(__dirname, "public")));

app.use(function(error, req, res, next) {
    console.error(error);

    if (res.headersSent) {
        return next(error);
    }

    fail(res, 500, "Something went wrong on the server.");
});

const port = Number(process.env.PORT || 3000);

pool.query("SELECT 1")
    .then(function() {
        app.listen(port, function() {
            console.log("Server running at http://localhost:" + port);
        });
    })
    .catch(function(error) {
        console.error("Unable to connect to MySQL:", error.message);
        process.exit(1);
    });
