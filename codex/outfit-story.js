// Hover a portrait in Codex -> a small card: today's outfit, its story and source link (from the CSS variables wardrobe.mjs sets).
(() => {
  if (window.__kitOutfitStory) return
  const box = document.createElement('div')
  box.style.cssText = 'display:none;position:fixed;z-index:85;width:260px;max-width:calc(100vw - 20px);padding:14px;border-radius:16px;border:1px solid #b98a493d;background:#2b241d;color:#f3e2c5;box-shadow:0 8px 28px #0004;font:12px/1.6 "Segoe UI",system-ui,sans-serif;-webkit-app-region:no-drag'
  const title = document.createElement('div'); title.style.cssText = 'font-weight:650;color:#edc783;font-size:14px;margin-bottom:6px'
  const text = document.createElement('div')
  const link = document.createElement('a'); link.textContent = 'Source ↗'; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.style.cssText = 'display:block;margin-top:8px;font-size:11px;color:#a9cbbb'
  box.append(title, text, link); document.body.appendChild(box)
  const SEL = 'div:has(> [data-conversation-role="assistant"]),div:has(> [data-user-message-bubble="true"])'
  const get = n => { const v = getComputedStyle(document.documentElement).getPropertyValue(n).trim(); try { return JSON.parse(v) } catch { return v.replace(/^"|"$/g, '') } }
  let timer, queued = false, last
  const hide = () => { clearTimeout(timer); timer = setTimeout(() => { box.style.display = 'none' }, 180) }
  box.addEventListener('pointerenter', () => clearTimeout(timer)); box.addEventListener('pointerleave', hide)
  function move(ev) {
    if (box.contains(ev.target)) return
    const t = ev.target instanceof Element ? ev.target.closest(SEL) : null
    if (!t) return hide()
    const r = t.getBoundingClientRect(), cs = getComputedStyle(t), ps = getComputedStyle(t, '::before'), w = parseFloat(ps.width)
    const user = !!t.querySelector(':scope > [data-user-message-bubble="true"]')
    const left = user ? r.right - parseFloat(cs.paddingRight || 0) - w : r.left + parseFloat(cs.borderLeftWidth || 0) + parseFloat(cs.paddingLeft || 0)
    const top = r.top + parseFloat(cs.paddingTop || 0) + parseFloat(ps.marginTop || 0)
    if (ev.clientX < left - 3 || ev.clientX > left + w + 3 || ev.clientY < top - 3 || ev.clientY > top + w + 3) return hide()
    const label = get('--kit-outfit-label'); if (!label) return
    clearTimeout(timer)
    title.textContent = "Today's outfit: " + label
    text.textContent = get('--kit-outfit-story')
    const src = get('--kit-outfit-source')
    link.style.display = /^https:\/\//.test(src) ? 'block' : 'none'; if (/^https:\/\//.test(src)) link.href = src
    box.style.display = 'block'
    const b = box.getBoundingClientRect()
    box.style.left = Math.max(10, Math.min(innerWidth - b.width - 10, user ? left - b.width - 10 : left + w + 10)) + 'px'
    box.style.top = Math.max(50, Math.min(innerHeight - b.height - 10, top)) + 'px'
  }
  const onMove = e => { last = e; if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; move(last) }) } }
  document.addEventListener('pointermove', onMove)
  window.__kitOutfitStory = { dispose() { document.removeEventListener('pointermove', onMove); clearTimeout(timer); box.remove(); delete window.__kitOutfitStory } }
})()
