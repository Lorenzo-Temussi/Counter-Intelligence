require('dotenv').config();
const express = require('express');
const mysql = require('mysql2/promise');
const app = express();
const jwt = require("jsonwebtoken");
var cookieParser = require('cookie-parser');


const port = 3000;

// pool init
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});


// This line tells Express to serve static files from a folder named 'public'
app.use(express.static('public'));
app.use(express.json());
app.use(cookieParser());

app.post("/api/login", async (req, res) => {
    res.clearCookie("token");
    const { email, password } = req.body;
    const query = "SELECT id, username, user_slug FROM ci_users WHERE email = ? AND pw_hash = ?";
    const jwtSecret = process.env.JWT_SECRET;
    try {
        const [righe, colonne] = await pool.execute(query, [email, password]);
        const user = righe[0];
        const payload = {
            userId: user.id,
            userName: user.username,
        };
        const token = jwt.sign(payload, jwtSecret, {
            algorithm: "HS256",
            expiresIn: "1h"
        });
        res.cookie("token", token, {
            httpOnly: true,
            secure: true,
            maxAge: 3600000,
            sameSite: "Strict"
        });
        res.sendFile(__dirname + '/public/htmls/browse-new.html');
        return res.json({
            success: true,
            message: "Login riuscito",
            user_slug: user.user_slug
        });
    } catch (err) {
        console.error("Error in query execution (login o algo):", err);
        return res.status(500).json({ success: false, message: "Login attempt failed. Buy a better computer." });
    }
});

app.post("/api/logout", authenticateToken, (req, res) => {
    console.log("Time to log out");
    res.clearCookie("token");
    res.json({
        success: true,
        message: "Saluti e baci (Logged out succesfully)"
    });
});

app.get('/', (req, res) => {
    res.sendFile(__dirname + '/public/index.html');
});

app.get(`/profile/:username`, authenticateToken, (req, res) => {
    console.log(`Go to ${req.params.username}'s profile`);
    res.sendFile(__dirname + '/public/htmls/profile.html');
});

app.get(`/api/update/profile/:username`, authenticateToken, async (req,res) => {
    const username = req.params.username;
    console.log(`Update ${username}'s profile page`);

    try {
        const [rows] = await pool.execute(`
            SELECT username, user_slug, email, privileges
            FROM ci_users 
            WHERE user_slug = ?
            `, 
            [username]
        )

        return res.status(200).json({ username: rows[0].username, slug: rows[0].user_slug, email: rows[0].email, privileges: rows[0].privileges})

    } catch (err) {
        console.error("Error in query execution (get profile):", err);
        return res.status(500).json({ success: false, message: "Database query failed (get profile information)" });
    }

});

app.get('/browse-new', (req, res) => {
    res.sendFile(__dirname + '/public/htmls/browse-new.html');
});

app.get(['/user-space', '/user-space/:username'], (req, res) => {
    const username = req.params.username;
    console.log(`Go to ${username}'s page`);
    res.sendFile(__dirname + '/public/htmls/user-space.html');
});

app.get('/send-JSON', (req,res) => {
    res.json({message: "Here's little JSON!"});
});


app.get("/get-new-browse/", async (req, res) => {
    const currentPage = Number(req.query.currentPage ?? 0);
    const numOfElementsPerPage = Number(req.query.numOfElementsPerPage ?? 10);
    const offset = currentPage * numOfElementsPerPage;

    let selector;
    if(!req.cookies || !req.cookies.token || !req.cookies.token.username) {
        selector = `WHERE (ws.status = 'public')
        `} else {
        let username = req.cookies.token.username;
        const isAuthorized = await userHasAuthToken(req, username);
        selector = (isAuthorized && username != "") ? "" : `WHERE (ws.status = 'public') || us.user_slug = ${username}`;
        }
    
    

    if (
        !Number.isSafeInteger(currentPage) || currentPage < 0 ||
        !Number.isSafeInteger(numOfElementsPerPage) ||
        numOfElementsPerPage < 1 || numOfElementsPerPage > 100 ||
        !Number.isSafeInteger(offset)
    ) {
        return res.status(400).json({ message: "Invalid pagination parameters" });
    }

    try {
        const [rows] = await pool.execute(
            `SELECT us.user_slug, ws.title 
            FROM ci_workspaces AS ws
            JOIN ci_users AS us
            ON us.id = ws.user_id ${selector}
            ORDER BY ws.user_id ASC, ws.id ASC
            LIMIT ? OFFSET ?
            `,
            [numOfElementsPerPage, offset]
        );

        res.json({
            titles: rows.map(row => row.title),
            slugs: rows.map(row => row.user_slug)
        });
    } catch (err) {
        console.error("Error in query execution:", err);
        res.status(500).json({ success: false, message: "Database query failed" });
    }
});

