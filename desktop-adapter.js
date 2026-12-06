// DS Bot Desktop App 适配层：复用 Starboard 数据与视图，只替换宿主 UI 接线。
function desktopThemeVars(themeName, manualTheme = false) {
  const dark = themeName !== 'light'
  if (manualTheme) return { ...(HIVE_VARS[themeName] || HIVE_VARS.dark) }
  return {
    '--dsb-font': 'var(--bt-font, ' + (dark ? '"Segoe UI Variable Text", "Segoe UI", sans-serif' : '"Segoe UI Variable Text", "Segoe UI", sans-serif') + ')',
    '--dsb-mono': 'var(--bt-mono, "Cascadia Mono", Consolas, monospace)',
    '--dsb-stage-0': 'var(--bt-main, ' + (dark ? '#141414' : '#fcfcfc') + ')',
    '--dsb-stage-1': 'var(--bt-main, ' + (dark ? '#141414' : '#fcfcfc') + ')',
    '--dsb-stage-2': 'var(--bt-card, ' + (dark ? '#1f1f1f' : '#ffffff') + ')',
    '--dsb-panel': 'var(--bt-sidebar, ' + (dark ? '#141414' : '#fcfcfc') + ')',
    '--dsb-card': 'var(--bt-card, ' + (dark ? '#1f1f1f' : '#ffffff') + ')',
    '--dsb-card-hi': 'var(--bt-card, ' + (dark ? '#1f1f1f' : '#ffffff') + ')',
    '--dsb-card-border': 'var(--bt-line, rgba(20,20,20,.10))',
    '--dsb-hair': 'var(--bt-line, rgba(20,20,20,.08))',
    '--dsb-text-1': 'var(--bt-ink, ' + (dark ? '#f2f2f2' : '#141414') + ')',
    '--dsb-text-2': 'var(--bt-ink-2, ' + (dark ? 'rgba(242,242,242,.66)' : 'rgba(20,20,20,.70)') + ')',
    '--dsb-text-3': 'var(--bt-ink-3, ' + (dark ? 'rgba(242,242,242,.52)' : 'rgba(20,20,20,.60)') + ')',
    '--dsb-accent': 'var(--bt-accent, #4d6bfe)',
    '--dsb-accent-2': 'var(--bt-accent, #4d6bfe)',
    '--dsb-cyan': 'var(--bt-accent, #4d6bfe)',
    '--dsb-wait': 'var(--bt-star, #ff9800)',
    '--dsb-fail': 'var(--bt-danger, #e02135)',
    '--dsb-ok': 'var(--bt-green, #00c972)',
    '--dsb-pod-bg': 'var(--bt-card, ' + (dark ? '#1f1f1f' : '#ffffff') + ')',
    '--dsb-pod-shadow': '0 12px 28px -10px rgba(0,0,0,.45), inset 0 1px 0 var(--bt-line-2, rgba(255,255,255,.12))',
    '--dsb-pod-ring': 'var(--bt-line-2, rgba(20,20,20,.15))',
    '--dsb-star': 'var(--bt-ink-3, rgba(20,20,20,.52))',
    '--dsb-orbit': 'var(--bt-line, rgba(20,20,20,.10))',
    '--dsb-dock': 'var(--bt-card, ' + (dark ? '#1f1f1f' : '#ffffff') + ')',
    '--dsb-shadow-card': '0 20px 44px -22px rgba(0,0,0,.45)',
    '--dsb-name-shadow': 'none',
    '--dsb-scroll': 'var(--bt-line-2, rgba(20,20,20,.15))',
  }
}

function installDesktopPlugin(ctx) {
  const providedReact = ctx.get('react')
  React = Object.assign({}, providedReact, {
    useLayoutEffect: providedReact.useLayoutEffect || providedReact.useEffect,
  })
  ensureBoardView()
  ctx.style(hiveStyleText())

  function DesktopTabBody(props) {
    const [themeName, toggleTheme, manualTheme] = useBoardTheme()
    const actions = props && props.actions
    return React.createElement(BoardBody, {
      active: true,
      themeName,
      themeVars: desktopThemeVars(themeName, manualTheme),
      onToggleTheme: toggleTheme,
      onOpenSession: (detail) => {
        const info = detail || {}
        const botId = info.botId || info.key || ''
        try {
          if (actions && typeof actions.openSession === 'function') {
            actions.openSession(botId)
            mark('desktop-open-session ok ' + botId)
            return
          }
        } catch (error) {
          mark('desktop-open-session fail ' + String(error && error.message ? error.message : error))
        }
        mark('desktop-open-session unavailable ' + botId)
      },
    })
  }

  ctx.slot({
    name: 'sidebar.right.pane.tab',
    id: 'dsbot-starboard',
    meta: { label: 'Starboard', icon: BrandMark },
  }, DesktopTabBody)
  mark('desktop-apply-ok')
}
