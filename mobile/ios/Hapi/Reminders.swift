import UserNotifications

/// Plans the reminders the website hands over, so they arrive even when the app is closed.
enum Reminders {
    static func status(_ done: @escaping (String) -> Void) {
        UNUserNotificationCenter.current().getNotificationSettings { settings in
            let text: String
            switch settings.authorizationStatus {
            case .notDetermined: text = "default"
            case .denied: text = "denied"
            default: text = "granted"
            }
            DispatchQueue.main.async { done(text) }
        }
    }

    static func ask(_ done: @escaping (String) -> Void) {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound]) { _, _ in status(done) }
    }

    /// Replaces all planned reminders. Each one arrives at 9:00 on its day.
    static func plan(_ items: [[String: Any]]) {
        let center = UNUserNotificationCenter.current()
        center.removeAllPendingNotificationRequests()
        for item in items.prefix(60) {
            guard let id = item["id"] as? String, let title = item["title"] as? String, let body = item["body"] as? String,
                  let date = item["date"] as? String else { continue }
            let parts = date.split(separator: "-").compactMap { Int($0) }
            guard parts.count == 3 else { continue }
            let content = UNMutableNotificationContent()
            content.title = title
            content.body = body
            content.sound = .default
            let day = DateComponents(year: parts[0], month: parts[1], day: parts[2], hour: 9)
            center.add(UNNotificationRequest(identifier: id, content: content, trigger: UNCalendarNotificationTrigger(dateMatching: day, repeats: false)))
        }
    }
}
