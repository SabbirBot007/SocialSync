# SocialSync 🔗

A simple full-stack social media platform built with **Node.js**, **Express**, **MySQL** and vanilla **HTML/CSS/JS**.

---

## Features

- **User Registration & Login** with bcrypt password hashing
- **Create, view and delete posts**
- **Like & Dislike posts** — togglable, mutually exclusive
- **Comment** on posts
- **Send, accept and reject friend requests**
- **Unfriend** users
- **Search users** by username, first name or last name
- **User profile page** with age calculated from date of birth, post count and friend count

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | HTML, CSS, JavaScript |
| Backend | Node.js, Express.js |
| Database | MySQL 8.0+ |
| Password Hashing | bcrypt |

---

## Project Structure

```
socialsync/
├── index.js          # Backend server & all API endpoints
├── login.html        # Login page
├── register.html     # Registration page
├── feed.html         # Main feed — posts, likes, comments, search
├── friends.html      # Friend requests & friends list
├── profile.html      # User profile page
├── package.json
└── node_modules/
```

---

## Database Schema

The MySQL database is named `socialsync` and contains 7 tables:

| Table | Description |
|-------|-------------|
| `USERS` | Stores user accounts |
| `POSTS` | Stores user posts |
| `LIKES` | Tracks which user liked which post |
| `DISLIKES` | Tracks which user disliked which post |
| `COMMENTS` | Stores comments on posts |
| `FRIENDREQS` | Stores pending friend requests |
| `FRIENDS` | Stores confirmed friendships |

---

## Installation & Setup

### Prerequisites

- [Node.js](https://nodejs.org/) installed
- MySQL 8.0+ installed and running

### 1. Clone the repository

```bash
git clone https://github.com/your-username/socialsync.git
cd socialsync
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up the database

Open MySQL and run your database script:

```bash
mysql -u root -p < demoSocialMediaDB.sql
```

Or manually run the SQL in MySQL Workbench / CLI.

### 4. Configure database credentials

Open `index.js` and update the connection details:

```javascript
const db = mysql.createConnection({
    host: 'localhost',
    user: 'your_mysql_username',     // change this
    password: 'your_mysql_password', // change this
    database: 'socialsync'
});
```

### 5. Start the server

```bash
node index.js
```

You should see:
```
Server is running on port 3000
Connected to MySQL database!
```

### 6. Open the app

Open `login.html` directly in your browser and start using SocialSync!

---

## API Endpoints

### Auth

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/register` | Register a new user |
| POST | `/login` | Login with username/email and password |

#### POST `/register`
```json
{
    "firstName": "John",
    "lastName": "Smith",
    "userName": "john123",
    "dateOfBirth": "1990-01-01",
    "address": "New York",
    "email": "john@gmail.com",
    "phone": "1234567890",
    "password": "mypassword123"
}
```

#### POST `/login`
```json
{
    "userName": "john123",
    "password": "mypassword123"
}
```

---

### Users

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/users/search?query=john` | Search users by name or username |
| GET | `/users/:userID` | Get a user's profile |

---

### Posts

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/posts` | Get all posts (feed) |
| GET | `/posts/user/:userID` | Get all posts by a specific user |
| POST | `/posts` | Create a new post |
| DELETE | `/posts/:postID` | Delete a post |

#### POST `/posts`
```json
{
    "userID": 1,
    "content": "Hello everyone!"
}
```

---

### Likes & Dislikes

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/likes` | Like a post (togglable, removes dislike if exists) |
| POST | `/dislikes` | Dislike a post (togglable, removes like if exists) |

#### POST `/likes` or `/dislikes`
```json
{
    "userID": 1,
    "postID": 5
}
```

---

### Comments

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/comments/:postID` | Get all comments for a post |
| POST | `/comments` | Add a comment |
| DELETE | `/comments/:commentID` | Delete a comment |

#### POST `/comments`
```json
{
    "userID": 1,
    "postID": 5,
    "content": "Great post!"
}
```

---

### Friend Requests

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/friendreqs` | Send a friend request |
| GET | `/friendreqs/:userID` | Get all pending requests for a user |
| POST | `/friendreqs/accept` | Accept a friend request |
| DELETE | `/friendreqs/reject` | Reject a friend request |

#### POST `/friendreqs`
```json
{
    "userID": 1,
    "requested": 2
}
```

#### POST `/friendreqs/accept`
```json
{
    "userID": 1,
    "requested": 2
}
```

---

### Friends

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/friends/:userID` | Get friends list |
| DELETE | `/friends` | Remove a friend |

#### DELETE `/friends`
```json
{
    "userID": 1,
    "friendID": 2
}
```

---

## Notes

- The server runs on **port 3000** by default
- Passwords are hashed using **bcrypt** with 10 salt rounds — plain text passwords are never stored
- Duplicate likes/dislikes are prevented at the database level using composite primary keys
- Friend requests are checked for duplicates in both directions before inserting
- When a friendship is accepted, two rows are inserted in the `FRIENDS` table (both directions) so both users see each other in their friends list

---

## License

This project is for educational purposes.
