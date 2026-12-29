import SwiftUI

@main
struct SoSAbschleppApp: App {
    @State private var appState = AppState()

    var body: some Scene {
        WindowGroup {
            Group {
                if appState.isAuthenticated {
                    TabView(selection: $appState.selectedTab) {
                        ReportView(state: appState)
                            .tabItem {
                                Label(appState.t("Melden", "Report"), systemImage: "camera.fill")
                            }
                            .tag(0)

                        LookupView(state: appState)
                            .tabItem {
                                Label(appState.t("Abgeschleppt?", "Towed?"), systemImage: "phone.fill")
                            }
                            .tag(1)
                    }
                } else {
                    AuthView(state: appState)
                }
            }
            .tint(.amberAccent)
            .preferredColorScheme(.dark)
        }
    }
}
