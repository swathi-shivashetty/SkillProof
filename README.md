# SkillProof — Student Skill Verification & Discovery Platform

A full-stack commercial-grade SaaS web application built with **React.js + Tailwind CSS**, **Java 21 + Spring Boot + Spring Security (JWT)**, and **MySQL 8.0**.

## Architecture

- `frontend/` — React 18, Vite, Tailwind CSS, React Router, Axios, Lucide React
- `backend/` — Spring Boot 3.3.5, Spring Security, Spring Data JPA, JWT (`jjwt`), BCrypt, Local Storage service (extensible to cloud storage), Judge0 integration
- `database/schema.sql` — Normalized MySQL 8.0 schema with 12 tables (`users`, `student_profiles`, `skills`, `student_skills`, `projects`, `certificates`, `achievements`, `coding_questions`, `assessment_attempts`, `verification_requests`, `notifications`, `platform_reports`)

## Environment Variables (Backend)

| Variable | Default | Description |
|---|---|---|
| `DB_URL` | `jdbc:mysql://127.0.0.1:3306/skillproof_db?...` | MySQL JDBC connection string |
| `DB_USER` | `skillproof` | MySQL username |
| `DB_PASSWORD` | `skillproof123` | MySQL password |
| `JWT_SECRET` | Base64 dev secret | Base64-encoded HS256 secret (set a strong production secret) |
| `UPLOAD_DIR` | `./uploads` | Local directory for uploaded avatars, certificates, and project docs |
| `JUDGE0_API_URL` | *(empty)* | Judge0 base URL (e.g. `https://judge0-ce.p.rapidapi.com` or self-hosted Judge0) |
| `JUDGE0_API_KEY` | *(empty)* | Optional API key (`X-RapidAPI-Key` or `X-Auth-Token`) |
| `JUDGE0_RAPIDAPI_HOST` | *(empty)* | Optional RapidAPI host header |

> Note: If `JUDGE0_API_URL` is not configured, the coding assessment endpoints safely report that Judge0 is unconfigured instead of faking code execution.

## Running Locally

### 1. Database Setup
Run `database/schema.sql` on your MySQL 8.0 server (or allow Spring Boot to create/update tables automatically via `spring.jpa.hibernate.ddl-auto=update`).

### 2. Backend (Spring Boot)
```bash
cd backend
mvn spring-boot:run
```
The API server starts on `http://localhost:8080`. On first startup, `DataInitializer` seeds:
- **Admin account**: `admin@skillproof.edu` / `Admin@123` (sign in via **Admin Login** at `/admin/login`)
- **Skill catalog** across all 9 categories and **4 coding challenges** (`Easy`, `Medium`, `Hard`).
- Students can self-register at `/register` and sign in via **User Login** at `/login`.

## Role-Based Access Control (RBAC)
- **User (Student) Login (`/login`)**: Grants access to student dashboard, profile, skills, projects, certificates, achievements, coding assessments, settings, and public portfolio. Student accounts cannot sign in via Admin Login and are blocked from all `/admin/**` pages and `/api/admin/**` endpoints (`403 Forbidden`).
- **Admin Login (`/admin/login`)**: Restricted strictly to `ADMIN` accounts stored in MySQL. Grants access to Platform Overview, User Performance Analytics (with department breakdown & CSV export), Registered Students with full record inspection, Skill/Certificate Verifications, Projects Explorer, Coding Questions management, Admin Accounts provisioning, and Reports.

### 3. Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.
