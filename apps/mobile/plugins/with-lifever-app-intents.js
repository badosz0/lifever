const { IOSConfig, createRunOncePlugin } = require('expo/config-plugins');

const { version } = require('../package.json');

const appIntentsSource = String.raw`import AppIntents
import Foundation
import UIKit

@available(iOS 17.0, *)
private enum LifeverIntentError: Error {
  case invalidRoute
  case routeCouldNotOpen
}

@available(iOS 17.0, *)
private enum LifeverIntentRouter {
  @MainActor
  static func open(_ route: String, queryItems: [URLQueryItem] = []) async throws {
    var components = URLComponents()
    components.scheme = "lifever"
    components.host = route
    components.queryItems = queryItems.isEmpty ? nil : queryItems

    guard let url = components.url else {
      throw LifeverIntentError.invalidRoute
    }
    guard await UIApplication.shared.open(url) else {
      throw LifeverIntentError.routeCouldNotOpen
    }
  }
}

@available(iOS 17.0, *)
struct ShowLifeverTodayIntent: AppIntent {
  static var title: LocalizedStringResource = "Show Today in Lifever"
  static var description = IntentDescription("Open your combined Lifever schedule and reminders for today.")

  @available(iOS, deprecated: 26.0)
  static var openAppWhenRun: Bool { true }

  @available(iOS 26.0, *)
  static var supportedModes: IntentModes { .foreground }

  @MainActor
  func perform() async throws -> some IntentResult {
    try await LifeverIntentRouter.open("today")
    return .result()
  }
}

@available(iOS 17.0, *)
struct NewLifeverReminderIntent: AppIntent {
  static var title: LocalizedStringResource = "New Lifever Reminder"
  static var description = IntentDescription("Open Lifever with a new reminder ready to finish.")

  @Parameter(title: "Title", description: "What you want Lifever to remind you about.")
  var title: String

  static var parameterSummary: some ParameterSummary {
    Summary("Create \(\.$title) in Lifever")
  }

  @available(iOS, deprecated: 26.0)
  static var openAppWhenRun: Bool { true }

  @available(iOS 26.0, *)
  static var supportedModes: IntentModes { .foreground }

  @MainActor
  func perform() async throws -> some IntentResult {
    try await LifeverIntentRouter.open(
      "capture",
      queryItems: [
        URLQueryItem(name: "kind", value: "reminder"),
        URLQueryItem(name: "title", value: title)
      ]
    )
    return .result()
  }
}

@available(iOS 17.0, *)
struct NewLifeverEventIntent: AppIntent {
  static var title: LocalizedStringResource = "New Lifever Event"
  static var description = IntentDescription("Open Lifever with a new calendar event ready to finish.")

  @Parameter(title: "Title", description: "What is happening.")
  var title: String

  static var parameterSummary: some ParameterSummary {
    Summary("Create \(\.$title) in Lifever")
  }

  @available(iOS, deprecated: 26.0)
  static var openAppWhenRun: Bool { true }

  @available(iOS 26.0, *)
  static var supportedModes: IntentModes { .foreground }

  @MainActor
  func perform() async throws -> some IntentResult {
    try await LifeverIntentRouter.open(
      "capture",
      queryItems: [
        URLQueryItem(name: "kind", value: "event"),
        URLQueryItem(name: "title", value: title)
      ]
    )
    return .result()
  }
}

@available(iOS 17.0, *)
struct LifeverAppShortcuts: AppShortcutsProvider {
  static var appShortcuts: [AppShortcut] {
    AppShortcut(
      intent: ShowLifeverTodayIntent(),
      phrases: [
        "Show my day in \(.applicationName)",
        "What's next in \(.applicationName)"
      ],
      shortTitle: "Show Today",
      systemImageName: "sun.max"
    )
    AppShortcut(
      intent: NewLifeverReminderIntent(),
      phrases: [
        "Create a reminder in \(.applicationName)",
        "New reminder in \(.applicationName)"
      ],
      shortTitle: "New Reminder",
      systemImageName: "checklist"
    )
    AppShortcut(
      intent: NewLifeverEventIntent(),
      phrases: [
        "Create an event in \(.applicationName)",
        "New event in \(.applicationName)"
      ],
      shortTitle: "New Event",
      systemImageName: "calendar.badge.plus"
    )
  }

  static var shortcutTileColor: ShortcutTileColor = .blue
}
`;

const withLifeverAppIntents = (config) =>
  IOSConfig.XcodeProjectFile.withBuildSourceFile(config, {
    filePath: 'LifeverAppIntents.swift',
    contents: appIntentsSource,
    overwrite: true,
  });

module.exports = createRunOncePlugin(
  withLifeverAppIntents,
  'with-lifever-app-intents',
  version,
);
