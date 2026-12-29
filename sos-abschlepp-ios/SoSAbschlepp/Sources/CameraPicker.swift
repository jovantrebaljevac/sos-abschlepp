import SwiftUI
import UIKit
import ImageIO
import UniformTypeIdentifiers
import CoreLocation

struct PickedMediaResult {
    let image: UIImage
    let exifLat: Double?
    let exifLng: Double?
    let exifTimestamp: Date?
}

struct CameraPicker: UIViewControllerRepresentable {
    let sourceType: UIImagePickerController.SourceType
    let onImagePicked: (PickedMediaResult) -> Void
    @Environment(\.dismiss) private var dismiss

    func makeCoordinator() -> Coordinator {
        Coordinator(self)
    }

    func makeUIViewController(context: Context) -> UIImagePickerController {
        let picker = UIImagePickerController()
        if UIImagePickerController.isSourceTypeAvailable(sourceType) {
            picker.sourceType = sourceType
        } else {
            picker.sourceType = .photoLibrary
        }
        picker.delegate = context.coordinator
        picker.allowsEditing = false
        return picker
    }

    func updateUIViewController(_ uiViewController: UIImagePickerController, context: Context) {}

    final class Coordinator: NSObject, UINavigationControllerDelegate, UIImagePickerControllerDelegate {
        let parent: CameraPicker
        init(_ parent: CameraPicker) { self.parent = parent }

        func imagePickerController(
            _ picker: UIImagePickerController,
            didFinishPickingMediaWithInfo info: [UIImagePickerController.InfoKey: Any]
        ) {
            if let img = info[.originalImage] as? UIImage {
                var exifLat: Double?
                var exifLng: Double?
                var exifDate: Date?

                if let meta = info[.mediaMetadata] as? [String: Any] {
                    if let gps = meta[kCGImagePropertyGPSDictionary as String] as? [String: Any],
                       let lat = gps[kCGImagePropertyGPSLatitude as String] as? Double,
                       let lng = gps[kCGImagePropertyGPSLongitude as String] as? Double {
                        let latRef = (gps[kCGImagePropertyGPSLatitudeRef as String] as? String) ?? "N"
                        let lngRef = (gps[kCGImagePropertyGPSLongitudeRef as String] as? String) ?? "E"
                        exifLat = latRef == "S" ? -abs(lat) : abs(lat)
                        exifLng = lngRef == "W" ? -abs(lng) : abs(lng)
                    }
                    if let exif = meta[kCGImagePropertyExifDictionary as String] as? [String: Any],
                       let rawDate = exif[kCGImagePropertyExifDateTimeOriginal as String] as? String {
                        let df = DateFormatter()
                        df.dateFormat = "yyyy:MM:dd HH:mm:ss"
                        df.locale = Locale(identifier: "en_US_POSIX")
                        exifDate = df.date(from: rawDate)
                    }
                }

                parent.onImagePicked(
                    PickedMediaResult(
                        image: img,
                        exifLat: exifLat,
                        exifLng: exifLng,
                        exifTimestamp: exifDate
                    )
                )
            }
            parent.dismiss()
        }

        func imagePickerControllerDidCancel(_ picker: UIImagePickerController) {
            parent.dismiss()
        }
    }
}

extension UIImage {
    func toStampedJpegDataUrl(
        latitude: Double,
        longitude: Double,
        timestamp: Date,
        maxDimension: CGFloat = 720,
        quality: CGFloat = 0.68
    ) -> String? {
        let scaleFactor = min(1.0, maxDimension / max(size.width, size.height))
        let newSize = CGSize(width: size.width * scaleFactor, height: size.height * scaleFactor)
        let renderer = UIGraphicsImageRenderer(size: newSize)
        let resized = renderer.image { _ in
            self.draw(in: CGRect(origin: .zero, size: newSize))
        }

        guard let cgImage = resized.cgImage else { return nil }
        let outData = NSMutableData()
        guard let dest = CGImageDestinationCreateWithData(
            outData,
            UTType.jpeg.identifier as CFString,
            1,
            nil
        ) else {
            return nil
        }

        let localFmt = DateFormatter()
        localFmt.dateFormat = "yyyy:MM:dd HH:mm:ss"
        localFmt.locale = Locale(identifier: "en_US_POSIX")
        localFmt.timeZone = TimeZone(identifier: "Europe/Berlin") ?? .current
        let dateString = localFmt.string(from: timestamp)

        let utcTimeFmt = DateFormatter()
        utcTimeFmt.dateFormat = "HH:mm:ss"
        utcTimeFmt.locale = Locale(identifier: "en_US_POSIX")
        utcTimeFmt.timeZone = TimeZone(secondsFromGMT: 0)

        let utcDateFmt = DateFormatter()
        utcDateFmt.dateFormat = "yyyy:MM:dd"
        utcDateFmt.locale = Locale(identifier: "en_US_POSIX")
        utcDateFmt.timeZone = TimeZone(secondsFromGMT: 0)

        let gpsDict: [CFString: Any] = [
            kCGImagePropertyGPSLatitude: abs(latitude),
            kCGImagePropertyGPSLatitudeRef: latitude >= 0 ? "N" : "S",
            kCGImagePropertyGPSLongitude: abs(longitude),
            kCGImagePropertyGPSLongitudeRef: longitude >= 0 ? "E" : "W",
            kCGImagePropertyGPSTimeStamp: utcTimeFmt.string(from: timestamp),
            kCGImagePropertyGPSDateStamp: utcDateFmt.string(from: timestamp)
        ]

        let exifDict: [CFString: Any] = [
            kCGImagePropertyExifDateTimeOriginal: dateString,
            kCGImagePropertyExifDateTimeDigitized: dateString
        ]

        let tiffDict: [CFString: Any] = [
            kCGImagePropertyTIFFDateTime: dateString
        ]

        let props: [CFString: Any] = [
            kCGImageDestinationLossyCompressionQuality: quality,
            kCGImagePropertyGPSDictionary: gpsDict,
            kCGImagePropertyExifDictionary: exifDict,
            kCGImagePropertyTIFFDictionary: tiffDict
        ]

        CGImageDestinationAddImage(dest, cgImage, props as CFDictionary)
        guard CGImageDestinationFinalize(dest) else { return nil }
        return "data:image/jpeg;base64,\((outData as Data).base64EncodedString())"
    }
}