app.get("/get-user-space/", async (req, res) => {
    
    // Check user_in_DB.true, if false or no workshops -> return error page.

    const username = req.query.username;
    const isAuthorized = await userHasAuthToken(req, username);
    const selector = isAuthorized ? "" : "AND ws.status = 'public' "
        

    const queryContents = `SELECT us.id AS us_id, ws.title AS ws_title, ws.id AS ws_id, 
        wd.title AS wd_title, wd.id AS wd_id, el.link AS el_link, el.id AS el_id, ws.status AS ws_status
            FROM ci_workspaces AS ws
            JOIN ci_users AS us
            ON us.id = ws.user_id
            LEFT JOIN ci_windows AS wd 
            ON wd.workspace_id = ws.id
            LEFT JOIN ci_elements AS el
            ON el.window_id = wd.id
            WHERE us.user_slug = ? AND
            us.id = ws.user_id ${selector}
            ORDER BY ws.id ASC
            `;
    console.log(queryContents);
    // Validate user_token: if yes -> show_all, if not -> show_public

    try {
        const [rows] = await pool.execute(
            queryContents,
            [username.toLowerCase()]
        );

        const uniqueById = items =>
    [...new Map(items.map(item => [item.id, item])).values()];

    const workspaces = uniqueById(
        rows
            .filter(row => row.ws_id != null)
            .map(row => ({
                title: row.ws_title,
                id: row.ws_id,
                userId: row.us_id,
                ws_status: row.ws_status
            }))
    );

    console.log(workspaces);

    const windows = uniqueById(
        rows
            .filter(row => row.wd_id != null)
            .map(row => ({
                title: row.wd_title,
                id: row.wd_id,
                workspaceId: row.ws_id
            }))
    );

    const elements = uniqueById(
        rows
            .filter(row => row.el_id != null)
            .map(row => ({
                link: row.el_link,
                id: row.el_id,
                windowId: row.wd_id
            }))
    );

    const authorization = {
        isAuthorized: isAuthorized
    };

    res.json({ workspaces, windows, elements, authorization });

    } catch (err) {
        console.error("Error in query execution:", err);
        res.status(500).json({ success: false, message: "Database query failed" });
    }
});

app.post("/authorized/add-window/", authenticateToken,  async (req, res) => {

    const { windowName, workspaceId, username } = req.body;
    console.log("Received POST request with data:", { windowName, workspaceId, username });

    try {
        if (typeof windowName !== "string" || !windowName.trim() ||
            !workspaceId || typeof username !== "string") {
            return res.status(400).json({ success: false, message: "Invalid window details." });
        }

        const [rows] = await pool.execute(
            `SELECT COUNT(DISTINCT ws.id) AS ownsWorkspace,
                    COALESCE(MAX(wd.sort_order), -1) AS maxSortOrder
             FROM ci_workspaces AS ws
             JOIN ci_users AS us ON us.id = ws.user_id
             LEFT JOIN ci_windows AS wd ON wd.workspace_id = ws.id
             WHERE ws.id = ? AND us.user_slug = ?`,
            [workspaceId, username.toLowerCase()]
        );

        if (!Number(rows[0].ownsWorkspace)) {
            return res.status(404).json({ success: false, message: "Workspace not found." });
        }

        const title = windowName.trim();
        const nextSortOrder = Number(rows[0].maxSortOrder) + 1;
        const [insert] = await pool.execute(
            `INSERT INTO ci_windows (workspace_id, title, slug, sort_order)
             VALUES (?, ?, ?, ?)`,
            [workspaceId, title, title.toLowerCase(), nextSortOrder]
        );

        return res.status(201).json({ id: insert.insertId, title });

    } catch (err) {
        console.error("Error in query execution (window POST):", err);
        return res.status(500).json({ success: false, message: "Database query failed (window POST)" });
    }
});

