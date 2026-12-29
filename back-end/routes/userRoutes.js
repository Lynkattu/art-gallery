import bcrypt from "bcryptjs";
import pool from '../db/db.js';
import { v4 as uuidv4 } from 'uuid';
import jwt from 'jsonwebtoken';
import authentication from '../middleware/authentication.js';
import transporter from '../utils/mailer.js';
import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { rootPath } from 'get-root-path';


export default function(app, upload_user_icons) {
    const defaultIcon = "default_icon.png"; // Set a default icon URL

    /**
     * @swagger
     * tags:
     *   name: Users
     *   description: User management and authentication
     */

    // User registration
    /**
     * @swagger
     * /users/register:
     *   post:
     *     summary: Register a new user with a default icon
     *     tags: [Users]
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             type: object
     *             properties:
     *               username:
     *                 type: string
     *                 required: true
     *                 description: The user's username
     *               firstName:
     *                 type: string
     *                 required: true
     *                 description: The user's first name
     *               lastName:
     *                 type: string
     *                 required: true
     *                 description: The user's last name
     *               email:
     *                 type: string
     *                 required: true
     *                 description: The user's email address
     *               password:
     *                 type: string
     *                 required: true
     *                 description: The user's password
     *     responses:
     *       201:
     *         description: User registered successfully
     *       400:
     *         description: Bad request
     *       500:
     *         description: Internal server error
     */
    app.post("/users/register", async (req, res) => {
        const { username, firstName, lastName, email, password } = req.body;
        // Validation
        if (!username || !firstName || !lastName || !email || !password) {
            console.log("Validation failed: Missing fields");
            return res.status(400).json({ error: "All fields are required" });
        }

        let connection;

        try {
            // this is a transactional operation
            connection = await pool.getConnection();
            await connection.beginTransaction();

            // hash the password
            const hashedPassword = await bcrypt.hash(password, 10);
            // generate a UUID for the user and icon IDs
            const userId = uuidv4().replace(/-/g, '');
            const iconId = uuidv4().replace(/-/g, '');

            // Create the new user into the database
            await connection.query(
                "INSERT INTO users (id, username, firstName, lastName, email, password) VALUES (UNHEX(?), ?, ?, ?, ?, ?)",
                [userId, username, firstName, lastName, email, hashedPassword]
            );

            // Create the icon for the new user
            await connection.query(
                "INSERT INTO user_icons (id, user, icon) VALUES (UNHEX(?), UNHEX(?), ?)",
                [iconId, userId, defaultIcon]
            );

            // Commit transaction
            await connection.commit();

            console.log("User registered:", [username, email]);
            res.status(201).json({ message: "User registered successfully" });
        } catch (err) {
            if (connection) {
                try {
                    await connection.rollback();
                } catch (rollbackError) {
                    console.error("Rollback failed:", rollbackError);
                }
            }

            console.error("Error registering user:", err);
            res.status(500).json({ error: "Failed to register user" });
        } finally {
            if (connection) {
                try {
                    connection.release();
                } catch (releaseError) {
                    console.error("Connection release failed:", releaseError);
                }
            }
        }
    });

    // User login
    /**
     * @swagger
     * /users/login:
     *   post:
     *     summary: Login a user
     *     tags: [Users]
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             type: object
     *             properties:
     *               email:
     *                 type: string
     *                 required: true
     *                 description: The user's email address
     *               password:
     *                 type: string
     *                 required: true
     *                 description: The user's password
     *     responses:
     *       200:
     *         description: User logged in successfully
     *       400:
     *         description: Bad request
     *       500:
     *         description: Internal server error
     */
    app.post("/users/login", async (req, res) => {
        const { email, password } = req.body;
        try {
            //get id and password hash from db by email
            const [rows] = await pool.query(
                "SELECT id, password FROM users WHERE email = ?",
                [email]
            );
            //check if user exists
            if (rows.length === 0) {
                return res.status(400).json({ error: "Invalid email or password" });
            }
            const user = rows[0];
            //compare password with hash
            const isMatch = await bcrypt.compare(password, user.password);
            if (!isMatch) {
                return res.status(400).json({ error: "Invalid email or password" });
            }
            //convert Buffer to hex string for JWT payload
            const userIdHex = user.id.toString("hex");
            //jwt token generation
            const token = jwt.sign(
                { id: userIdHex },
                process.env.JWT_SECRET,
                { expiresIn: "24h" }
            );
            //set token in httpOnly cookie
            res.cookie("token", token, {
                httpOnly: true,
                secure: false, // set to true in production with HTTPS
                sameSite: "lax",
                maxAge: 24 * 60 * 60 * 1000
            });

            res.json({ message: "Logged in successfully" });
        } catch (err) {
            console.error("DB error during login:", err);
            res.status(500).json({ error: "Failed to login" });
        }
    });

    // User logout
    /**
     * @swagger
     * /users/logout:
     *   post:
     *     summary: Logout a user
     *     tags: [Users]
     *     responses:
     *       200:
     *         description: User logged out successfully
     *       500:
     *         description: Internal server error
     */
    app.post("/users/logout", (req, res) => {
        res.clearCookie("token");
        res.json({ message: "Logged out" });
    });

    // Get user profile
    /**
     * @swagger
     * /users/profile:
     *   get:
     *     summary: Get the logged-in user's profile
     *     tags: [Users]
     *     security:
     *       - cookieAuth: []
      *     responses:
      *       200:
      *         description: The user's profile information
      *       400:
      *         description: User not found
      *       500:
      *         description: Internal server error
     */
    app.get("/users/profile", authentication, async (req, res) => {
        try {
            const { id } = req.user;
            // check if id exists
            if (!id) {
                console.log("Authentication failed: No user ID");
                return res.status(400).json({ error: "User not found" });
            }
            // convert back to BINARY(16)
            const userIdBuffer = Buffer.from(id, "hex");
            // get id and password hash from db by email
            const [rows] = await pool.query(
                `SELECT HEX(users.id) AS id, 
                    users.email, 
                    users.username, 
                    users.firstName, 
                    users.lastName, 
                    user_icons.icon AS userIcon
                FROM users 
                LEFT JOIN user_icons ON users.id = user_icons.user
                WHERE users.id = ?
                `,
                [userIdBuffer]
            );
            // check if user exists
            if (rows.length === 0) {
                console.log("User not found with ID:", id);
                return res.status(404).json({ error: "User not found" });
            }
            console.log("User profile fetched:",  rows[0].id);
            res.json({ user: rows[0] });
        } catch (err) {
            console.error("DB error fetching profile:", err);
            res.status(500).json({ error: "Failed to fetch profile" });
        }
    });

    /*
    |--------------------------------------------------------------------------
    | Send Password Reset Link
    |--------------------------------------------------------------------------
    */

    /**
     * @swagger
     * /users/forgot-password:
     *   post:
     *     summary: Send a password reset link to the user's email
     *     tags: [Users]
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             type: object
     *             properties:
     *               email:
     *                 type: string
     *                 format: email
     *             required:
     *               - email
     *     responses:
     *       200:
     *         description: Reset link sent successfully
     *       400:
     *         description: Invalid email format
     *       500:
     *         description: Internal server error
     */

    app.post("/users/forgot-password", async (req, res) => {
    try {
        const { email } = req.body;
        // Get user ID by email for token generation, but do not reveal if email exists
        const [users] = await pool.query(
            `
            SELECT
                BIN_TO_UUID(id) AS id,
                email
            FROM users
            WHERE email = ?
            `,
            [email]
        );
        // Check if user exists - but always return success message to prevent email enumeration
        if (users.length === 0) {
            return res.json({
                message:
                "If the email exists, a reset link was sent",
            });
        }

        const user = users[0];

        //Generate JWT
        const resetToken = jwt.sign(
            {
                userId: user.id,
                type: "password-reset",
            },
            process.env.JWT_RESET_SECRET,
            {
                expiresIn: "15m",
            }
        );

        //Hash JWT Before DB Storage
        const tokenHash = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");

        // Calculate expiration time (15 minutes from now)
        const expiresAt = new Date(
        Date.now() + 15 * 60 * 1000
        );

        //Invalidate Previous Tokens
        await pool.query(
            `
            UPDATE password_resets
            SET used_at = NOW()
            WHERE user_id = UUID_TO_BIN(?)
            AND used_at IS NULL
            `,
            [user.id]
        );

        //Generate Unique ID for Token Record
        const id = uuidv4().replace(/-/g, '');

        //Store Token Record
        await pool.query(
            `
            INSERT INTO password_resets
            (id, user_id, token_hash, expires_at)
            VALUES (UNHEX(?), UUID_TO_BIN(?), ?, ?)
            `,
            [id, user.id, tokenHash, expiresAt]
        );

        //Reset URL - Frontend route that the user will visit to reset their password
        const resetUrl =
        `${process.env.FRONTEND_URL}` +
        `/reset-password/${resetToken}`;

        //Send Email
        await transporter.sendMail({
            to: user.email,
            subject: "Reset Your Password",
            html: `
                <h2>Password Reset</h2>
                <p>
                Click below to reset your password:
                </p>
                <a href="${resetUrl}">
                Reset Password
                </a>
                <p>
                Link expires in 15 minutes.
                </p>
            `,
        });

        return res.json({
        message:
            "If the email exists, a reset link was sent",
        });

        } catch (err) {
            console.error(err);

        return res.status(500).json({
            message: "Server error",
        });
        }
    });

    /*
    |--------------------------------------------------------------------------
    | RESET PASSWORD
    |--------------------------------------------------------------------------
    */
    /**
     * @swagger
     * /users/reset-password:
     *   post:
     *     summary: Reset the user's password using a valid reset token
     *     tags: [Users]
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             type: object
     *             properties:
     *               token:
     *                 type: string
     *                 description: The password reset token sent to the user's email
     *               password:
     *                 type: string
     *                 description: The new password to set for the user
     *             required:
     *               - token
     *               - password
     *     responses:
     *       200:
     *         description: Password reset successfully
     *       400:
     *         description: Invalid or expired token, or invalid token type
     *       500:
     *         description: Internal server error
     */

    app.post("/users/reset-password", async (req, res) => {
        try {
            const { token, password } = req.body;
            console.log("Reset password request received with token:", token);
            //Verify JWT Signature and Expiration
            let decoded;
            try {
                decoded = jwt.verify(
                    token,
                    process.env.JWT_RESET_SECRET
                );
            } catch (err) {
            return res.status(400).json({
                message: "Invalid or expired token",
            });
            }
            // Validate Token Type
            if (decoded.type !== "password-reset") {
                return res.status(400).json({
                    message: "Invalid token type",
                });
            }
            // Hash Incoming JWT
            const tokenHash = crypto
                .createHash("sha256")
                .update(token)
                .digest("hex");

            //Find Token Record
            const [rows] = await pool.query(
                `
                SELECT *
                FROM password_resets
                WHERE token_hash = ?
                AND used_at IS NULL
                AND expires_at > NOW()
                LIMIT 1
                `,
                [tokenHash]
            );

            if (rows.length === 0) {
                return res.status(400).json({
                    message: "Invalid or expired token",
                });
            }

            const resetRecord = rows[0];

        // Hash Password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Update User Password
        const [result] = await pool.query(
            `
            UPDATE users
            SET password = ?
            WHERE id = UUID_TO_BIN(?)
            `,
            [hashedPassword, decoded.userId]
        );

        console.log("Update result:", result);

        // Mark Token Used
        await pool.query(
            `
            UPDATE password_resets
            SET used_at = NOW()
            WHERE id = ?
            `,
            [resetRecord.id]
        );

        return res.json({
            message: "Password reset successful",
        });

        } catch (err) {
            console.error(err);

            return res.status(500).json({
                message: "Server error",
            });
        }
    });

    app.post("/users/:id/icon", async (req, res) => {
        try {
            const userId = req.params.id;
            if (!userId) {
                return res.status(400).json({ error: "User ID is required" });
            }
            // generate a UUID for the icon ID
            const iconId = uuidv4().replace(/-/g, '');
            
            await pool.query(
                "INSERT INTO user_icons (id, user, icon) VALUES (UNHEX(?), UNHEX(?), ?)",
                [iconId, userId, defaultIcon]
            );
        } catch (err) {
            console.error(err);
            return res.status(500).json({
                message: "Server error",
            });
        }
    });

    /** 
     * @swagger
     * /users/{id}/icon:
     *   put:
     *     tags: [Users]
     *     summary: Update a user's icon
     *     parameters:
     *       - in: path
     *         name: id
     *         schema:
     *           type: string
     *         required: true
     *         description: The ID of the user whose icon to update
     *     requestBody:
     *       required: true
     *       content:
     *         multipart/form-data:
     *           schema:
     *             type: object
     *             properties:
     *               uploaded_file:
     *                 type: string
     *                 format: binary
     *     security:
     *      - bearerAuth: []
     *     responses:
     *       200:
     *         description: Icon updated successfully
     *       400:
     *         description: Bad request
     *       500:
     *         description: Internal server error
    */
   
    app.put("/users/:id/icon", upload_user_icons.single("uploaded_file"), authentication, async (req, res) => {
        let connection;
        try {
            if (!req.file) return res.status(400).json({ error: "No file uploaded" });

            const userId = req.params.id;
            const newIconName = path.basename(req.file.path);

            if (!userId) {
                await fs.unlink(path.join(rootPath, `userIcons/${req.file.filename}`)); // delete the uploaded file
                return res.status(400).json({ error: "User ID is required" });
            }

            connection = await pool.getConnection();
            await connection.beginTransaction();

            const [rows] = await connection.query(
                `
                SELECT icon
                FROM user_icons
                WHERE user = UNHEX(?)
                `,
                [userId]
            );

            if (rows.length === 0) {
                await connection.rollback();
                await fs.unlink(path.join(rootPath, `userIcons/${req.file.filename}`)); // delete the uploaded file
                return res.status(404).json({ error: "User icon record not found" });
            }

            const previousIconName = rows[0].icon;

            await connection.query(
                `
                UPDATE user_icons
                SET icon = ?,
                    updated_at = NOW()
                WHERE user = UNHEX(?)
                `,
                [newIconName, userId]
            );

            // Delete the old icon file if it exists and is not the default icon
            if (previousIconName && previousIconName !== defaultIcon) {
                const previousIconFullPath = path.join(rootPath, `userIcons/${previousIconName}`);
                try {
                    await fs.access(previousIconFullPath); // Check if the file exists
                    await fs.unlink(previousIconFullPath); // Delete the file
                } catch (err) {
                    console.error("Error deleting previous icon:", err);
                    // You might want to handle this error differently, depending on your requirements
                }
            }

            await connection.commit();

            return res.json({ message: "Icon updated successfully", icon: newIconName });
        } catch (err) {
            console.error(err);
            await connection.rollback();
            return res.status(500).json({
                message: "Server error",
            });
        } finally {
            if (connection) {
                connection.release();
            }
        }
    });

    app.post('/users/:id/collections', authentication, async (req, res) => {
        const userId = req.params.id;
        const { name, isPublic } = req.body;

        if (!name || isPublic === undefined) {
            return res.status(400).json({ error: "Collection name is required and isPublic is required" });
        }

        try {
            // generate a UUID for the art ID
            const id = uuidv4().replace(/-/g, '');

            const [result] = await pool.query(
                `
                INSERT INTO art_collections (id, user_id, name, is_public)
                VALUES (UNHEX(?), UNHEX(?), ?, ?)
                `,
                [id, userId, name, isPublic]
            );

            res.status(201).json({ message: "Collection created successfully", id: result.insertId });
        } catch (err) {
            console.error("Error creating collection:", err);
            res.status(500).json({ message: "Failed to create collection" });
        }
    });

    app.get('/users/:id/collections', authentication, async (req, res) => {
        const userId = req.params.id;

        try {
            const [collections] = await pool.query(
                `
                SELECT HEX(id) as id, name, is_public, created_at, updated_at
                FROM art_collections
                WHERE user_id = UNHEX(?)
                `,
                [userId]
            );

            
            const collectionsData = collections.map((collection) => ({
                id: collection.id,
                name: collection.name,
                isPublic: collection.is_public,
                createdAt: collection.created_at,
                updatedAt: collection.updated_at
            }));

            res.status(200).json({ collections: collectionsData });
        } catch (err) {
            console.error("Error fetching collections:", err);
            res.status(500).json({ message: "Failed to fetch collections" });
        }
    });

    app.delete('/users/:userId/collections/:collectionId', authentication, async (req, res) => {
        const { userId, collectionId } = req.params;

        try {
            const [result] = await pool.query(
                `
                DELETE FROM art_collections
                WHERE id = UNHEX(?)
                AND user_id = UNHEX(?)
                `,
                [collectionId, userId]
            );

            if (result.affectedRows === 0) {
                return res.status(404).json({ message: "Collection not found or not owned by user" });
            }

            res.status(200).json({ message: "Collection deleted successfully" });
        } catch (err) {
            console.error("Error deleting collection:", err);
            res.status(500).json({ message: "Failed to delete collection" });
        }
    });

    // infinite scroll for collection arts
    app.get('/users/:userId/collections/:collectionId', async (req, res) => {
        try {
            const { collectionId, userId} = req.params;

            const [checkPrivacy] = await pool.query(
                `
                SELECT 
                    is_public
                FROM art_collections
                WHERE id = UNHEX(?)`
            )

            if (checkPrivacy.length === 0) {
                return res.status(404).json({ message: "Collection not found" });
            }

            const isPublic = checkPrivacy[0].is_public;

            if (!isPublic && req.user.id !== userId) {
                return res.status(403).json({ message: "You do not have access to this collection" });
            }

            const [rows] = await pool.query(
                `
                SELECT 
                    HEX(a.id) as id,
                    a.title, 
                    a.description,
                    a.file_path,
                    a.created_at, 
                    a.updated_at,
                    GROUP_CONCAT(t.name) AS tags
                FROM arts a
                INNER JOIN art_collection_arts aca 
                    ON a.id = aca.art_id
                INNER JOIN art_collections ac
                    ON ac.id = aca.collection_id
                LEFT JOIN art_tags t
                    ON a.id = t.art_id
                GROUP BY 
                    a.id,
                    a.title, 
                    a.description,
                    a.file_path,
                    a.created_at, 
                    a.updated_at
                ORDER BY a.created_at DESC
                WHERE ac.id = UNHEX(?)
                `,
                [collectionId]
            );


        } catch (err) {
            console.error("Error fetching collection:", err);
            res.status(500).json({ message: "Failed to fetch collection" });
        }
    });
}