// Cuts a one-page case study PDF into sharp JPEG pictures, top to bottom, for the viewer on the Work section.
//   swift scripts/pdf-pages.swift case.pdf new-site/assets/case-name
// writes case-name-1.jpg, case-name-2.jpg ... and prints how many (the card's data-case in index.html).
import AppKit

let args = CommandLine.arguments
guard args.count == 3, let pdf = CGPDFDocument(URL(fileURLWithPath: args[1]) as CFURL), let page = pdf.page(at: 1) else {
  fputs("usage: swift scripts/pdf-pages.swift case.pdf new-site/assets/case-name\n", stderr)
  exit(1)
}
let box = page.getBoxRect(.mediaBox)
let scale: CGFloat = 2160 / box.width, tile: CGFloat = 2400
let height = (box.height * scale).rounded()
var count = 0
for top in stride(from: CGFloat(0), to: height, by: tile) {
  let h = min(tile, height - top)
  let ctx = CGContext(data: nil, width: 2160, height: Int(h), bitsPerComponent: 8, bytesPerRow: 0,
                      space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
  ctx.setFillColor(.white)
  ctx.fill(CGRect(x: 0, y: 0, width: 2160, height: h))
  ctx.interpolationQuality = .high
  // PDF coordinates start at the bottom: shift so that this slice of the page lands on the picture.
  ctx.translateBy(x: 0, y: -(height - top - h))
  ctx.scaleBy(x: scale, y: scale)
  ctx.translateBy(x: -box.minX, y: -box.minY)
  ctx.drawPDFPage(page)
  count += 1
  let data = NSBitmapImageRep(cgImage: ctx.makeImage()!).representation(using: .jpeg, properties: [.compressionFactor: 0.86])!
  try data.write(to: URL(fileURLWithPath: "\(args[2])-\(count).jpg"))
}
print(count)
