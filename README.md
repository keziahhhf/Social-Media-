Circle — A Social Networking Platform

A lightweight, full-stack social networking application built with Node.js, Express.js, SQLite, and Vanilla JavaScript.

Circle allows users to create accounts, share posts, interact with other users, follow people, and build their own profiles through a clean and responsive web interface.

Overview

Circle is a full-stack social media application designed to demonstrate the development of a complete social networking platform.

The application provides user authentication, a personalized social feed, post interactions, user discovery, and profile management.

The project uses a RESTful API architecture, JWT-based authentication, and a relational SQLite database to manage users and their interactions.

Features
Authentication and User Management
User registration and login.
Secure password hashing using bcrypt.
JWT-based authentication.
Protected API endpoints.
Persistent login sessions using browser LocalStorage.
Social Feed
Create posts with a maximum length of 280 characters.
View posts from all users.
View posts from followed users.
Display post timestamps and author information.
Delete your own posts.
Post Interactions
Like and unlike posts.
View the total number of likes.
Add comments to posts.
View existing comments.
Display comment counts.
User Profiles
Individual user profile pages.
Display name and username.
Customizable profile biography.
Edit profile information.
View published posts.
Display follower and following counts.
Follow System
Follow and unfollow users.
Search and discover users.
View following relationships.
Personalized feed based on followed users.
User Interface
Clean and minimal interface.
Responsive layout for mobile and desktop.
Dynamic navigation.
Hash-based client-side routing.
Toast notifications.
Keyboard focus indicators.
Reduced-motion accessibility support.
Tech Stack
Technology	Purpose
HTML5	Frontend structure
CSS3	Styling and responsive design
JavaScript (Vanilla)	Frontend functionality
Node.js	Backend runtime
Express.js	REST API framework
SQLite	Relational database
better-sqlite3	Database integration
bcryptjs	Password hashing
JSON Web Token	Authentication
Fetch API	Client-server communication
LocalStorage	Client-side token persistence
Project Architecture

Circle follows a client-server architecture.

The frontend communicates with the backend through REST API endpoints. Express processes incoming requests, validates data, performs database operations, and returns JSON responses.

text
              CIRCLE APPLICATION
                      |
          +-----------+-----------+
          |                       |
       FRONTEND                BACKEND
          |                       |
   HTML / CSS / JS           Node.js
          |                       |
     Fetch API               Express.js
          |                       |
          +----------+------------+
                     |
                 REST API
                     |
                SQLite DB
                     |
          +----------+----------+
          |          |          |
        Users       Posts     Comments
          |          |          |
          +------- Likes -------+
                     |
                  Follows

Frontend

The frontend is developed using HTML, CSS, and Vanilla JavaScript without relying on a frontend framework.

It handles:

Dynamic rendering of application pages.
User authentication forms.
Feed and profile interfaces.
Post interactions.
API communication.
Client-side navigation.
Backend

The backend uses Node.js and Express.js to provide RESTful API endpoints.

It handles:

User registration and authentication.
JWT verification.
Post creation and deletion.
Likes and comments.
User search.
Follow relationships.
Profile updates.
Database queries.
Database Design

Circle uses SQLite to store application data.

The database contains five main tables.

1. Users

Stores account and profile information.

Column	Description
id	Unique user identifier
name	User's display name
username	Unique username
password	Hashed password
bio	Profile biography
2. Posts

Stores user-generated posts.

Column	Description
id	Unique post identifier
user_id	Author's user ID
content	Post content
created_at	Post creation timestamp
3. Comments

Stores comments associated with posts.

Column	Description
id	Unique comment identifier
post_id	Associated post ID
user_id	Comment author's ID
content	Comment content
created_at	Comment creation timestamp
4. Likes

Stores relationships between users and liked posts.

Column	Description
user_id	User who liked the post
post_id	Liked post ID

A composite primary key prevents duplicate likes by the same user on the same post.

5. Follows

