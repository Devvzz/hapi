import UIKit
import WebKit

/// Shows the Hapi website and adds what a web view cannot do by itself:
/// files (CV, calendar), confirm questions, links to other sites and a page for "no internet".
final class WebController: UIViewController, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
    private let home = URL(string: Bundle.main.object(forInfoDictionaryKey: "HapiURL") as! String)!
    private var web: WKWebView!
    private var files: [ObjectIdentifier: URL] = [:]

    override func viewDidLoad() {
        super.viewDidLoad()
        web = WKWebView(frame: view.bounds)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsBackForwardNavigationGestures = true
        web.isOpaque = false
        web.backgroundColor = .clear
        view.addSubview(web)
        web.load(URLRequest(url: home))
    }

    /// Hapi and PayPal (whose payment page returns to Hapi) stay in the app; every other site opens in Safari.
    private func belongsInApp(_ url: URL) -> Bool {
        guard let host = url.host else { return true }
        return host == home.host || host == "paypal.com" || host.hasSuffix(".paypal.com")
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
