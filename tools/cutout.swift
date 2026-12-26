// Turns a product photo into a uniform catalog image: Apple's on-device Vision model
// (the same one as "Copy Subject" in Photos) cuts the garment out, then it is trimmed,
// scaled so its longest side is the same share of the frame, centred in a square and
// saved as a transparent AVIF. Every photo ends up framed exactly the same way.
// Usage: swift tools/cutout.swift <input image> <output.avif> [size=800] [fill=0.86]
import AppKit
import CoreImage
import ImageIO
import UniformTypeIdentifiers
import Vision

func fail(_ message: String, _ code: Int32) -> Never {
  FileHandle.standardError.write((message + "\n").data(using: .utf8)!)
  exit(code)
}

let args = CommandLine.arguments
guard args.count >= 3, let input = CIImage(contentsOf: URL(fileURLWithPath: args[1])) else {
  fail("usage: cutout <input> <output.avif> [size] [fill]", 1)
}
let size = args.count > 3 ? Double(args[3]) ?? 800 : 800
let fill = args.count > 4 ? Double(args[4]) ?? 0.86 : 0.86

let request = VNGenerateForegroundInstanceMaskRequest()
let handler = VNImageRequestHandler(ciImage: input)
do { try handler.perform([request]) } catch { fail("vision: \(error)", 3) }
guard let result = request.results?.first else { fail("no subject found", 2) }
guard
  let buffer = try? result.generateMaskedImage(
    ofInstances: result.allInstances, from: handler, croppedToInstancesExtent: false)
else { fail("mask failed", 3) }

let context = CIContext(options: [.workingColorSpace: CGColorSpace(name: CGColorSpace.sRGB)!])
let cut = CIImage(cvPixelBuffer: buffer)
guard let full = context.createCGImage(cut, from: cut.extent) else { fail("render failed", 3) }

// Trim to the pixels that are clearly part of the garment (alpha above ~8%).
let w = full.width, h = full.height
var pixels = [UInt8](repeating: 0, count: w * h * 4)
let rgb = CGColorSpace(name: CGColorSpace.sRGB)!
let bitmap = CGContext(
  data: &pixels, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4, space: rgb,
  bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
bitmap.draw(full, in: CGRect(x: 0, y: 0, width: w, height: h))
var minX = w, minY = h, maxX = -1, maxY = -1
for y in 0..<h {
  for x in 0..<w where pixels[(y * w + x) * 4 + 3] > 20 {
    minX = min(minX, x); maxX = max(maxX, x); minY = min(minY, y); maxY = max(maxY, y)
  }
}
guard maxX >= minX else { fail("empty cutout", 2) }
let crop = full.cropping(to: CGRect(x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1))!

// Same frame for every garment: longest side = fill * size, centred.
let scale = fill * size / Double(max(crop.width, crop.height))
let dw = Double(crop.width) * scale, dh = Double(crop.height) * scale
let side = Int(size)
let out = CGContext(
  data: nil, width: side, height: side, bitsPerComponent: 8, bytesPerRow: 0, space: rgb,
  bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
out.interpolationQuality = .high
out.draw(crop, in: CGRect(x: (size - dw) / 2, y: (size - dh) / 2, width: dw, height: dh))
let final = out.makeImage()!

let url = URL(fileURLWithPath: args[2]) as CFURL
let type = args[2].hasSuffix(".png") ? UTType.png.identifier : "public.avif"
guard let dest = CGImageDestinationCreateWithURL(url, type as CFString, 1, nil) else {
  fail("cannot write \(args[2])", 3)
}
CGImageDestinationAddImage(dest, final, [kCGImageDestinationLossyCompressionQuality: 0.8] as CFDictionary)
guard CGImageDestinationFinalize(dest) else { fail("write failed", 3) }