Stores relationships between followers and followed users.

Column	Description
follower_id	User initiating the follow
following_id	User being followed

A composite primary key prevents duplicate follow relationships.

API Documentation

All API responses use JSON.

Protected endpoints require a JWT access token in the Authorization header:

http
Authorization: Bearer YOUR_JWT_TOKEN

Authentication
Method	Endpoint	Description	Access
POST	/api/register	Register a new user	Public
POST	/api/login	Authenticate a user	Public
Social Feed and Posts
Method	Endpoint	Description	Access
GET	/api/feed	Retrieve social feed	Optional
POST	/api/posts	Create a post	Protected
DELETE	/api/posts/:id	Delete an owned post	Protected

The feed supports two scopes:

all — Retrieves posts from all users.
following — Retrieves posts from followed users and the current user.

Example:

http
GET /api/feed?scope=following

Likes
Method	Endpoint	Description	Access
POST	/api/posts/:id/like	Like or unlike a post	Protected
Comments
Method	Endpoint	Description	Access
GET	/api/posts/:id/comments	Retrieve comments	Public
POST	/api/posts/:id/comments	Add a comment	Protected
Users and Profiles
Method	Endpoint	Description	Access
GET	/api/users	Search users	Optional
GET	/api/users/:username	Retrieve a user profile	Optional
POST	/api/users/:username/follow	Follow or unfollow a user	Protected
PUT	/api/me	Update current user profile	Protected
Installation and Setup
Prerequisites

Make sure you have installed:

Node.js
npm (included with Node.js)
Git (optional, for cloning the repository)
1. Clone the repository
bash
git clone https://github.com/YOUR_USERNAME/circle-social-network.git

2. Navigate to the project directory
bash
cd circle-social-network

3. Install dependencies
bash
npm install

4. Configure environment variables

Create a .env file in the project root:

env
PORT=3001
JWT_SECRET=your_long_random_secret


Install dotenv if you use this configuration:

bash
npm install dotenv


Then load it at the beginning of your server file:

javascript
require('dotenv').config();


The JWT secret should be kept private and should never be committed to GitHub.

5. Start the server
bash
node server.js

6. Open the application

Visit:

text
http://localhost:3001


The SQLite database is initialized automatically when the server starts.

Project Structure
text
circle-social-network/
│
├── public/
│   ├── index.html
│   ├── app.js
│   └── style.css
│
├── server.js
├── package.json
├── package-lock.json
├── .gitignore
├── .env
└── README.md


Note: The .env file and SQLite database should not be uploaded to the public repository.

Security Considerations

Circle includes several security-related implementations:

Passwords are hashed using bcrypt rather than stored as plain text.
JWT tokens are used to authenticate protected requests.
Authentication middleware protects restricted endpoints.
User input is trimmed and length-limited.
Parameterized SQL queries are used for database operations.
Users can only delete their own posts.
Users cannot follow themselves.

For production deployment, additional protections such as rate limiting, secure token storage, stronger environment configuration, and database foreign-key enforcement are recommended.

Future Improvements

Potential enhancements for future versions include:

Profile pictures and image uploads.
Real-time notifications.
Direct messaging.
Post editing.
Hashtags and post search.
Pagination and infinite scrolling.
Improved user discovery.
Password reset functionality.
Email verification.
Automated testing.
Deployment to a cloud hosting platform.
Learning Outcomes

This project demonstrates practical implementation of:

Full-stack web development.
RESTful API design.
Client-server communication.
Authentication and authorization.
JWT-based session management.
Password hashing.
Relational database design.
SQL queries and relationships.
Asynchronous JavaScript.
Dynamic DOM manipulation.
Responsive web design.
Running the Project
bash
npm install
node server.js


Open http://localhost:3001 in your browser.

Author

Developed as a full-stack web development project.

Project: Circle — Social Networking Platform

License

This project is available under the MIT License.

If you intend to use the MIT License, add a corresponding LICENSE file to the repository.