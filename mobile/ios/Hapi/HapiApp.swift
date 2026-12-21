import SwiftUI

@main
struct HapiApp: App {
    var body: some Scene {
        WindowGroup {
            WebScreen()
                .background(Color(red: 0.969, green: 0.961, blue: 0.941).ignoresSafeArea())
                .preferredColorScheme(.light)
        }
    }
}

struct WebScreen: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> WebController { WebController() }
    func updateUIViewController(_ controller: WebController, context: Context) {}
}
