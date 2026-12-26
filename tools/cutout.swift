// Turns a product photo into a uniform catalog image: Apple's on-device Vision model
// (the same one as "Copy Subject" in Photos) cuts the garment out, trims it to the
// garment and scales it so its longest side is the same for every photo, saved as a
// transparent AVIF. The app frames them all the same way (tiles and the full fit).
// Usage: swift tools/cutout.swift <input image> <output.avif> [size=800] [flip] [alpha=0.08]
//   flip       mirror it, so shoes all point the same way (toe to the right)
//   alpha=0.5  drop see-through pixels below this, e.g. a floor shadow under a sole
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
  fail("usage: cutout <input> <output.avif> [size=800] [flip] [alpha=0.08]", 1)
}
var size = 800.0, flip = false, minAlpha = 0.08
for option in args.dropFirst(3) {
  if option == "flip" { flip = true }
  else if option.hasPrefix("size=") { size = Double(option.dropFirst(5)) ?? size }
  else if option.hasPrefix("alpha=") { minAlpha = Double(option.dropFirst(6)) ?? minAlpha }
  else { fail("unknown option \(option)", 1) }
}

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

// Keep only the pixels that are clearly part of the garment, then trim to them.
let w = full.width, h = full.height
var pixels = [UInt8](repeating: 0, count: w * h * 4)
let rgb = CGColorSpace(name: CGColorSpace.sRGB)!
let bitmap = CGContext(
  data: &pixels, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4, space: rgb,
  bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
bitmap.draw(full, in: CGRect(x: 0, y: 0, width: w, height: h))
let cutoff = UInt8(max(1, min(255, minAlpha * 255)))
var minX = w, minY = h, maxX = -1, maxY = -1
for y in 0..<h {
  for x in 0..<w {
    let i = (y * w + x) * 4
    if pixels[i + 3] < cutoff {
      pixels[i] = 0; pixels[i + 1] = 0; pixels[i + 2] = 0; pixels[i + 3] = 0
      continue
    }
    minX = min(minX, x); maxX = max(maxX, x); minY = min(minY, y); maxY = max(maxY, y)
  }
}
guard maxX >= minX else { fail("empty cutout", 2) }
let cleaned = bitmap.makeImage()!
let crop = cleaned.cropping(to: CGRect(x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1))!

// Same scale for every garment: longest side = size.
let scale = size / Double(max(crop.width, crop.height))
let dw = Int((Double(crop.width) * scale).rounded()), dh = Int((Double(crop.height) * scale).rounded())
let out = CGContext(
  data: nil, width: dw, height: dh, bitsPerComponent: 8, bytesPerRow: 0, space: rgb,
  bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
out.interpolationQuality = .high
if flip {
  out.translateBy(x: CGFloat(dw), y: 0)
  out.scaleBy(x: -1, y: 1)
}
out.draw(crop, in: CGRect(x: 0, y: 0, width: dw, height: dh))
let final = out.makeImage()!

let url = URL(fileURLWithPath: args[2]) as CFURL
let type = args[2].hasSuffix(".png") ? UTType.png.identifier : "public.avif"
guard let dest = CGImageDestinationCreateWithURL(url, type as CFString, 1, nil) else {
  fail("cannot write \(args[2])", 3)
}
CGImageDestinationAddImage(dest, final, [kCGImageDestinationLossyCompressionQuality: 0.8] as CFDictionary)
guard CGImageDestinationFinalize(dest) else { fail("write failed", 3) }
