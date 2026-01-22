
# WegoGym Backend Architecture Specification

## 1. Stack Overview
- **Runtime**: Node.js (v20+) with TypeScript
- **Framework**: Express.js (Stateless REST API)
- **Database**: PostgreSQL (Relational persistence)
- **Caching**: Redis (For session management and leaderboard caching)
- **AI Processing**: Google Gemini API via SDK
- **Security**: JWT (JSON Web Tokens) with 256-bit encryption

## 2. Relational Database Schema (PostgreSQL)

### Table: `users`
| Column | Type | Description |
|--------|------|-------------|
| id | UUID (PK) | Unique identifier |
| username | VARCHAR(50) | Unique display name |
| email | VARCHAR(100) | Unique login identifier |
| password_hash| TEXT | Salted Argon2/Bcrypt hash |
| weight | FLOAT | Latest body mass in kg |
| goal | ENUM | Bulking, Cutting, etc. |
| streak_count | INT | Current consecutive day count |
| last_active | DATE | Last day app was launched |
| last_complete| DATE | Last day 100% goals were met |

### Table: `meals`
| Column | Type | Description |
|--------|------|-------------|
| id | UUID (PK) | Unique log ID |
| user_id | UUID (FK) | Reference to `users.id` |
| log_date | DATE | YYYY-MM-DD for aggregation |
| calories | INT | Derived from AI analysis |
| protein | FLOAT | Macro data |
| ai_response | JSONB | Raw Gemini response for re-analysis |

## 3. Core API Endpoints

### Authentication
- `POST /api/v1/auth/register`: Initializes user profile with strict zero-state logic.
- `POST /api/v1/auth/login`: Issues JWT and refreshes session.

### Nutrition (Neural Engine)
- `POST /api/v1/nutrition/analyze`: Accepts base64 image -> Gemini API -> Stores result in `meals`.
- `GET /api/v1/nutrition/history`: Returns aggregated calories per day for Intensity Graph.

### Vision (Skeletal Engine)
- `POST /api/v1/vision/form-check`: Processes video frame -> Gemini API -> Stores `formScores`.

## 4. Scalability Logic
- **Image Compression**: Frontend compresses images to <1MB before transmission to optimize Gemini token usage and reduce latency.
- **Micro-services Ready**: Nutrition and Vision engines are isolated logic layers, allowing them to be moved to separate Lambda functions if traffic spikes.
