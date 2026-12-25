<div align="center">

# EduPlatform

**Study with a tutor that asks you questions back.**

AI quizzes, mock interviews, resume feedback and research help, from Class 1 to a postgraduate thesis.

[**Open the live site**](https://eduplatform-dun-pi.vercel.app) · [Run it locally](#run-it-locally) · [Deploy your own](#deploy-to-vercel)

![React](https://img.shields.io/badge/React_18-A94F5C?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite_5-A94F5C?logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-1F5A45?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express_4-1F5A45?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-1F5A45?logo=mongodb&logoColor=white)
![Gemini](https://img.shields.io/badge/Google_Gemini-143C31?logo=googlegemini&logoColor=white)

<img src="docs/images/home.jpg" alt="EduPlatform home page with a sample quiz question" width="900">

</div>

## What it does

Most study tools stop at a score. EduPlatform remembers which questions a student got wrong and builds the next quiz from them. A topic counts as weak until the student averages 70% across their last three quizzes on it.

<img src="docs/images/progress.jpg" alt="Example of a student's quiz scores rising until a weak topic is cleared" width="900">

Each student sees the tools that suit their stage:

| Tool | School | Undergraduate | Postgraduate |
|---|:---:|:---:|:---:|
| AI quizzes with an explanation for every answer | ✓ | ✓ | ✓ |
| Progress history and weak-topic practice | ✓ | ✓ | ✓ |
| AI assistant | ✓ | ✓ | ✓ |
| Learning videos from YouTube | ✓ | ✓ | |
| Plagiarism check | | ✓ | ✓ |
| Mock interview with scored answers and a report | | ✓ | |
| Resume analyzer (PDF, DOCX or TXT) | | ✓ | |
| Career path planner for higher studies | | ✓ | |

Administrators get a separate dashboard for users, courses and recent activity.

<img src="docs/images/tools.jpg" alt="Example mock interview feedback, plagiarism check and career path results" width="900">

## How it works

```mermaid
flowchart LR
    A[React app] -->|/api with a JWT| B[Express API]
    B --> C[(MongoDB)]
    B --> D[Google Gemini]
    B --> E[YouTube Data API]
    B -.->|optional| F[SMTP email]
```

| Part | Built with |
|---|---|
| Frontend | React 18, Vite, React Router, Axios, Lucide icons |
| Backend | Node.js, Express, Mongoose, Multer |
| AI | Google Gemini, with fallback models when one is overloaded |
| Accounts | JSON Web Tokens, bcrypt password hashing, rate-limited sign-in |
| Files | `pdf-parse` and `mammoth` read uploads in memory |
| Hosting | Vercel and MongoDB Atlas |

## Run it locally

You need [Node.js](https://nodejs.org) 22 or newer and a [Gemini API key](https://aistudio.google.com/apikey). For learning videos, you also need a [YouTube Data API key](https://console.cloud.google.com/apis/library/youtube.googleapis.com).

**1. Get the code and install it**

```bash
git clone https://github.com/virajrandhirbrand-dotcom/Educational-platform.git
cd Educational-platform
npm --prefix backend install
npm --prefix frontend install
```

**2. Create `backend/.env`**

```ini
MONGO_URI=mongodb://127.0.0.1:27017/eduplatform
JWT_SECRET=use-a-long-random-value
GEMINI_API_KEY=your-gemini-key
YOUTUBE_API_KEY=your-youtube-key
PORT=5001
```

**3. Start each part in its own terminal**

```bash
npm --prefix backend run db      # local MongoDB; skip this if you already run one
npm --prefix backend run dev     # API on http://localhost:5001
npm --prefix frontend run dev    # website on http://localhost:5173
```

The first run of `db` downloads a MongoDB server. Sample courses and internships are added automatically.

**4. Create an administrator (optional)**

Admin accounts can't be created from the sign-up page. Use the command line:

```bash
npm --prefix backend run create-admin -- <email> <password>
```

## Settings

All settings go in `backend/.env`. Never commit this file.

| Name | Needed | Purpose |
|---|---|---|
| `MONGO_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Signs login tokens. Use a long random value |
| `GEMINI_API_KEY` | For AI tools | Quizzes, interviews, resume and plagiarism feedback |
| `YOUTUBE_API_KEY` | For videos | Learning video search |
| `PORT` | No | API port, `5001` by default |
| `APP_URL` | No | Website address used in email links |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | For email | Password reset and email verification |

Without SMTP settings, emails are printed in the backend terminal during development. On a live site, password reset stays unavailable until email is set up.

## Deploy to Vercel

The website and API deploy together as one Vercel project.

1. Create a free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) cluster and a database user. Under **Network Access**, allow `0.0.0.0/0`, because Vercel's addresses change. Use a long generated password.
2. Link the folder to a Vercel project:

   ```bash
   npx vercel@latest link
   ```

3. Run the setup script. It checks the database, saves your keys to Vercel and publishes the site:

   ```bash
   node scripts/vercel-setup.mjs
   ```

To publish later changes, run `npx vercel@latest deploy --prod`. Uploads are limited to 4 MB because of Vercel's request size limit.

## Project structure

```text
├── api/              Vercel entry point for the API
├── backend/
│   ├── controllers/  Request handling and AI prompts
│   ├── middleware/   Login and role checks
│   ├── models/       MongoDB collections
│   ├── routes/       API addresses
│   ├── scripts/      Local database and admin commands
│   └── utils/        Gemini, email, progress and file reading
├── frontend/src/
│   ├── components/   Dashboards and study tools
│   ├── pages/        Landing, login, sign-up and profile
│   └── ui/           Shared interface parts
├── scripts/          Vercel setup
└── vercel.json
```

<details>
<summary><strong>Main API routes</strong></summary>

<br>

Send the login token in the `x-auth-token` header.

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/api/health` | Check that the API is running |
| `POST` | `/api/auth/register` | Create a student account |
| `POST` | `/api/auth/login` | Log in |
| `GET`, `PUT` | `/api/auth/me` | Read or update your profile |
| `POST` | `/api/ai-quiz/generate-quiz` | Generate a quiz |
| `POST` | `/api/quizzes/submit` | Submit quiz answers |
| `GET` | `/api/progress` | Results and weak topics |
| `POST` | `/api/ai/mock-interview/generate-questions` | Start a mock interview |
| `POST` | `/api/resume/analyze` | Analyze a resume |
| `POST` | `/api/plagiarism/analyze-document` | Check a document |
| `POST` | `/api/career-path/recommendations` | Plan higher studies |
| `POST` | `/api/youtube/search` | Find learning videos |

</details>

## Good to know

- AI answers can be wrong. Check important facts with a teacher or adviser.
- The plagiarism check is an AI estimate. It does not search published work or replace a college's official check.
- Resume files are not stored. Only the score and feedback are saved, and students can delete them.

## Contributing

Found a bug or have an idea? [Open an issue](https://github.com/virajrandhirbrand-dotcom/Educational-platform/issues). For code changes, fork the repository, make a branch and open a pull request. Run `npm --prefix frontend run build` first to check that the site still builds.
