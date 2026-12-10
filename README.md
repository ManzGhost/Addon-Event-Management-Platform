# EventHUB – Event Management & Registration Platform

EventHUB is a full-stack event management and registration platform that helps organizations create, customize, publish, and manage events. It provides event landing pages, dynamic registration forms, free ticket categories, participant management, QR code generation, and email confirmations.

Organizations can manage multiple events from a single dashboard, while participants can discover events and register through public event pages.

## Live Demo

- **Frontend:** `https://eventhub-euipf1srw-david-dhawans-projects.vercel.app/`
- **Backend API:** `https://addon-event-management-platform.onrender.com`
  
## Demo Credentials

### Admin Account

- **Email:** `ace876@gmail.com`
- **Password:** `Ace@1234`

### Organization Account

Create a new organization account using the Sign Up page.

> These are demo credentials for assignment evaluation. Configure the admin account securely through backend environment variables. Never commit real production passwords or secrets to GitHub.

---

## Features

### 1. Organization Authentication
- Organization registration and login.
- Secure JWT-based authentication.
- Password hashing using BCrypt.
- Organization profile management.
- Change password functionality.
- Organization account deletion.
- Protected organization dashboard.
- Organization-level data isolation.

### 2. Organization Dashboard
- View organization information.
- View total events.
- View published and draft events.
- View registration statistics.
- Manage multiple events.
- Access event management tools.

### 3. Event Management
- Create new events.
- View event details.
- Edit existing events.
- Delete events.
- Publish and unpublish events.
- Close and reopen registrations.
- Cancel events.
- Manage event information and settings.

### 4. Event Landing Page Builder
- Customize event landing pages.
- Add and manage page sections.
- Update event descriptions.
- Add images and other content.
- Upload images using Cloudinary.
- Create public-facing event pages.

### 5. Dynamic Registration Form Builder
- Create custom registration forms.
- Add different form fields.
- Configure field labels.
- Set required and optional fields.
- Collect participant information.
- Store registration answers.

### 6. Free Ticket Categories
- Create multiple ticket categories.
- Set ticket category names.
- Configure ticket capacity.
- Manage available tickets.
- Track registration counts.
- Prevent registrations beyond available capacity.

### 7. Public Event Registration
- Public event pages.
- Participant registration without organization login.
- Dynamic registration form.
- Ticket category selection.
- Unique registration IDs.
- Registration confirmation.
- QR code generation.
- Email confirmation when SMTP is configured.

### 8. Participant Management
- View registered participants.
- Search participants.
- Filter registrations.
- Paginated participant listing.
- View participant details.
- Export participant data to CSV.
- Access registration information.

### 9. Admin Dashboard
- Secure admin login.
- View registered organizations.
- Manage organizations.
- Activate and deactivate organizations.
- View and moderate events.
- View platform statistics.

### 10. Email Notifications
- Registration confirmation emails.
- Configurable SMTP integration.
- Email sending through Spring JavaMailSender.
- Registration data remains saved even if email delivery fails or SMTP is not configured.

### 11. File Upload
- Cloudinary integration.
- Upload event images.
- Store uploaded media URLs.
- Use uploaded images on event landing pages.

---

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript |
| Build Tool | Vite |
| Styling | Tailwind CSS |
| Routing | React Router |
| HTTP Client | Axios |
| Backend | Java 21 |
| Framework | Spring Boot 3.4 |
| Backend APIs | Spring Web |
| Security | Spring Security, JWT |
| Password Encryption | BCrypt |
| Database | MongoDB |
| Database Integration | Spring Data MongoDB |
| Email | JavaMailSender |
| QR Code | ZXing |
| File Storage | Cloudinary |
| Deployment | Vercel, Render |

---

## Project Structure

```text
EventHUB/
│
├── backend/
│   ├── src/
│   │   └── main/
│   │       ├── java/
│   │       │   └── com/eventhub/
│   │       │       ├── config/
│   │       │       ├── controller/
│   │       │       ├── dto/
│   │       │       ├── model/
│   │       │       ├── repository/
│   │       │       ├── security/
│   │       │       ├── service/
│   │       │       └── EventHubApplication.java
│   │       └── resources/
│   │           └── application.properties
│   ├── pom.xml
│   └── Dockerfile
│
├── src/
│   ├── components/
│   ├── pages/
│   ├── context/
│   ├── services/
│   ├── assets/
│   ├── App.tsx
│   └── main.tsx
│
├── public/
├── .env.example
├── package.json
└── README.md
```

---

## Prerequisites

Install the following before running the project locally:

- Java JDK 21
- Maven 3.9+
- Node.js 20+
- npm
- MongoDB local installation or MongoDB Atlas account
- Git

Node.js is used for the React frontend development and build process. The backend API and business logic are implemented in Java Spring Boot.

---