app.post("/authorized/add-element/", authenticateToken, async (req, res) => {
    const { workspaceId, elementLink, windowId, username } = req.body;

    let connection;
    let inTransaction = false;
    try {
        connection = await pool.getConnection();
        await connection.beginTransaction();
        inTransaction = true;

        const [windows] = await connection.execute(
            `SELECT wd.id
             FROM ci_windows wd
             JOIN ci_workspaces ws ON ws.id = wd.workspace_id
             JOIN ci_users us ON us.id = ws.user_id
             WHERE wd.id = ? AND ws.id = ? AND us.user_slug = ?
             FOR UPDATE`,
            [windowId, workspaceId, username.toLowerCase()]
        );
        if (!windows.length) {
            await connection.rollback();
            inTransaction = false;
            return res.status(404).json({ message: "Window not found." });
        }

        const [duplicates] = await connection.execute(
            "SELECT id FROM ci_elements WHERE window_id = ? AND BINARY link = BINARY ? LIMIT 1",
            [windowId, elementLink]
        );
        if (duplicates.length) {
            await connection.rollback();
            inTransaction = false;
            return res.status(409).json({ message: "That link is already in this window." });
        }

        const [[{ nextSortOrder }]] = await connection.execute(
            "SELECT COALESCE(MAX(sort_order) + 1, 0) AS nextSortOrder FROM ci_elements WHERE window_id = ?",
            [windowId]
        );
        const [insert] = await connection.execute(
            "INSERT INTO ci_elements (window_id, link, sort_order) VALUES (?, ?, ?)",
            [windowId, elementLink, nextSortOrder]
        );
        await connection.commit();
        inTransaction = false;
        return res.status(201).json({ id: insert.insertId, windowId, link: elementLink });
    } catch (err) {
        if (inTransaction) await connection.rollback();
        console.error("Error in query execution (element POST):", err);
        return res.status(500).json({ message: "Database query failed (element POST)." });
    } finally {
        connection?.release();
    }
});

app.post("/authorized/add-workspace/", authenticateToken, async (req, res) => {
    const {workspaceName, username} = req.body;
    console.log("Received POST request with data:", {workspaceName, username});

    try {
        if (typeof workspaceName !== "string" || !workspaceName.trim() ||
            typeof username !== "string") {
            return res.status(400).json({ success: false, message: "Invalid workspace details." });
        }

        const [getID] = await pool.execute(
            `SELECT id FROM ci_users WHERE user_slug = ?`,
            [username.toLowerCase()]
        );

        console.log("User ID fetched from database:", getID);

        if (getID.length === 0) {
            return res.status(404).json({ success: false, message: "User not found." });
        }

        const title = workspaceName.trim();
        const [insert] = await pool.execute(
            `INSERT INTO ci_workspaces (slug, title, user_id, status)
            VALUES (?, ?, ?, 'private')`,
            [title.toLowerCase(), title, getID[0].id]
        );

        return res.status(201).json({ id: insert.insertId, title });
    } catch (err) {
        console.error("Error in query execution (workspace POST):", err);
        return res.status(500).json({ success: false, message: "Database query failed (workspace POST)" });
    }
});

app.delete("/authorized/remove-element/", authenticateToken, async (req, res) => {
    const {elementLink, windowName, workspaceId} = req.body;
    console.log("Received DELETE request with data:", {elementLink, windowName, workspaceId});
    
    
    // Check valid call

    // Check database legality (non-duplication, proper typing)

    // Update database accordingly

    // Return detailed analysis
    try {
        
        const [operation] = await pool.execute(
            `DELETE el FROM ci_elements AS el
            JOIN ci_windows AS wd
            ON el.window_id = wd.id
            WHERE el.link = ? AND wd.workspace_id = ? AND wd.slug = ?`,
            [elementLink, workspaceId, windowName.toLowerCase()]
        );
        if (!operation.affectedRows) return res.status(404).json({ message: "Element not found." });
        return res.json({ received: { elementLink, windowName, workspaceId } });

    } catch (err) {
        console.error("Error in query execution (element DELETE):", err);
        return res.status(500).json({ success: false, message: "Database query failed (element DELETE)" });
    }
});

