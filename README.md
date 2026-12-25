# Educational-platform

## Email (password reset and verification)

Copy the `APP_URL`, `SMTP_*` and `MAIL_FROM` lines from `backend/.env.example` into `backend/.env`, fill them in, and restart the backend.
Without them, emails are not sent: they are printed in the backend terminal so you can open the links while developing.
Set `NODE_ENV=production` on a live server so links are never printed.
