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

    func reverseGeocodeBerlin(lat: Double, lng: Double) async -> (address: String, bezirk: String)? {
        let loc = CLLocation(latitude: lat, longitude: lng)
        guard let placemark = try? await CLGeocoder().reverseGeocodeLocation(loc).first else {
            return nil
        }
        let street = [placemark.thoroughfare, placemark.subThoroughfare]
            .compactMap { $0 }
            .joined(separator: " ")
            .trimmingCharacters(in: .whitespaces)
        let city = [placemark.postalCode, placemark.locality ?? "Berlin"]
            .compactMap { $0 }
            .joined(separator: " ")
            .trimmingCharacters(in: .whitespaces)
        let full = [street, city].filter { !$0.isEmpty }.joined(separator: ", ")
        guard !full.isEmpty else { return nil }

        let haystack = [placemark.subLocality, placemark.subAdministrativeArea, full]
            .compactMap { $0 }
            .joined(separator: " ")
            .lowercased()
        let matched = BerlinBezirke.all.first { b in
            haystack.contains(b.lowercased())
        } ?? BerlinBezirke.all.first { b in
            b.lowercased().split(separator: "-").contains { part in
                part.count > 3 && haystack.contains(String(part))
            }
        } ?? "Mitte"
        return (full, matched)
    }
}