## Installation and Local Setup

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd EventHUB
```

### 2. Backend Setup

Open the backend directory:

```bash
cd backend
```

Configure the environment variables before starting the backend.

Build the project:

```bash
mvn clean package -DskipTests
```

Run the application:

```bash
mvn spring-boot:run
```

Backend runs at:

```text
http://localhost:8080
```

### 3. Frontend Setup

Open a new terminal:

```bash
cd EventHUB
```

Install dependencies:

```bash
npm install
```

Configure the frontend environment:

```env
VITE_API_BASE_URL=http://localhost:8080/api
```

Start the frontend:

```bash
npm run dev
```

Frontend runs at:

```text
http://localhost:5173
```

---

## Environment Variables

### Backend Environment Variables

Create the required environment variables in your local environment or deployment dashboard.

| Variable | Description |
|---|---|
| `PORT` | Backend server port |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | JWT signing secret |
| `JWT_EXPIRATION_MS` | JWT token expiration |
| `FRONTEND_URL` | Frontend URL for CORS |
| `ADMIN_EMAIL` | Admin login email |
| `ADMIN_PASSWORD` | Admin login password |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| `SMTP_HOST` | SMTP server hostname |
| `SMTP_PORT` | SMTP server port |
| `SMTP_USERNAME` | SMTP account username |
| `SMTP_PASSWORD` | SMTP account password |
| `SMTP_FROM` | Sender email address |

### Frontend Environment Variables

```env
VITE_API_BASE_URL=http://localhost:8080/api
```

### Example MongoDB Configuration

```properties
server.port=${PORT:8080}
spring.data.mongodb.uri=${MONGODB_URI:mongodb://localhost:27017/eventhub}
spring.data.mongodb.auto-index-creation=true
```

> Do not commit actual credentials, API keys, JWT secrets, or database passwords. Use `.env.example` with placeholder values.

---

## API Overview

The backend exposes REST APIs for authentication, organizations, events, registrations, participants, and admin operations.

| Module | Operations |
|---|---|
| Authentication | Register, login |
| Organization | Profile, update, change password, delete account |
| Events | Create, list, view, update, delete |
| Event Publishing | Publish, unpublish, close, reopen |
| Landing Page | Manage event landing page content |
| Registration Forms | Create and manage form fields |
| Tickets | Create and manage ticket categories |
| Public Registration | Register participants |
| Participants | Search, filter, paginate, export CSV |
| QR Codes | Generate registration QR codes |
| Admin | Login, organization management, event moderation, statistics |

All organization-specific operations must verify ownership using the authenticated user's identity. Public registration endpoints are accessible without organization authentication.

---

## Security

- JWT-based authentication.
- BCrypt password hashing.
- Protected API endpoints.
- Role-based access for admin and organizations.
- Organization-level data isolation.
- Server-side ownership validation.
- Input validation.
- Secure environment variable configuration.
- Registration capacity validation.
- Account deletion with authentication verification.

---

## Database

EventHUB uses MongoDB for storing application data.

Main collections include:

- Organizations
- Users
- Events
- Event Sections
- Registration Forms
- Form Fields
- Ticket Categories
- Registrations
- Registration Answers
- Admins

Database indexes and validation are used to support efficient queries and data integrity.

---

## Deployment

### Frontend – Vercel

1. Push the frontend code to GitHub.
2. Open Vercel.
3. Import the GitHub repository.
4. Configure the frontend environment variable:

```env
VITE_API_BASE_URL=https://YOUR-RENDER-BACKEND-URL/api
```

5. Deploy the application.

### Backend – Render

1. Open Render.
2. Create a new Web Service.
3. Connect the GitHub repository.
4. Configure the backend root directory as `backend`.
5. Configure the Dockerfile or the appropriate Maven build and Java start commands.
6. Add the required environment variables.
7. Deploy the backend.

### Database – MongoDB Atlas

1. Create a MongoDB Atlas account.
2. Create a database cluster.
3. Configure database access.
4. Configure network access.
5. Copy the MongoDB connection string.
6. Add it to Render as `MONGODB_URI`.

---

## Assignment Evaluation Guide

The evaluator can test the application using the following steps:

1. Open the deployed frontend URL.
2. Register a new organization account.
3. Log in to the organization dashboard.
4. Create a new event.
5. Customize the event landing page.
6. Create registration form fields.
7. Create free ticket categories.
8. Publish the event.
9. Open the public event URL.
10. Register as a participant.
11. Verify registration confirmation and QR code.
12. Return to the organization dashboard.
13. Search and view participants.
14. Export participant information as CSV.
15. Log in using the demo admin credentials.
16. Check organization management and event moderation.

---

## Known Limitations

- Email delivery requires valid SMTP configuration.
- Cloudinary uploads require valid Cloudinary credentials.
- Dashboard analytics depend on available registration data.
- The frontend may require login again after a page refresh depending on the authentication token storage implementation.
- Free deployment services may have cold starts or usage limits.

---

## Future Improvements

- Drag-and-drop landing page builder.
- More advanced analytics and charts.
- Advanced participant filters.
- Additional registration field types.
- Improved mobile responsiveness.
- Automated email reminders.
- More detailed admin reports.

---

## Author

**David Dhawan**

GitHub: `https://github.com/ManzGhost`

---

## License

This project was developed as an event management and registration platform assignment.

All rights reserved by the project author unless otherwise specified.
