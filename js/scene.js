// Isometric shelves and parcels for the sign-in page.
const ctx = document.querySelector('#scene').getContext('2d')
function point(x, y, z) {
  return [600 + (x - y) * 45, 238 + (x + y) * 23 - z * 51]
}
function face(points, color) {
  ctx.beginPath()
  for (const p of points) ctx.lineTo(...point(...p))
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
  ctx.strokeStyle = '#e7e9ff'
  ctx.lineWidth = 1.4
  ctx.stroke()
}
const purple = ['#c7c4ff', '#7465fc', '#4936cf']
const white = ['#fff', '#e3e7fc', '#bec9f3']
const dark = ['#8c93d4', '#465299', '#293578']
function box(x, y, z, w, d, h, palette) {
  const a = x + w,
    b = y + d,
    t = z + h
  face(
    [
      [x, b, z],
      [a, b, z],
      [a, b, t],
      [x, b, t],
    ],
    palette[1],
  )
  face(
    [
      [a, y, z],
      [a, b, z],
      [a, b, t],
      [a, y, t],
    ],
    palette[2],
  )
  face(
    [
      [x, y, t],
      [a, y, t],
      [a, b, t],
      [x, b, t],
    ],
    palette[0],
  )
}
function parcel(x, y, z, color) {
  box(x, y, z, 1.53, 1.4, 1.27, color)
  box(x + 0.64, y, z + 1.27, 0.25, 1.4, 0.01, dark)
  box(x + 0.17, y + 1.4, z + 0.31, 0.49, 0.01, 0.3, white)
}
ctx.translate(0, 12)
for (let i = 0; i < 12; i++)
  for (let j = 0; j < 12; j++)
    box(i, j, 0, 1, 1, 0.03, ['#e7eaff', '#dde1ff', '#dde1ff'])
for (const x of [1, 5.5]) {
  for (const z of [0, 1.93, 3.86]) {
    box(x, 1.8, z, 4.3, 2, 0.18, dark)
    parcel(x + 0.32, 2.13, z + 0.19, z === 1.93 ? purple : white)
    parcel(x + 2.36, 2.13, z + 0.19, z === 1.93 ? white : purple)
  }
  for (const offset of [0, 4.13])
    box(x + offset, 3.78, 0, 0.16, 0.15, 5.74, dark)
}
for (const x of [1.4, 3.1]) for (const y of [6.8, 8.3]) parcel(x, y, 0, white)
parcel(1.4, 6.8, 1.28, purple)
parcel(3.1, 6.8, 1.28, purple)
box(6.3, 6, 0, 4, 3.3, 0.3, dark)
for (const x of [6.7, 8.4])
  for (const y of [6.2, 7.7]) parcel(x, y, 0.32, purple)
parcel(6.7, 6.2, 1.6, white)
