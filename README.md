# HEPS

HEPS is a React + Vite application for caregivers and pediatricians.

## Current Auth Setup

This project now uses Firebase for:

- Email/password authentication
- Storing user profile data in Firestore under the `users` collection

MongoDB is still present in the backend code for older APIs, but it is not required for frontend sign up or login.

## Run The App

1. Create [frontend/.env](/Users/pranavireddy/Documents/HEPS/frontend/.env) with your Firebase values.
2. In Firebase Console, enable `Authentication -> Email/Password`.
3. In Firebase Console, create a `Firestore Database`.
4. Start the frontend:

```bash
cd /Users/pranavireddy/Documents/HEPS/frontend
npm run dev
```

5. Open the local URL shown in the terminal, usually `http://localhost:5173`.

## Firestore Data

The app creates one document per user in:

- `users/{uid}`

Each document contains:

- `username`
- `email`
- `role`
- `createdAt`

## Recommended Firestore Rules

Use the rules in [firestore.rules](/Users/pranavireddy/Documents/HEPS/firestore.rules).
