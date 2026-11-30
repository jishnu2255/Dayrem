export interface FlutterDocSection {
  id: string;
  title: string;
  filename: string;
  summary: string;
  code: string;
}

export const FLUTTER_KIT_SECTIONS: FlutterDocSection[] = [
  {
    id: 'pubspec',
    title: 'Dependencies (pubspec.yaml)',
    filename: 'pubspec.yaml',
    summary: 'Riverpod state management, Drift SQLite + WASM web persistence, Excel/CSV parsing, local notifications, confetti, and native home widgets.',
    code: `name: lumina_birthdays
description: Personal Birthday Reminder across iOS, Android, and Web.
publish_to: 'none'
version: 1.0.0+1

environment:
  sdk: '>=3.4.0 <4.0.0'

dependencies:
  flutter:
    sdk: flutter
  flutter_riverpod: ^2.6.1
  drift: ^2.22.1
  sqlite3_flutter_libs: ^0.5.24
  path_provider: ^2.1.5
  flutter_card_swiper: ^7.0.2
  table_calendar: ^3.1.2
  confetti: ^0.8.0
  image_picker: ^1.1.2
  image_cropper: ^8.0.2
  flutter_image_compress: ^2.3.0
  excel: ^4.0.6
  csv: ^6.0.0
  file_picker: ^8.1.4
  url_launcher: ^6.3.1
  share_plus: ^10.1.2
  flutter_local_notifications: ^18.0.1
  timezone: ^0.9.4
  home_widget: ^0.7.0
  google_fonts: ^6.2.1

dev_dependencies:
  flutter_test:
    sdk: flutter
  drift_dev: ^2.22.1
  build_runner: ^2.4.13`,
  },
  {
    id: 'architecture',
    title: 'Feature-First Clean Architecture',
    filename: 'lib/ (Folder Structure)',
    summary: 'Modular layout with Riverpod providers, indexed Drift tables, and platform-adaptive navigation shell.',
    code: `lib/
├── main.dart
├── app/
│   ├── theme/neon_pearl_theme.dart
│   └── router/adaptive_shell.dart      # BottomNav (Mobile) + NavigationRail/Sidebar (Web)
├── core/
│   ├── db/
│   │   ├── app_database.dart           # Drift SQLite + indexed birthMonth/name queries
│   │   └── connection/                 # Native (FFI) + Web (sqlite3.wasm / IndexedDB)
│   ├── notifications/reminder_service.dart
│   └── widgets/home_widget_sync.dart   # Bridges WidgetKit (iOS) & AppWidget (Android)
└── features/
    ├── friends/
    │   ├── domain/birthday_math.dart   # Leap-year & 365-day countdown calculator
    │   ├── presentation/swipe_deck.dart
    │   ├── presentation/friend_profile_screen.dart
    │   └── presentation/friend_form_sheet.dart
    ├── calendar/presentation/birthday_calendar_view.dart
    └── bulk_import/
        ├── domain/excel_parser.dart    # Multi-format dates + serial date converter
        └── presentation/import_preview_screen.dart`,
  },
  {
    id: 'ios',
    title: 'iOS Setup (Info.plist & WidgetKit)',
    filename: 'ios/Runner/Info.plist + LuminaWidget.swift',
    summary: 'Configure App Groups for WidgetKit sharing, photo library permissions, Instagram deep links, and local notifications.',
    code: `<!-- ios/Runner/Info.plist -->
<key>LSApplicationQueriesSchemes</key>
<array>
  <string>instagram</string>
  <string>whatsapp</string>
</array>
<key>NSPhotoLibraryUsageDescription</key>
<string>Select a profile photo for your friend's birthday card.</string>
<key>NSCameraUsageDescription</key>
<string>Capture a photo for your friend's birthday card.</string>

// ios/LuminaWidget/LuminaWidget.swift
import WidgetKit
import SwiftUI

struct BirthdayEntry: TimelineEntry {
  let date: Date
  let name: String
  let countdown: String
  let turningAge: Int
}

struct LuminaWidgetView: View {
  var entry: BirthdayEntry
  var body: some View {
    VStack(alignment: .leading, spacing: 6) {
      Text("NEXT BIRTHDAY")
        .font(.system(size: 10, weight: .bold))
        .foregroundColor(Color(red: 0.90, green: 0.0, blue: 0.48))
      Text(entry.name)
        .font(.system(size: 18, weight: .bold))
        .foregroundColor(Color(red: 0.07, green: 0.07, blue: 0.13))
      Spacer()
      Text("\\(entry.countdown) · Turning \\(entry.turningAge)")
        .font(.system(size: 12, weight: .semibold, design: .monospaced))
        .foregroundColor(Color(red: 0.0, green: 0.66, blue: 0.78))
    }
    .padding(14)
    .containerBackground(.white, for: .widget)
  }
}`,
  },
  {
    id: 'android',
    title: 'Android Setup (Manifest & AppWidget)',
    filename: 'android/app/src/main/AndroidManifest.xml',
    summary: 'Exact alarm scheduling for punctual birthday reminders and HomeWidgetProvider receiver registration.',
    code: `<!-- android/app/src/main/AndroidManifest.xml -->
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
<uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />
<uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />

<application android:label="Lumina" android:name="\${applicationName}">
  <receiver
    android:name=".LuminaAppWidgetProvider"
    android:exported="true">
    <intent-filter>
      <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
    </intent-filter>
    <meta-data
      android:name="android.appwidget.provider"
      android:resource="@xml/lumina_widget_info" />
  </receiver>
</application>`,
  },
  {
    id: 'deploy',
    title: 'Multi-Platform Build & Deploy Commands',
    filename: 'CLI Commands',
    summary: 'Generate Drift bindings and build production releases for iOS, Android, and Web (CanvasKit / Wasm).',
    code: `# 1. Install dependencies & generate Drift database code
flutter pub get
dart run build_runner build --delete-conflicting-outputs

# 2. Run on iOS Simulator / Android Emulator / Chrome
flutter run -d chrome --web-port=3000

# 3. Build production artifacts
flutter build ipa --release
flutter build appbundle --release
flutter build web --release --wasm`,
  },
];
