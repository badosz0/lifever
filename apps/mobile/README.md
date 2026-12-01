# Lifever for iOS

The native Lifever companion is built with Expo SDK 57, React Native, Expo Router, NativeWind, and iOS-native integrations. It targets iOS 17 and adopts newer platform features—including Liquid Glass—when the installed iOS version supports them.

## Development

Use Node 22 and run commands from the repository root:

```bash
pnpm install
pnpm --filter @lifever/mobile check
pnpm --filter @lifever/mobile start -- --dev-client
pnpm --filter @lifever/mobile ios:run
```

The local API defaults to `http://127.0.0.1:8787`. Set `EXPO_PUBLIC_API_URL` to the HTTPS API origin for device or release builds.

## Native generation

The `ios` directory is generated with Expo CNG and is intentionally ignored. Native capabilities are declared in `app.json` and config plugins, including:

- Calendar and Reminders access through EventKit
- local reminder notifications
- Home and Lock Screen widgets
- Live Activities and Dynamic Island presentation
- App Intents for Today, reminders, and events
- shared app-group storage for widgets

After changing native configuration, regenerate with:

```bash
pnpm --filter @lifever/mobile prebuild -- --platform ios --clean
```

Do not hand-edit generated Xcode files; extend the app config or a config plugin instead.

## Data behavior

Lifever items remain useful offline. Signed-in changes are queued and replayed against the API when connectivity returns. Apple Calendar and Reminders items stay on-device and are written directly through EventKit. Permission requests are contextual: onboarding explains the integrations, while iOS prompts only after an explicit user action.
