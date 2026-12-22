import UIKit
import UserNotifications
import WebKit

/// Shows the Hapi website and adds what a web view cannot do by itself:
/// the bar at the bottom, planned reminders, files (CV, calendar), questions, links to other sites and a page for "no internet".
final class WebController: UIViewController, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate, WKScriptMessageHandler, UITabBarDelegate, UNUserNotificationCenterDelegate {
    private let home = URL(string: Bundle.main.object(forInfoDictionaryKey: "HapiURL") as! String)!
    private var web: WKWebView!
    private var files: [ObjectIdentifier: URL] = [:]
    private let bar = UITabBar()
    private var address: NSKeyValueObservation?

    private let tabs: [(path: String, icon: String, en: String, sq: String)] = [
        ("/", "house", "Home", "Kreu"),
        ("/opportunities", "star", "Opportunities", "Mundësi"),
        ("/universities", "graduationcap", "Universities", "Universitete"),
        ("/plan", "checklist", "Plan", "Plani"),
        ("/profile", "person", "Profile", "Profili"),
    ]

    override func viewDidLoad() {
        super.viewDidLoad()
        let setup = WKWebViewConfiguration()
        setup.applicationNameForUserAgent = "HapiApp/1" // the website shows its app version when it sees this
        setup.userContentController.add(self, name: "hapi")
        web = WKWebView(frame: .zero, configuration: setup)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsBackForwardNavigationGestures = true
        web.isOpaque = false
        web.backgroundColor = .clear
        bar.delegate = self
        bar.tintColor = UIColor(red: 0.122, green: 0.369, blue: 1, alpha: 1)
        name(tabs: "en")
        for part in [web, bar] as [UIView] {
            part.translatesAutoresizingMaskIntoConstraints = false
            view.addSubview(part)
        }
        NSLayoutConstraint.activate([
            web.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            web.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            web.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            web.bottomAnchor.constraint(equalTo: bar.topAnchor),
            bar.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            bar.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            bar.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor),
        ])
        address = web.observe(\.url) { [weak self] web, _ in self?.mark(path: web.url?.path ?? "/") }
        UNUserNotificationCenter.current().delegate = self
        web.load(URLRequest(url: home))
    }

    // MARK: Bar at the bottom

    private func name(tabs lang: String) {
        let selected = bar.selectedItem?.tag ?? 0
        bar.items = tabs.enumerated().map { i, t in UITabBarItem(title: lang == "sq" ? t.sq : t.en, image: UIImage(systemName: t.icon), tag: i) }
        bar.selectedItem = bar.items?[selected]
    }

    private func mark(path: String) {
        let i = tabs.firstIndex { $0.path == path || ($0.path != "/" && path.hasPrefix($0.path + "/")) }
        bar.selectedItem = i.flatMap { bar.items?[$0] }
    }

    func tabBar(_ tabBar: UITabBar, didSelect item: UITabBarItem) { open(path: tabs[item.tag].path) }

    /// Changes the page inside the website; loads it when the website is not ready.
    private func open(path: String) {
        let target = URL(string: path, relativeTo: home)!
        guard web.url?.host == home.host else { web.load(URLRequest(url: target)); return }
        web.evaluateJavaScript("window.hapiGo ? (window.hapiGo('\(path)'), true) : false") { [weak self] done, _ in
            if done as? Bool != true { self?.web.load(URLRequest(url: target)) }
        }
    }

    // MARK: Messages from the website (lib/in-app.ts)

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, message.frameInfo.securityOrigin.host == home.host,
              let body = message.body as? [String: Any], let type = body["type"] as? String else { return }
        switch type {
        case "lang": name(tabs: body["lang"] as? String ?? "en")
        case "status": Reminders.status(tell)
        case "ask": Reminders.ask(tell)
        case "reminders": Reminders.plan(body["items"] as? [[String: Any]] ?? [])
        default: break
        }
    }

    private func tell(permission: String) {
        web.evaluateJavaScript("window.dispatchEvent(new CustomEvent('hapi-reminders', { detail: '\(permission)' }))")
    }

    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification, withCompletionHandler done: @escaping (UNNotificationPresentationOptions) -> Void) {
        done([.banner, .sound])
    }

    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse, withCompletionHandler done: @escaping () -> Void) {
        open(path: "/plan")
        done()
    }

    /// Hapi stays in the app; every other site opens in Safari.
    private func belongsInApp(_ url: URL) -> Bool {
        url.host == nil || url.host == home.host
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { return decisionHandler(.cancel) }
        if action.shouldPerformDownload { return decisionHandler(.download) }
        let isPage = ["http", "https", "blob", "about"].contains(url.scheme ?? "")
        let inFrame = action.targetFrame.map { !$0.isMainFrame } ?? false
        if inFrame || (isPage && belongsInApp(url)) { return decisionHandler(.allow) }
        if action.targetFrame != nil { UIApplication.shared.open(url) }
        decisionHandler(action.targetFrame == nil ? .allow : .cancel)
    }

    func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse, decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        decisionHandler(response.canShowMIMEType ? .allow : .download)
    }

    /// Links that ask for a new tab.
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = action.request.url {
            if url.host == home.host { webView.load(action.request) } else { UIApplication.shared.open(url) }
        }
        return nil
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let box = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        box.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
        present(box, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let box = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        box.addAction(UIAlertAction(title: NSLocalizedString("Cancel", comment: ""), style: .cancel) { _ in completionHandler(false) })
        box.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(true) })
        present(box, animated: true)
    }

    // MARK: Files

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }
    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) { download.delegate = self }

    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        let file = folder.appendingPathComponent(suggestedFilename)
        files[ObjectIdentifier(download)] = file
        completionHandler(file)
    }

    func downloadDidFinish(_ download: WKDownload) {
        guard let file = files.removeValue(forKey: ObjectIdentifier(download)) else { return }
        let share = UIActivityViewController(activityItems: [file], applicationActivities: nil)
        share.popoverPresentationController?.sourceView = view
        share.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 0, height: 0)
        present(share, animated: true)
    }

    // MARK: No internet

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        let e = error as NSError
        // Cancelled loads and downloads also land here; they are not a missing connection.
        if e.code == NSURLErrorCancelled || e.domain == "WebKitErrorDomain" { return }
        let box = UIAlertController(title: "Hapi", message: "No internet connection.\nNuk ka lidhje interneti.", preferredStyle: .alert)
        box.addAction(UIAlertAction(title: "↻", style: .default) { [weak self] _ in
            guard let self else { return }
            self.web.load(URLRequest(url: self.web.url ?? self.home))
        })
        if presentedViewController == nil { present(box, animated: true) }
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }
}