app.delete("/authorized/remove-window/", authenticateToken, async (req, res) => {
    const {windowName, workspaceId} = req.body;
    console.log("Received DELETE request with data:", {windowName, workspaceId});

    try {
        const [operation] = await pool.execute(
            `DELETE FROM ci_windows
            WHERE slug = ? AND workspace_id = ?`,
            [windowName.toLowerCase(), workspaceId]
        );

    } catch (err) {
        console.error("Error in query execution (window DELETE):", err);
        return res.status(500).json({ success: false, message: "Database query failed (window DELETE)" });
    }
    console.log("Window deleted successfully:", {windowName, workspaceId});
    return res.status(201).json({received: {windowName, workspaceId}}); 
    // Check valid call

    // Check database legality (non-duplication, proper typing)

    // Update database accordingly

    // Return detailed analysis
});

app.delete("/authorized/remove-workspace/", authenticateToken, async(req, res) => {
    const {workspaceName, username} = req.body;
    console.log("Received DELETE request with data:", {workspaceName, username});
    
    // Check valid call

    // Check database legality (non-duplication, proper typing)

    // Update database accordingly

    try {
        const [getID] = await pool.execute(
            `SELECT id FROM ci_users WHERE user_slug = ?`,
            [username.toLowerCase()]
        );

        console.log("User ID fetched from database:", getID);

        if (getID.length === 0) {
            return res.status(404).json({ success: false, message: "User not found." });
        }

        const [insert] = await pool.execute(
            `DELETE FROM ci_workspaces 
            WHERE slug = ? AND user_id = ?`,
            [workspaceName.toLowerCase(), getID[0].id]
        );

    } catch (err) {
        console.error("Error in query execution (workspace DELETE):", err);
        return res.status(500).json({ success: false, message: "Database query failed (workspace DELETE)" });
    }
    console.log("Workspace deleted successfully:", {workspaceName, username});
    return res.status(201).json({received: { workspaceName, username}}); 

    // Return detailed analysis
});

app.use((req, res) => {
    res.status(404).sendFile(__dirname + '/public/htmls/404.html');
});

app.listen(port, () => {
    console.log("Listening, always...");
});

// Methods that we may very well need


// TODO: testare il metodo e adattarlo alle necessità

async function authenticateToken(req, res, next) {
    console.log("called checkAuth");
    const token = req.cookies.token;
    if (!token) {
        console.log("No token");
        warnNotAuthorized();
        return res.redirect(401, "/browse-new.html");
    }
    let username;
    console.log(req.body);
    if (req.body) {
        username = req.body.username;
    } else {
        username = req.params.username;
    }
    
    console.log(username, " requested authentication.");
    
    const [rows] = await pool.execute(
            `SELECT id, privileges FROM ci_users WHERE user_slug = ?`,
            [username]
        );
    
    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        console.log("Confronto i valori: ", payload.userId, " e ", rows[0].id);
        console.log("Your privileges are: ", rows[0].privileges);
        if (payload.userId != rows[0].id && rows[0].privileges == "default") {
            warnNotAuthorized();
            return res.redirect(302, "/index.html");
        }
        console.log("Authorized");
        next();
    }
    catch (err) {
        warnNotAuthorized
        return res.redirect(302, "/index.html");
    }
}

function warnNotAuthorized() {
        console.log("Error: Not authorized");
    }

async function userHasAuthToken(req, username) {
    console.log("called checkAuth");
    if(!req.cookies || username == "") {
        return false;
    }
    const token = req.cookies.token;
    if (!token) {
        return false;
    }
    
    console.log(username, " requested authentication.");
    
    const [rows] = await pool.execute(
            `SELECT id, privileges FROM ci_users WHERE user_slug = ?`,
            [username]
        );
    
    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        if (payload.userId != rows[0].id && rows[0].privileges == "default") {
            return false;
        }
        console.log("done!");
        return true;
    }
    catch (err) {
        return false;
    }
}

