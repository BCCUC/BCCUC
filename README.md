# 🏏 BCCUC — Cricket Management System

### 🏆 One Platform. Every Match. Every Player. Every Moment.

**BCCUC** is a modern, full-stack cricket management platform built to simplify tournament administration, team management, player statistics, and real-time cricket scoring.

Designed for cricket organizations, tournament authorities, players, and fans, BCCUC brings the entire cricket experience together in one place.

🌐 **Public statistics** · 🔐 **Member access** · ⚡ **Live scoring** · 📊 **Tournament analytics**

---

## 📖 Table of Contents

- [🌟 About BCCUC](#-about-bccuc)
- [✨ Key Features](#-key-features)
- [🏏 Cricket Scoring System](#-cricket-scoring-system)
- [🏆 Tournament Management](#-tournament-management)
- [📊 Rankings and Statistics](#-rankings-and-statistics)
- [🛠️ Technology Stack](#️-technology-stack)
- [📁 Project Structure](#-project-structure)
- [⚙️ Getting Started](#️-getting-started)
- [🔑 Environment Configuration](#-environment-configuration)
- [🧪 Testing and Quality Checks](#-testing-and-quality-checks)
- [🔄 Git Workflow](#-git-workflow)
- [🔒 Security](#-security)
- [🚀 Project Vision](#-project-vision)

---

## 🌟 About BCCUC

BCCUC aims to make cricket tournament management more organized, accessible, and efficient.

Instead of relying on disconnected spreadsheets, manual scorekeeping, and scattered statistics, BCCUC provides a centralized platform where authorized members can manage cricket activities while visitors can follow matches and explore player performances.

### 🎯 Our Mission

To deliver a reliable, professional, and user-friendly cricket management experience that connects tournament organizers, teams, players, and cricket enthusiasts.

### 👥 Who Is It For?

| Audience | What They Can Do |
|---|---|
| 👀 Visitors | Explore player statistics, teams, rankings, and live scores. |
| 🏏 Players | View profiles and individual performances. |
| 🧑‍💼 Members | Access authorized tournament management features. |
| 🏆 Tournament Authorities | Manage competitions and oversee match operations. |
| 📝 Authorized Scorers | Update ball-by-ball scores in real time. |

---

## ✨ Key Features

### 🌐 1. Public Cricket Experience

Cricket information should be accessible to everyone.

- 📊 Browse player statistics without creating an account.
- 👤 Explore individual player profiles.
- 🏏 View registered teams and their squads.
- ⚡ Follow live match scores.
- 📋 Explore detailed scorecards.
- 🏆 View tournament standings and rankings.
- 📈 Follow batting and bowling performances.

### 🔐 2. Member Authentication

A dedicated membership system provides access to protected functionality.

- 📝 Member registration.
- 🔑 Secure login.
- 🔒 Protected routes and API endpoints.
- 👥 Role-based access and authorization.
- ✅ Controlled access to tournament management and live scoring.

### ⚡ 3. Real-Time Match Updates

Keep everyone connected to the action.

- 🔴 Live match score updates.
- 🔄 Real-time communication using Socket.IO.
- 📡 Instant score synchronization for connected visitors.
- 📊 Updated scorecards and match information.
- 📝 Ball-by-ball scoring history.

### 👥 4. Team and Player Management

- 🏏 Manage registered teams.
- 👤 Maintain player information.
- 🧢 Display team captains.
- 📋 View team squads.
- 🔍 Navigate between team and player profiles.
- 📈 Connect player performances with match statistics.

### 🏆 5. Tournament Management

- 🏆 Create and manage tournaments.
- 📅 Maintain tournament seasons and years.
- 👥 Organize participating teams.
- ⚙️ Configure match formats.
- 🔢 Configure innings duration.
- 🥇 Manage League Stage and knockout competitions.
- 📊 Track standings and tournament performance.

---

## 🏏 Cricket Scoring System

BCCUC includes a ball-by-ball scoring system designed around cricket's scoring rules and match-management requirements.

### 🏏 Batting and Bowling

- Record runs, balls faced, boundaries, and sixes.
- Track wickets and dismissals.
- Calculate bowling figures.
- Record legal deliveries and extras.
- Maintain innings and match scorecards.

### ➕ Extras and Overthrows

The scoring system distinguishes between different types of extras.

| Scoring Event | Treatment |
|---|---|
| Bat-hit runs | Credited to the striker. |
| Bat-hit overthrow runs | Credited to the striker. |
| Byes | Recorded as extras. |
| Leg-byes | Recorded as extras. |
| No-ball running runs | Credited to the batter. |
| Wides | Recorded as extras. |
| No-balls | Do not count as legal deliveries. |

Byes and leg-byes support variable completed-run counts.

### 💥 Wicket Management

Supported dismissal types include:

- Bowled
- Caught
- LBW
- Run Out
- Stumped
- Hit Wicket
- Retired Out
- Obstructing the Field
- Hit the Ball Twice
- Timed Out

Run-out scoring supports completed runs and selection of the dismissed batter without incorrectly recording the event as a boundary.

### ↩️ Undo and Redo

Scoring mistakes should never compromise match records.

- ↩️ Undo previous scoring events.
- ↪️ Redo previously undone events.
- 📜 Maintain a scoring timeline.
- 🔄 Restore the appropriate match state.

### ⚙️ Match Configuration

Innings duration is configurable:

- 2 overs per innings
- 3 overs per innings
- 4 overs per innings

This allows tournaments to choose a suitable match format.

### 🧠 Advanced Match Rules

BCCUC also supports specialized tournament and scoring logic, including:

- 🔄 Bowling rotation restrictions.
- 🎯 Bowling eligibility checks.
- 🚦 League Stage opening batter participation rules.
- 🎳 League Stage bowling participation requirements.
- 💥 Power Play and Double-Trouble scoring.
- 🏅 Player of the Match selection.

---

## 🏆 Tournament Management

BCCUC supports structured tournament competitions.

### 🏟️ Competition Structure

- League Stage matches.
- Knockout-stage matches.
- Tournament-specific team participation.
- Match completion and result management.
- Configurable innings duration.

### 📊 Points Table

| Match Result | Points |
|---|---:|
| 🥇 Win | 2 |
| ❌ Loss | 0 |

Every completed match has a winner and a loser.

### 🏅 Player of the Match

- Calculate performance-based recommendations.
- Allow the scorer to select the award recipient.
- Save the award with match completion.
- Display the award in match information.

---

## 📊 Rankings and Statistics

BCCUC provides performance information to help tournament authorities evaluate players.

### 🏏 Batting Rankings

Players can be evaluated using:

- Total runs.
- Batting average.
- Strike rate.
- Innings played.
- Fours and sixes.

### 🎳 Bowling Rankings

Bowling performance can be evaluated using:

- Total wickets.
- Bowling average.
- Economy rate.
- Overs bowled.
- Runs conceded.

### 📅 Tournament Seasons

Tournament years are managed explicitly through the `season_year` field.

This keeps rankings associated with the correct tournament season rather than relying on tournament creation dates.

---

## 🛠️ Technology Stack

BCCUC uses a modern JavaScript-based full-stack architecture.

| Layer | Technology |
|---|---|
| ⚛️ Frontend | React.js |
| ⚡ Build Tool | Vite |
| 🟢 Backend Runtime | Node.js |
| 🚀 API Framework | Express.js |
| 🐘 Database | PostgreSQL |
| 🔌 Database Driver | node-postgres (`pg`) |
| 📡 Real-Time Engine | Socket.IO |
| 🔑 Authentication | JSON Web Tokens (JWT) |
| 🔐 Password Hashing | bcryptjs |
| ⚙️ Configuration | dotenv |
| 🌍 Cross-Origin Requests | CORS |

---

## 📁 Project Structure

```text
BCCUC/
│
├── 📂 backend/
│   ├── 📂 src/
│   │   ├── 📂 config/          # Database and application configuration
│   │   ├── 📂 controllers/     # Request handling
│   │   ├── 📂 middleware/      # Authentication and authorization
│   │   ├── 📂 routes/          # API routes
│   │   ├── 📂 services/        # Business logic and database operations
│   │   └── server.js           # Backend entry point
│   │
│   └── package.json
│
├── 📂 frontend/
│   ├── 📂 src/
│   │   ├── 📂 components/      # Reusable UI components
│   │   ├── 📂 pages/           # Application pages
│   │   ├── 📂 services/        # API communication
│   │   ├── App.jsx
│   │   └── main.jsx
│   │
│   └── package.json
│
├── 📄 README.md
└── .gitignore
```

---

## ⚙️ Getting Started

Follow these steps to set up BCCUC locally.

### 📋 Prerequisites

Make sure you have installed:

- 🟢 [Node.js](https://nodejs.org/)
- 📦 npm
- 🐘 [PostgreSQL](https://www.postgresql.org/)
- 🔧 [Git](https://git-scm.com/)
- 💻 [Visual Studio Code](https://code.visualstudio.com/) (recommended)

### 1️⃣ Clone the Repository

```bash
git clone YOUR_REPOSITORY_URL
cd BCCUC
```

### 2️⃣ Set Up the Backend

```bash
cd backend
npm install
```

Configure the backend environment variables using the project's environment configuration.

Start the backend using the development script defined in `backend/package.json`.

### 3️⃣ Set Up the Frontend

Open a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

Vite will display the frontend development URL in your terminal.

### 4️⃣ Configure PostgreSQL

- Create the PostgreSQL database.
- Configure the backend database connection.
- Apply the project's database schema and migrations.
- Verify that the backend can connect successfully.

### 5️⃣ Run the Application

Start the backend and frontend in separate terminals.

Once both services are running, open the local frontend URL provided by Vite.

---

## 🔑 Environment Configuration

Backend configuration is managed using environment variables.

Create a local `.env` file inside the backend directory.

The exact variable names should match those referenced by the backend configuration.

Typical configuration categories include:

| Configuration | Purpose |
|---|---|
| Database connection | PostgreSQL connectivity |
| Server port | Backend server configuration |
| JWT secret | Authentication token signing |
| Environment | Development or production |
| Frontend origin | CORS configuration |

⚠️ **Security reminder:** Never commit `.env` files, database passwords, JWT secrets, or other sensitive credentials.

---

## 🧪 Testing and Quality Checks

Before merging a feature, verify that it works correctly.

### Backend

Run the test script configured in the backend package:

```bash
npm test
```

### Frontend

Run the production build:

```bash
npm run build
```

### ✅ Verification Checklist

- [ ] Backend starts successfully.
- [ ] PostgreSQL connection works.
- [ ] Frontend development server starts.
- [ ] Production build completes successfully.
- [ ] Authentication and protected routes work.
- [ ] Public pages display correctly.
- [ ] Live scoring updates work.
- [ ] Match scorecards show correct statistics.
- [ ] Undo and Redo behave correctly.
- [ ] Tournament rankings display the correct season.
- [ ] Responsive layouts work across devices.

---

## 🔄 Git Workflow

BCCUC development follows a feature-branch workflow.

### 🌱 Create a Feature Branch

```bash
git checkout -b feature/feature-name
```

### 💾 Stage and Commit Changes

```bash
git add .
git commit -m "feat(scope): describe the change"
```

### 🚀 Push the Branch

```bash
git push -u origin feature/feature-name
```

### 🔀 Create a Pull Request

1. Open the repository on GitHub.
2. Create a Pull Request targeting `main`.
3. Review the changes.
4. Verify the feature and resolve any issues.
5. Merge the Pull Request.

---

## 🔒 Security

Security and data integrity are essential to BCCUC.

- 🔐 Hash passwords before storing them.
- 🎟️ Use JWT authentication for protected operations.
- 🛡️ Enforce authorization on the backend.
- ✅ Validate incoming API data.
- 🔒 Protect sensitive database operations.
- 🚫 Never expose secrets in frontend code.
- 📁 Keep `.env` files out of version control.
- 🔄 Maintain consistent match and tournament records.

---

## 🚀 Project Vision

BCCUC is being developed with a long-term goal of becoming a comprehensive cricket management platform.

Future development can expand the platform with:

- 📱 Improved mobile experience.
- 📈 Advanced player performance analytics.
- 🏆 Enhanced tournament administration.
- 📊 More detailed statistical reports.
- 🔔 Match and tournament notifications.
- 🌍 A richer public cricket experience.

---

## 🤝 Contributing

Contributions, suggestions, and improvements are welcome.

If you would like to contribute:

1. Create a feature branch.
2. Implement your changes.
3. Test your implementation.
4. Submit a Pull Request with a clear description.

Please keep changes focused, maintainable, and consistent with the existing architecture.

---

## ❤️ Built for the Love of Cricket

**BCCUC — Bringing Cricket Management Together.**

🏏 Play. 📊 Perform. 🏆 Compete. ❤️ Celebrate Cricket.

We are live now
https://bccuc.vercel.app/

Tested in Unity Complex Premier League UCPL
