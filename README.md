<div align="center">

# RocketPrintz

[![Website](https://img.shields.io/badge/WEBSITE-rocketprintz.my.id-d2ff00?style=for-the-badge&labelColor=111111)](https://rocketprintz.my.id)

![Expo](https://img.shields.io/badge/Expo-111111?style=flat-square&logo=expo&logoColor=d2ff00)
![React Native](https://img.shields.io/badge/React%20Native-111111?style=flat-square&logo=react&logoColor=d2ff00)
![TypeScript](https://img.shields.io/badge/TypeScript-111111?style=flat-square&logo=typescript&logoColor=d2ff00)
![Firebase](https://img.shields.io/badge/Firebase-111111?style=flat-square&logo=firebase&logoColor=d2ff00)
![Vercel](https://img.shields.io/badge/Vercel-111111?style=flat-square&logo=vercel&logoColor=d2ff00)

**Production management and raw material inventory system for a printing business.**

</div>

---
Built for **Rocket Printz** (printing, screen printing, apparel and merchandise) as an internship project (Kerja Praktik), Informatics Engineering, Universitas Pamulang.

## Screenshots

<img src="docs/screenshots/dashboard.png" alt="Admin dashboard" width="100%">

| Orders | Production planning |
| :---: | :---: |
| <img src="docs/screenshots/orders.png" alt="Orders" width="100%"> | <img src="docs/screenshots/planning.png" alt="Production planning" width="100%"> |

| Materials | Login |
| :---: | :---: |
| <img src="docs/screenshots/materials.png" alt="Materials" width="100%"> | <img src="docs/screenshots/login.png" alt="Login" width="100%"> |

## Features

Three processes (**order management**, **production planning** and **inventory management**) and three roles:

| Role | Access |
| --- | --- |
| **Admin** | Manage orders, production planning, materials (stock and minimum stock), and users and their roles |
| **Supervisor** | Monitor orders, planning and running production in real time, and print Work Orders |
| **Operator** | See their own schedule, start and finish production, and check material stock |

All roles can sign in with email or username, see a dashboard, search data, change their name and password, and sign out. Each page opens only for the roles allowed to use it.

## Run it locally

Requires **Node.js** LTS and an internet connection (the app connects directly to the `rocketprintz` Firebase project).

```bash
npm install
npm run web
```

Open the address shown in the terminal (usually http://localhost:8081). Test accounts for each role are attached separately to the internship report.

| Command | Purpose |
| --- | --- |
| `npm start` | Run Expo (web, Android or Expo Go) |
| `npm run build` | Build the web version into `dist` |
| `eas build -p android --profile preview` | Build an Android APK with EAS Build |

## Structure

```text
src/
├── app/
│   ├── (auth)/         Login
│   ├── (admin)/        Dashboard, orders, planning, materials, users
│   ├── (supervisor)/   Dashboard, orders, planning, running
│   ├── (operator)/     Dashboard, planning, running, materials
│   ├── profile.tsx
│   └── edit-profile.tsx
├── components/         Header, footer, search, Work Order template
├── contexts/           Login, profile and role
├── firebase/           Firebase config
└── utils/              Helpers
```

## Data (Cloud Firestore)

| Collection | Content |
| --- | --- |
| `orders` | Order code (SO-xxxxxx), customer, product, quantity, deadline, status |
| `planning` | Order, machine, operator, date, status |
| `materials` | Name, stock, unit, minimum stock |
| `users` | Name, email, role |
| `loginNames` | Lowercase login name and its email, for signing in by name |

## Author

**Kaka Anditya Pambayung** · [Portfolio](https://my-porto-kk.vercel.app) · [GitHub](https://github.com/geronimoeee)
