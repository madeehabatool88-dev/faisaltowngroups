(() => {
  const current = document.currentScript.dataset.release
  let checking = false, offered = false, pending = 0
  const changed = new Set()
  const track = e => {
    const form = e.target.form
    for (const old of changed) if (!old.isConnected) changed.delete(old)
    if (form && e.target.type !== 'search') changed.add(form)
  }
  document.addEventListener('input', track, true)
  document.addEventListener('change', track, true)
  const original = window.fetch.bind(window)
  window.fetch = async function (resource, options) {
    if (resource !== '/crm/?api' || options?.method !== 'POST') return original(resource, options)
    pending++
    try { return await original(resource, options) }
    finally { pending-- }
  }
  function banner() {
    offered = true
    const bar = document.createElement('aside')
    bar.setAttribute('role','status')
    bar.style.cssText = 'position:sticky;top:0;z-index:9999;background:#103c46;color:white;padding:10px 14px;font:600 15px/1.4 system-ui;display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;box-shadow:0 2px 8px #0002'
    const message = document.createElement('span')
    message.textContent = 'Update available —'
    const refresh = document.createElement('button')
    refresh.type = 'button'
    refresh.textContent = 'Refresh now'
    refresh.style.cssText = 'background:#a8f3da;color:#103c46;padding:10px 15px;border:0;border-radius:10px;font:inherit;min-height:44px;cursor:pointer'
    refresh.addEventListener('click', () => {
      for (const form of changed) if (!form.isConnected) changed.delete(form)
      if (pending || document.body.inert) {
        message.textContent = 'Syncing. Try again in a moment.'
        return
      }
      if (changed.size || Array.from(document.querySelectorAll('textarea')).some(t=>t.value!==t.defaultValue)) {
        message.textContent = 'Save or close your form before refreshing.'
        return
      }
      if (!navigator.onLine) {
        message.textContent = 'Reconnect to update.'
        return
      }
      location.reload()
    })
    bar.append(message,refresh)
    document.body.prepend(bar)
  }
  async function check() {
    if (checking || offered || document.hidden || !navigator.onLine) return
    checking = true
    try {
      const response = await original('/crm/release.php?version=1', {
        cache:'no-store',credentials:'omit',redirect:'error',signal:window.AbortSignal?.timeout?.(12000)
      })
      if (!response.ok) return
      const tag = (await response.text()).trim()
      if (/^[0-9a-f]{64}$/.test(tag) && tag !== current) banner()
    } catch {} finally { checking = false }
  }
  document.addEventListener('visibilitychange', check)
  window.addEventListener('online', check)
  window.addEventListener('pageshow', check)
  setInterval(check, 60000)
})()
