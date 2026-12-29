import Foundation
import Observation
import CoreLocation

@MainActor
@Observable
final class LocationService: NSObject, CLLocationManagerDelegate {
    private let manager = CLLocationManager()

    var authorizationStatus: CLAuthorizationStatus = .notDetermined
    var lastLocation: CLLocation?
    var isUpdating = false
    var errorMessage: String?

    override init() {
        super.init()
        manager.delegate = self
        manager.desiredAccuracy = kCLLocationAccuracyBest
        authorizationStatus = manager.authorizationStatus
    }

    func requestLocation() {
        errorMessage = nil
        let status = manager.authorizationStatus
        authorizationStatus = status

        switch status {
        case .notDetermined:
            isUpdating = true
            manager.requestWhenInUseAuthorization()
        case .authorizedWhenInUse, .authorizedAlways:
            isUpdating = true
            manager.requestLocation()
        case .denied, .restricted:
            isUpdating = false
            errorMessage = "GPS permission denied."
        @unknown default:
            isUpdating = false
        }
    }

    nonisolated func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        let status = manager.authorizationStatus
        Task { @MainActor in
            self.authorizationStatus = status
            if status == .authorizedWhenInUse || status == .authorizedAlways {
                self.isUpdating = true
                manager.requestLocation()
            } else if status == .denied || status == .restricted {
                self.isUpdating = false
                self.errorMessage = "GPS permission denied."
            }
        }
    }

    nonisolated func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard let latest = locations.last else { return }
        Task { @MainActor in
            self.lastLocation = latest
            self.isUpdating = false
            self.errorMessage = nil
        }
    }

    nonisolated func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        Task { @MainActor in
            self.isUpdating = false
            self.errorMessage = error.localizedDescription
        }
    }
}
