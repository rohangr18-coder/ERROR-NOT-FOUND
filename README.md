# FEST CASINO NIGHT

A full-stack virtual play-money casino platform built for college festivals. Students register with 1,000 complimentary virtual chips, join live casino tables, play server-authoritative Blackjack, Dice Duel, and High Card, and compete on a real-time Firestore leaderboard.

> **Virtual Entertainment Only:** No real money, no deposits, no withdrawals, and no payment gateways.

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, React Router, Lucide Icons
- **Backend:** Node.js, Express.js REST APIs (`/api/*`), server-side `crypto.randomInt` RNG
- **Database & Auth:** Firebase Authentication + Cloud Firestore with real-time `onSnapshot` listeners and hardened `firestore.rules`

## Project Structure

- `src/` — React pages, layouts, context providers, hooks, Firebase client SDK, and UI components
- `server/` — Express config, auth/RBAC middleware, Firestore REST client, game engines, controllers, and routes
- `server.ts` — Full-stack Express + Vite server running on port 3000
- `firestore.rules` & `firebase-blueprint.json` — Database schema blueprint and security rules

## Firebase Authentication Setup

1. Ensure **Email/Password** and **Google** providers are enabled in Firebase Console → Authentication → Sign-in method.
2. Verified `BOOTSTRAP_ADMIN_EMAIL` (configured in `.env.example` / environment) is automatically granted festival administrator privileges upon verified sign-in.

## Running Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm start
```
