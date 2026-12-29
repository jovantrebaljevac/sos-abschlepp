import SwiftUI
import UIKit

struct SignatureStroke: Identifiable {
    let id = UUID()
    var points: [CGPoint] = []
}

struct SignatureCanvasView: View {
    @Binding var strokes: [SignatureStroke]
    let clearLabel: String
    var placeholderText: String = "Hier mit dem Finger unterschreiben"

    var body: some View {
        VStack(alignment: .trailing, spacing: 6) {
            Button(clearLabel) {
                strokes.removeAll()
            }
            .font(.caption.weight(.semibold))
            .foregroundStyle(.amberAccent)

            GeometryReader { geo in
                ZStack {
                    RoundedRectangle(cornerRadius: 14)
                        .fill(Color.white)
                    RoundedRectangle(cornerRadius: 14)
                        .stroke(style: StrokeStyle(lineWidth: 1.5, dash: [6]))
                        .foregroundStyle(Color.gray.opacity(0.6))

                    if strokes.isEmpty {
                        Text(placeholderText)
                            .font(.caption)
                            .foregroundStyle(.gray)
                    }

                    Canvas { context, _ in
                        for stroke in strokes {
                            var path = Path()
                            guard let first = stroke.points.first else { continue }
                            path.move(to: first)
                            for pt in stroke.points.dropFirst() {
                                path.addLine(to: pt)
                            }
                            context.stroke(
                                path,
                                with: .color(.black),
                                style: StrokeStyle(lineWidth: 3.0, lineCap: .round, lineJoin: .round)
                            )
                        }
                    }
                }
                .contentShape(Rectangle())
                .gesture(
                    DragGesture(minimumDistance: 0)
                        .onChanged { value in
                            let pt = CGPoint(
                                x: min(max(0, value.location.x), geo.size.width),
                                y: min(max(0, value.location.y), geo.size.height)
                            )
                            if value.translation == .zero || strokes.isEmpty {
                                strokes.append(SignatureStroke(points: [pt]))
                            } else {
                                strokes[strokes.count - 1].points.append(pt)
                            }
                        }
                )
            }
            .frame(height: 150)
        }
    }

    static func renderPngDataUrl(strokes: [SignatureStroke], size: CGSize = CGSize(width: 640, height: 220)) -> String? {
        guard !strokes.isEmpty else { return nil }
        let renderer = UIGraphicsImageRenderer(size: size)
        let img = renderer.image { ctx in
            UIColor.white.setFill()
            ctx.fill(CGRect(origin: .zero, size: size))

            UIColor.black.setStroke()
            ctx.cgContext.setLineWidth(3.5)
            ctx.cgContext.setLineCap(.round)
            ctx.cgContext.setLineJoin(.round)

            let scaleX = size.width / 340.0
            let scaleY = size.height / 150.0

            for stroke in strokes {
                guard let first = stroke.points.first else { continue }
                ctx.cgContext.beginPath()
                ctx.cgContext.move(to: CGPoint(x: first.x * scaleX, y: first.y * scaleY))
                for pt in stroke.points.dropFirst() {
                    ctx.cgContext.addLine(to: CGPoint(x: pt.x * scaleX, y: pt.y * scaleY))
                }
                ctx.cgContext.strokePath()
            }
        }
        guard let png = img.pngData() else { return nil }
        return "data:image/png;base64,\(png.base64EncodedString())"
    }
}

extension ShapeStyle where Self == Color {
    static var amberAccent: Color {
        Color(red: 0.96, green: 0.62, blue: 0.04)
    }
}
