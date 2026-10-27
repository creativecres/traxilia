/**
 * Touch drawing, two-finger pan and pinch-zoom for the workarea.
 * One finger is forwarded as mouse events so the existing tools keep working.
 * Two fingers zoom around the gesture and pan the canvas.
 */

let svgCanvas = null
let gesture = null
let pinchFrame = 0
let pinchSample = null

const distance = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)

const midpoint = (a, b) => ({
  x: (a.clientX + b.clientX) / 2,
  y: (a.clientY + b.clientY) / 2
})

const clampZoom = (value) => Math.min(8, Math.max(0.1, value))

const dispatchMouse = (type, touch, target) => {
  target.dispatchEvent(new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    view: window,
    detail: 1,
    screenX: touch.screenX,
    screenY: touch.screenY,
    clientX: touch.clientX,
    clientY: touch.clientY,
    ctrlKey: false,
    altKey: false,
    shiftKey: false,
    metaKey: false,
    button: 0,
    buttons: type === 'mouseup' ? 0 : 1,
    relatedTarget: null
  }))
}

const drawTargetFor = (touch) => {
  const node = touch.target
  if (node && svgCanvas.container.contains(node)) return node
  return svgCanvas.svgroot
}

const svgPointFromClient = (clientX, clientY) => {
  const svg = document.getElementById('svgcontent')
  const ctm = svg?.getScreenCTM?.()
  if (!svg?.createSVGPoint || !ctm) return null
  const pt = svg.createSVGPoint()
  pt.x = clientX
  pt.y = clientY
  try {
    return pt.matrixTransform(ctm.inverse())
  } catch {
    return null
  }
}

const clientFromSvgPoint = (point) => {
  const svg = document.getElementById('svgcontent')
  const ctm = svg?.getScreenCTM?.()
  if (!svg?.createSVGPoint || !ctm || !point) return null
  const pt = svg.createSVGPoint()
  pt.x = point.x
  pt.y = point.y
  return pt.matrixTransform(ctm)
}

const publishZoom = (zoom) => {
  const zoomEl = document.getElementById('zoom')
  if (zoomEl) zoomEl.value = (zoom * 100).toFixed(1)
  const bridge = window.svgBridge
  if (bridge && typeof bridge.notify === 'function') {
    bridge.notify('zoom', zoom)
  }
}

const endDraw = (touch) => {
  if (gesture?.mode !== 'draw') return
  dispatchMouse('mouseup', touch || gesture.touch, gesture.target)
  gesture = null
}

const beginDraw = (touch) => {
  const target = drawTargetFor(touch)
  gesture = { mode: 'draw', target, touch }
  dispatchMouse('mousedown', touch, target)
}

const moveDraw = (touch) => {
  if (gesture?.mode !== 'draw') return
  gesture.touch = touch
  dispatchMouse('mousemove', touch, gesture.target)
}

const beginPinch = (touches) => {
  const last = gesture?.mode === 'draw' ? gesture.touch : null
  if (last) endDraw(last)
  const mid = midpoint(touches[0], touches[1])
  const editor = window.svgEditor
  gesture = {
    mode: 'pinch',
    startDist: Math.max(distance(touches[0], touches[1]), 1),
    startZoom: editor?.svgCanvas?.getZoom?.() || 1,
    svgPoint: svgPointFromClient(mid.x, mid.y),
    lastMid: mid
  }
}

const applyPinch = () => {
  pinchFrame = 0
  const sample = pinchSample
  pinchSample = null
  if (!sample || gesture?.mode !== 'pinch') return

  const editor = window.svgEditor
  const workarea = document.getElementById('workarea')
  if (!editor?.svgCanvas || !workarea) return

  const next = clampZoom(gesture.startZoom * (sample.dist / gesture.startDist))
  const current = editor.svgCanvas.getZoom()
  if (Math.abs(next - current) > 0.001) {
    editor.svgCanvas.setZoom(next)
    try {
      editor.updateCanvas(false)
    } catch {
      /* the canvas can reject a zoom while it is still mounting */
    }
    publishZoom(editor.svgCanvas.getZoom())
  }

  const screen = clientFromSvgPoint(gesture.svgPoint)
  if (screen) {
    workarea.scrollLeft += screen.x - sample.mid.x
    workarea.scrollTop += screen.y - sample.mid.y
    return
  }

  workarea.scrollLeft -= sample.mid.x - gesture.lastMid.x
  workarea.scrollTop -= sample.mid.y - gesture.lastMid.y
  gesture.lastMid = sample.mid
}

const queuePinch = (touches) => {
  pinchSample = {
    dist: Math.max(distance(touches[0], touches[1]), 1),
    mid: midpoint(touches[0], touches[1])
  }
  if (pinchFrame) return
  pinchFrame = requestAnimationFrame(applyPinch)
}

const touchHandler = (ev) => {
  if (ev.type === 'touchcancel') {
    const touch = ev.changedTouches[0]
    if (gesture?.mode === 'draw' && touch) endDraw(touch)
    gesture = null
    pinchSample = null
    return
  }

  if (ev.cancelable) ev.preventDefault()
  const touches = ev.touches

  if (touches.length >= 2) {
    if (gesture?.mode !== 'pinch') beginPinch(touches)
    if (ev.type !== 'touchend') queuePinch(touches)
    return
  }

  if (gesture?.mode === 'pinch') {
    if (touches.length === 0) gesture = null
    return
  }

  const touch = ev.type === 'touchend' ? ev.changedTouches[0] : touches[0]
  if (!touch) return

  if (ev.type === 'touchstart') beginDraw(touch)
  else if (ev.type === 'touchmove') moveDraw(touch)
  else if (ev.type === 'touchend') endDraw(touch)
}

/**
 * @param {module:svgcanvas.SvgCanvas} canvas
 * @returns {void}
 */
export const init = (canvas) => {
  svgCanvas = canvas
  const host = document.getElementById('workarea') || canvas.container
  if (!host || host.dataset.lcsTouch === '1') return
  host.dataset.lcsTouch = '1'
  host.style.touchAction = 'none'
  const opts = { capture: true, passive: false }
  host.addEventListener('touchstart', touchHandler, opts)
  host.addEventListener('touchmove', touchHandler, opts)
  host.addEventListener('touchend', touchHandler, opts)
  host.addEventListener('touchcancel', touchHandler, opts)
  host.addEventListener('contextmenu', (ev) => {
    if (gesture || window.matchMedia('(any-pointer: coarse)').matches) {
      ev.preventDefault()
    }
  })
}
