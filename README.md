# GymFlow

A gym management app built with [Expo](https://expo.dev) and [Supabase](https://supabase.com). Members can check in via QR code, browse and book classes, and manage their accounts. Staff and admins can scan members in, manage events, and administer user accounts.

Built with React Native, TypeScript, and Expo Router.

## Features

- **QR-based check-in** — members generate a short-lived QR code that staff scan to record gym attendance
- **Class & event booking** — a shared calendar where members can join classes and admins can create them
- **Role-based access** — four roles (member, trainer, staff, admin) with different permissions enforced both in-app and at the database level
- **Account management** — profile editing, password changes, email updates, and account deletion
- **GDPR compliance** — Terms of Service acceptance flow with versioning, user data rights built in
- **Active/inactive status** — admins can activate or deactivate accounts, gating access to features

## Tech stack

- **Expo** (SDK 54) with Expo Router for navigation
- **React Native** + **TypeScript**
- **Supabase** for auth, database (PostgreSQL), and row-level security
- **react-native-calendars** for the event calendar
- **expo-camera** for QR scanning
- **react-native-markdown-display** for rendering the Terms of Service

## Get started

You'll need Node.js and npm installed. Download them from [nodejs.org](https://nodejs.org/en/download).

1. **Install dependencies**

```bash
   npm install
```

2. **Set up environment variables**

   Create a `.env` file in the project root with your Supabase credentials:
EXPO_PUBLIC_SUPABASE_URL=your-project-url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

3. **Start the app**

```bash
   npx expo start
```

   Then scan the QR code with the Expo Go app on your phone, or press `a` for Android emulator / `i` for iOS simulator.

### Running on mobile data

If you want to run the app on your phone while it's on mobile data (rather than the same Wi-Fi as your PC), use tunnel mode:

```bash
npx expo start --tunnel
```

For reliable tunneling, sign up for a free [ngrok](https://ngrok.com) account, grab your authtoken, and run `ngrok config add-authtoken YOUR_TOKEN` once. After that, tunneling should work consistently. However I found some issues with this, the solution was to continue tring to start with --tunnel until it works.

## Libraries installed

Some of these may have been added transitively, but these are the main ones I installed directly:

```bash
npx expo install @supabase/supabase-js @react-native-async-storage/async-storage react-native-url-polyfill expo-secure-store
npx expo install @react-native-picker/picker
npx expo install react-native-qrcode-svg
npx expo install react-native-svg
npx expo install expo-camera
npx expo install expo-status-bar
npx expo install react-native-calendars
npm install react-native-markdown-display
```

## Project structure

```
app/
  (tabs)/                     # Tab navigation (main authenticated screens)
    _layout.tsx
    analytics.tsx             # Admin (role:admin) analytics dashboard
    calendar.tsx              # Events and class bookings
    editModal.tsx             # Admin (role:admin,staff) user editor
    index.tsx                 # Home / member QR code screen
    qr-scan.tsx               # Staff (role:admin,staff) QR scanner for check-ins
    settings.tsx              # Account settings
  storage/
    asyncStorageWrapper.ts    # Web-safe AsyncStorage polyfill
  _layout.tsx                 # Root layout with auth + ToS gate
  login.tsx                   # Sign-in screen
  signup.tsx                  # Account creation
  reset-password.tsx          # Password reset flow
  terms.tsx                   # Terms of Service viewer
components/
  calendar/                   # Calendar screen sub-components
    AttendeesModal.tsx
    EventCard.tsx
    EventFormModal.tsx
    TimePickerModal.tsx
    styles.ts
    types.ts
  legal/                      # Terms of Service
    TermsAcceptanceModal.tsx
    termsContent.ts
  settings/                   # Settings screen sections
    DeleteAccountButton.tsx
    EmailSection.tsx
    LogoutButton.tsx
    PasswordSection.tsx
    ProfileSection.tsx
  AttendanceCalendar.tsx      # Reusable attendance heatmap
  date-picker.tsx             # Reusable date picker modal
  themed-dropdown.tsx         # Theme-aware primitives
  themed-input.tsx
  themed-text.tsx
  themed-view.tsx
constants/
  theme.ts                    # Colours, spacing, etc.
hooks/                        # Custom React hooks (theme, colour scheme)
supabaseClient.ts             # Supabase client initialisation
.env                          # Environment variables (not committed)
```

## Test accounts

For testing without creating your own account:

- participant1@owenbooth.com
- participant2@owenbooth.com
- participant3@owenbooth.com
- participant4@owenbooth.com
- participant5@owenbooth.com

All test accounts use the password `Password123!`.

Any features that require email verification (signup confirmation, password reset etc.) will need a real email address you have access to.

## Roles and permissions

| Role | Can do |
|------|--------|
| **member** | Book classes, generate check-in QR codes, edit own profile |
| **trainer** | Everything a member can, manage events, plus view event attendees |
| **staff** | Everything a trainer can, plus scan members in, edit non-admin profiles |
| **admin** | Everything, including editing other admin accounts |

Permissions are enforced both in the UI (to hide options users shouldn't see) and via Supabase Row Level Security (so the database itself rejects unauthorised operations).

## Data protection

The app handles personal data and is designed to meet UK GDPR requirements:

- Users must accept the Terms of Service before using the app, with acceptance and version recorded in the database
- All sensitive database operations are guarded by Row Level Security policies
- Passwords are hashed by Supabase — not even the developer can read them
- Users can request deletion of their account, which removes profile data within 30 days

The full Terms of Service and privacy notice is viewable in-app under Settings → Legal, or directly at `/terms`.

## Troubleshooting

**"Tunnel connection failed"** — retry, or authenticate ngrok as described above.

**App won't connect to Supabase** — check your `.env` file is in the project root and the variable names start with `EXPO_PUBLIC_`. Restart Metro after changes to `.env`.

**QR scanner shows black screen** — grant camera permission in your phone's settings for Expo Go.