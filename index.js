require('dotenv').config();
const path = require('path');
const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bcrypt = require('bcrypt');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// ─── DATABASE CONNECTION ───────────────────────────────────────────────────────
const db = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 4000,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || 'socialsync',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    ssl: process.env.DB_SSL === 'false' ? undefined : {
        minVersion: 'TLSv1.2',
        rejectUnauthorized: true
    }
});

db.getConnection((err, connection) => {
    if (err) {
        console.error('Database connection failed:', err);
        return;
    }
    console.log('Connected to TiDB / MySQL database!');
    connection.release();
});


// ─── AUTH ENDPOINTS ────────────────────────────────────────────────────────────

// 1. REGISTER - Create a new user account
app.post('/register', (req, res) => {
    const { firstName, lastName, userName, dateOfBirth, address, email, phone, password } = req.body;

    bcrypt.hash(password, 10, (err, hashedPassword) => {
        if (err) {
            res.status(500).json({ message: 'Error hashing password' });
            return;
        }

        const sql = `INSERT INTO USERS (firstName, lastName, userName, dateOfBirth, address, email, phone, password) 
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;

        db.query(sql, [firstName, lastName, userName, dateOfBirth, address, email, phone, hashedPassword], (err, result) => {
            if (err) {
                res.status(500).json({ message: 'Registration failed', error: err });
                return;
            }
            res.status(200).json({ message: 'User registered successfully', userID: result.insertId });
        });
    });
});


// 2. LOGIN - Login with username/email and password
app.post('/login', (req, res) => {
    const { userName, password } = req.body;

    const sql = `SELECT * FROM USERS WHERE userName = ? OR email = ?`;

    db.query(sql, [userName, userName], (err, result) => {
        if (err) {
            res.status(500).json({ message: 'Login failed', error: err });
            return;
        }
        if (result.length === 0) {
            res.status(404).json({ message: 'User not found' });
            return;
        }

        const user = result[0];

        bcrypt.compare(password, user.password, (err, match) => {
            if (err) {
                res.status(500).json({ message: 'Error comparing passwords' });
                return;
            }
            if (!match) {
                res.status(401).json({ message: 'Wrong password' });
                return;
            }
            res.status(200).json({ 
                message: 'Login successful', 
                userID: user.userID,
                userName: user.userName,
                firstName: user.firstName,
                lastName: user.lastName
            });
        });
    });
});


// ─── USER ENDPOINTS ────────────────────────────────────────────────────────────

// 3. SEARCH USERS - Search for users by username
app.get('/users/search', (req, res) => {
    const { query } = req.query;

    const sql = `SELECT userID, firstName, lastName, userName FROM USERS 
                 WHERE userName LIKE ? OR firstName LIKE ? OR lastName LIKE ?`;
    const searchTerm = `%${query}%`;

    db.query(sql, [searchTerm, searchTerm, searchTerm], (err, result) => {
        if (err) {
            res.status(500).json({ message: 'Search failed', error: err });
            return;
        }
        res.status(200).json(result);
    });
});


// 4. GET USER PROFILE - Get a user's profile by userID
app.get('/users/:userID', (req, res) => {
    const { userID } = req.params;

    const sql = `SELECT userID, firstName, lastName, userName, dateofbirth AS dateOfBirth, address, email, phone 
                 FROM USERS WHERE userID = ?`;

    db.query(sql, [userID], (err, result) => {
        if (err) {
            res.status(500).json({ message: 'Failed to get user', error: err });
            return;
        }
        if (result.length === 0) {
            res.status(404).json({ message: 'User not found' });
            return;
        }
        res.status(200).json(result[0]);
    });
});


// ─── POST ENDPOINTS ────────────────────────────────────────────────────────────

// 5. CREATE POST - Create a new post
app.post('/posts', (req, res) => {
    const { userID, content } = req.body;

    const sql = `INSERT INTO POSTS (userID, content) VALUES (?, ?)`;

    db.query(sql, [userID, content], (err, result) => {
        if (err) {
            res.status(500).json({ message: 'Failed to create post', error: err });
            return;
        }
        res.status(200).json({ message: 'Post created successfully', postID: result.insertId });
    });
});


// 6. GET ALL POSTS - Get all posts (feed)
app.get('/posts', (req, res) => {
    const sql = `SELECT POSTS.postID, POSTS.content, POSTS.postTime, 
                        USERS.userID, USERS.userName, USERS.firstName, USERS.lastName,
                        (SELECT COUNT(*) FROM LIKES WHERE LIKES.postID = POSTS.postID) as likeCount,
                        (SELECT COUNT(*) FROM DISLIKES WHERE DISLIKES.postID = POSTS.postID) as dislikeCount,
                        (SELECT COUNT(*) FROM COMMENTS WHERE COMMENTS.postID = POSTS.postID) as commentCount
                 FROM POSTS 
                 JOIN USERS ON POSTS.userID = USERS.userID
                 ORDER BY POSTS.postTime DESC`;

    db.query(sql, (err, result) => {
        if (err) {
            res.status(500).json({ message: 'Failed to get posts', error: err });
            return;
        }
        res.status(200).json(result);
    });
});


// 7. GET USER POSTS - Get all posts by a specific user
app.get('/posts/user/:userID', (req, res) => {
    const { userID } = req.params;

    const sql = `SELECT POSTS.postID, POSTS.content, POSTS.postTime,
                        USERS.userName, USERS.firstName, USERS.lastName,
                        (SELECT COUNT(*) FROM LIKES WHERE LIKES.postID = POSTS.postID) as likeCount,
                        (SELECT COUNT(*) FROM DISLIKES WHERE DISLIKES.postID = POSTS.postID) as dislikeCount,
                        (SELECT COUNT(*) FROM COMMENTS WHERE COMMENTS.postID = POSTS.postID) as commentCount
                 FROM POSTS 
                 JOIN USERS ON POSTS.userID = USERS.userID
                 WHERE POSTS.userID = ?
                 ORDER BY POSTS.postTime DESC`;

    db.query(sql, [userID], (err, result) => {
        if (err) {
            res.status(500).json({ message: 'Failed to get posts', error: err });
            return;
        }
        res.status(200).json(result);
    });
});


// 8. DELETE POST - Delete a post
app.delete('/posts/:postID', (req, res) => {
    const { postID } = req.params;

    const sql = `DELETE FROM POSTS WHERE postID = ?`;

    db.query(sql, [postID], (err, result) => {
        if (err) {
            res.status(500).json({ message: 'Failed to delete post', error: err });
            return;
        }
        res.status(200).json({ message: 'Post deleted successfully' });
    });
});


// ─── LIKE & DISLIKE ENDPOINTS ──────────────────────────────────────────────────

// 9. LIKE A POST - Also removes dislike if exists (toggle)
app.post('/likes', (req, res) => {
    const { userID, postID } = req.body;

    // First remove dislike if exists
    db.query(`DELETE FROM DISLIKES WHERE userID = ? AND postID = ?`, [userID, postID], (err) => {
        if (err) {
            res.status(500).json({ message: 'Failed to like post', error: err });
            return;
        }

        const sql = `INSERT INTO LIKES (userID, postID) VALUES (?, ?)`;
        db.query(sql, [userID, postID], (err, result) => {
            if (err) {
                // If already liked (duplicate primary key), remove the like (toggle off)
                if (err.code === 'ER_DUP_ENTRY') {
                    db.query(`DELETE FROM LIKES WHERE userID = ? AND postID = ?`, [userID, postID], (err) => {
                        if (err) {
                            res.status(500).json({ message: 'Failed to unlike post', error: err });
                            return;
                        }
                        res.status(200).json({ message: 'Post unliked' });
                    });
                    return;
                }
                res.status(500).json({ message: 'Failed to like post', error: err });
                return;
            }
            res.status(200).json({ message: 'Post liked successfully' });
        });
    });
});


// 10. DISLIKE A POST - Also removes like if exists (toggle)
app.post('/dislikes', (req, res) => {
    const { userID, postID } = req.body;

    // First remove like if exists
    db.query(`DELETE FROM LIKES WHERE userID = ? AND postID = ?`, [userID, postID], (err) => {
        if (err) {
            res.status(500).json({ message: 'Failed to dislike post', error: err });
            return;
        }

        const sql = `INSERT INTO DISLIKES (userID, postID) VALUES (?, ?)`;
        db.query(sql, [userID, postID], (err, result) => {
            if (err) {
                // If already disliked (duplicate primary key), remove the dislike (toggle off)
                if (err.code === 'ER_DUP_ENTRY') {
                    db.query(`DELETE FROM DISLIKES WHERE userID = ? AND postID = ?`, [userID, postID], (err) => {
                        if (err) {
                            res.status(500).json({ message: 'Failed to undislike post', error: err });
                            return;
                        }
                        res.status(200).json({ message: 'Post undisliked' });
                    });
                    return;
                }
                res.status(500).json({ message: 'Failed to dislike post', error: err });
                return;
            }
            res.status(200).json({ message: 'Post disliked successfully' });
        });
    });
});


// ─── COMMENT ENDPOINTS ─────────────────────────────────────────────────────────

// 11. ADD COMMENT
app.post('/comments', (req, res) => {
    const { userID, postID, content } = req.body;

    const sql = `INSERT INTO COMMENTS (userID, postID, content) VALUES (?, ?, ?)`;

    db.query(sql, [userID, postID, content], (err, result) => {
        if (err) {
            res.status(500).json({ message: 'Failed to add comment', error: err });
            return;
        }
        res.status(200).json({ message: 'Comment added successfully', commentID: result.insertId });
    });
});


// 12. GET COMMENTS FOR A POST
app.get('/comments/:postID', (req, res) => {
    const { postID } = req.params;

    const sql = `SELECT COMMENTS.commentID, COMMENTS.content, COMMENTS.commentTime,
                        USERS.userID, USERS.userName, USERS.firstName, USERS.lastName
                 FROM COMMENTS
                 JOIN USERS ON COMMENTS.userID = USERS.userID
                 WHERE COMMENTS.postID = ?
                 ORDER BY COMMENTS.commentTime ASC`;

    db.query(sql, [postID], (err, result) => {
        if (err) {
            res.status(500).json({ message: 'Failed to get comments', error: err });
            return;
        }
        res.status(200).json(result);
    });
});


// 13. DELETE COMMENT
app.delete('/comments/:commentID', (req, res) => {
    const { commentID } = req.params;

    const sql = `DELETE FROM COMMENTS WHERE commentID = ?`;

    db.query(sql, [commentID], (err, result) => {
        if (err) {
            res.status(500).json({ message: 'Failed to delete comment', error: err });
            return;
        }
        res.status(200).json({ message: 'Comment deleted successfully' });
    });
});


// ─── FRIEND REQUEST ENDPOINTS ──────────────────────────────────────────────────

// 14. SEND FRIEND REQUEST
app.post('/friendreqs', (req, res) => {
    const { userID, requested } = req.body;

    // Check if request already exists in either direction
    const checkSql = `SELECT * FROM FRIENDREQS 
                      WHERE (userID = ? AND requested = ?) OR (userID = ? AND requested = ?)`;

    db.query(checkSql, [userID, requested, requested, userID], (err, result) => {
        if (err) {
            res.status(500).json({ message: 'Failed to send friend request', error: err });
            return;
        }
        if (result.length > 0) {
            res.status(400).json({ message: 'Friend request already exists' });
            return;
        }

        // Check if already friends
        const friendCheckSql = `SELECT * FROM FRIENDS 
                                WHERE (userID = ? AND friend = ?) OR (userID = ? AND friend = ?)`;

        db.query(friendCheckSql, [userID, requested, requested, userID], (err, result) => {
            if (err) {
                res.status(500).json({ message: 'Failed to send friend request', error: err });
                return;
            }
            if (result.length > 0) {
                res.status(400).json({ message: 'Already friends' });
                return;
            }

            const sql = `INSERT INTO FRIENDREQS (userID, requested) VALUES (?, ?)`;
            db.query(sql, [userID, requested], (err, result) => {
                if (err) {
                    res.status(500).json({ message: 'Failed to send friend request', error: err });
                    return;
                }
                res.status(200).json({ message: 'Friend request sent successfully' });
            });
        });
    });
});


// 15. GET FRIEND REQUESTS - Get all pending requests for a user
app.get('/friendreqs/:userID', (req, res) => {
    const { userID } = req.params;

    const sql = `SELECT FRIENDREQS.userID, FRIENDREQS.reqTime,
                        USERS.userName, USERS.firstName, USERS.lastName
                 FROM FRIENDREQS
                 JOIN USERS ON FRIENDREQS.userID = USERS.userID
                 WHERE FRIENDREQS.requested = ?`;

    db.query(sql, [userID], (err, result) => {
        if (err) {
            res.status(500).json({ message: 'Failed to get friend requests', error: err });
            return;
        }
        res.status(200).json(result);
    });
});


// 16. ACCEPT FRIEND REQUEST
app.post('/friendreqs/accept', (req, res) => {
    const { userID, requested } = req.body;
    // userID = person who sent request, requested = person who is accepting

    // Delete the friend request
    const deleteSql = `DELETE FROM FRIENDREQS WHERE userID = ? AND requested = ?`;

    db.query(deleteSql, [userID, requested], (err) => {
        if (err) {
            res.status(500).json({ message: 'Failed to accept friend request', error: err });
            return;
        }

        // Add both directions in FRIENDS table
        const insertSql = `INSERT INTO FRIENDS (userID, friend) VALUES (?, ?), (?, ?)`;

        db.query(insertSql, [userID, requested, requested, userID], (err) => {
            if (err) {
                res.status(500).json({ message: 'Failed to add friends', error: err });
                return;
            }
            res.status(200).json({ message: 'Friend request accepted successfully' });
        });
    });
});


// 17. REJECT FRIEND REQUEST
app.delete('/friendreqs/reject', (req, res) => {
    const { userID, requested } = req.body;

    const sql = `DELETE FROM FRIENDREQS WHERE userID = ? AND requested = ?`;

    db.query(sql, [userID, requested], (err) => {
        if (err) {
            res.status(500).json({ message: 'Failed to reject friend request', error: err });
            return;
        }
        res.status(200).json({ message: 'Friend request rejected' });
    });
});


// ─── FRIENDS ENDPOINTS ─────────────────────────────────────────────────────────

// 18. GET FRIENDS LIST
app.get('/friends/:userID', (req, res) => {
    const { userID } = req.params;

    const sql = `SELECT USERS.userID, USERS.userName, USERS.firstName, USERS.lastName, FRIENDS.friendFrom
                 FROM FRIENDS
                 JOIN USERS ON FRIENDS.friend = USERS.userID
                 WHERE FRIENDS.userID = ?`;

    db.query(sql, [userID], (err, result) => {
        if (err) {
            res.status(500).json({ message: 'Failed to get friends', error: err });
            return;
        }
        res.status(200).json(result);
    });
});


// 19. REMOVE FRIEND (Unfriend)
app.delete('/friends', (req, res) => {
    const { userID, friendID } = req.body;

    // Remove both directions
    const sql = `DELETE FROM FRIENDS 
                 WHERE (userID = ? AND friend = ?) OR (userID = ? AND friend = ?)`;

    db.query(sql, [userID, friendID, friendID, userID], (err) => {
        if (err) {
            res.status(500).json({ message: 'Failed to remove friend', error: err });
            return;
        }
        res.status(200).json({ message: 'Friend removed successfully' });
    });
});


// ─── START SERVER ──────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});