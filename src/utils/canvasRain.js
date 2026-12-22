// Shared rain-drop particle helpers for SceneCanvas and FooterLandscape
function rand(min, max) { return min + Math.random() * (max - min) }
function randInt(min, max) { return Math.floor(rand(min, max + 1)) }

export function createRainDrops(
  count,
  W,
  H,
  { minSpeed = 14, maxSpeed = 26, minLen = 6, maxLen = 14, minAlpha = 0.25, maxAlpha = 0.55 } = {},
) {
  return Array.from({ length: count }, () => ({
    x: rand(0, W),
    y: rand(-H, H),
    speed: rand(minSpeed, maxSpeed),
    len: randInt(minLen, maxLen),
    alpha: rand(minAlpha, maxAlpha),
  }))
}

export function drawRainDrops(ctx, drops, W, H, dxFactor, color) {
  ctx.lineWidth = 1
  ctx.strokeStyle = color
  for (let i = 0; i < drops.length; i++) {
    const d = drops[i]
    const dx = d.speed * dxFactor
    ctx.globalAlpha = d.alpha
    ctx.beginPath()
    ctx.moveTo(d.x, d.y)
    ctx.lineTo(d.x + dx, d.y + d.len)
    ctx.stroke()
    d.x += dx
    d.y += d.speed
    if (d.y > H + 20) { d.y = rand(-40, -5); d.x = rand(0, W) }
    if (d.x > W + 20) d.x -= W
  }
  ctx.globalAlpha = 1
}
