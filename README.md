# Sapthagiri NPS University – Anonymous College Complaint Management System

A web-based complaint management system developed to help students submit complaints, track their progress and communicate concerns through a centralized platform.

## Project Overview

The **Anonymous College Complaint Management System** is designed for Sapthagiri NPS University to simplify the process of registering, managing and resolving student complaints.

The system provides separate portals for Students, Teachers and Administrators. Students can submit complaints and track their status using a unique Complaint ID and tracking PIN. Teachers can manage assigned complaints, while administrators can manage users, assign complaints and monitor overall complaint activity.

## Key Features

### Student Portal

- Student registration and secure login.
- Submit complaints anonymously.
- Generate a unique Complaint ID and tracking PIN.
- Track complaint status.
- View previously submitted complaints.
- Student dashboard with complaint statistics.

### Teacher Portal

- Secure teacher login.
- View assigned complaints.
- Update complaint status.
- Monitor complaint progress.
- Teacher dashboard.

### Admin Portal

- Secure administrator login.
- Admin dashboard with complaint statistics.
- Manage registered students.
- Manage teachers.
- View and manage complaints.
- Assign complaints to teachers.
- Monitor complaint status and reports.

## Technology Stack

| Component       | Technology                  |
| --------------- | --------------------------- |
| Frontend        | HTML, CSS, JavaScript       |
| Backend         | Java                        |
| Framework       | Spring Boot                 |
| Database        | MySQL                       |
| ORM             | Spring Data JPA / Hibernate |
| Security        | Spring Security, BCrypt     |
| Build Tool      | Maven                       |
| IDE             | Visual Studio Code          |
| Version Control | Git and GitHub              |
| Java Version    | Java 21                     |

## System Architecture

The application follows a client-server architecture.

1. **Frontend:** Provides interfaces for Students, Teachers and Administrators.
2. **Backend:** Spring Boot handles authentication, complaint management and application logic.
3. **Database:** MySQL stores user accounts, complaints and related information.
4. **Communication:** The frontend communicates with backend endpoints to perform application operations.

## Project Structure

```text
complaints/
│
├── frontend/
│   ├── assets/
│   ├── css/
│   ├── js/
│   └── pages/
│
├── src/
│   ├── main/
│   │   ├── java/
│   │   │   ├── edu/sapthagiri/complaints/
│   │   │   │   ├── config/
│   │   │   │   ├── controller/
│   │   │   │   ├── entity/
│   │   │   │   └── ComplaintsApplication.java
│   │   │   ├── edu/sapthagiri/repository/
│   │   │   └── service/
│   │   │
│   │   └── resources/
│   │       ├── static/
│   │       ├── application.properties.example
│   │       └── application-railway.properties
│   │
│   └── test/
│
├── .gitignore
├── mvnw
├── mvnw.cmd
└── pom.xml
```

## Software Requirements

Before running the project, install:

- Java Development Kit (JDK 21)
- MySQL Server 8.0 or compatible version
- MySQL Workbench (recommended)
- Visual Studio Code
- Git

## Installation and Setup

### Step 1 – Clone the Repository

```bash
git clone https://github.com/TarunNetrakar/sapthagiri-anonymous-complaint-system.git
```

### Step 2 – Open the Project

```bash
cd sapthagiri-anonymous-complaint-system
```

Open the folder in Visual Studio Code.

### Step 3 – Create the MySQL Database

Open MySQL Workbench and execute:

```sql
CREATE DATABASE sapthagiri_complaints;
```

### Step 4 – Configure Database Credentials

Navigate to:

`src/main/resources/`

Copy `application.properties.example` and rename the copy to:

`application.properties`

Update the database configuration with your local MySQL credentials:

```properties
spring.application.name=sapthagiri-complaint-system
server.port=8080

spring.datasource.url=jdbc:mysql://localhost:3306/sapthagiri_complaints?createDatabaseIfNotExist=true&useSSL=false&serverTimezone=Asia/Kolkata&allowPublicKeyRetrieval=true

spring.datasource.username=root
spring.datasource.password=YOUR_MYSQL_PASSWORD

spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=true
```

Replace `YOUR_MYSQL_PASSWORD` with your own MySQL password.

### Step 5 – Configure Initial Admin Account

Before the first application startup, set an environment variable in PowerShell:

```powershell
$env:ADMIN_INITIAL_PASSWORD = "YourStrongPassword"
```

The application uses this variable to create the initial administrator account when no Admin account exists.

Initial Admin ID:

`SNP-ADM-001`

Keep the password private.

### Step 6 – Run the Application

In the VS Code terminal, execute:

```powershell
.\mvnw.cmd spring-boot:run
```

Wait until Spring Boot starts successfully.

### Step 7 – Open the Application

Open your browser and visit:

**http://localhost:8080/**

## User Roles

| Role    | Responsibilities                                       |
| ------- | ------------------------------------------------------ |
| Student | Register, submit complaints and track complaint status |
| Teacher | View assigned complaints and update their status       |
| Admin   | Manage students, teachers, complaints and assignments  |

## Security Features

- Password hashing using BCrypt.
- Role-based access control.
- Separate access for Student, Teacher and Admin portals.
- Complaint tracking using a unique Complaint ID and PIN.
- Database credentials and sensitive configuration excluded from version control.

## Future Enhancements

- Email notifications for complaint status updates.
- Advanced complaint analytics and reporting.
- Improved mobile responsiveness.
- Additional complaint filtering and search options.

## Project Repository

GitHub: https://github.com/TarunNetrakar/sapthagiri-anonymous-complaint-system

## Developed For

**Sapthagiri NPS University**

Computer Science and Engineering Department

Academic Mini Project

---

_This project is developed for academic and educational purposes._
