window.__ModuleLoader__.load({
  id: 'dsbot-starboard',
  factory(require) {
    const React = require('react')

// 星轨蜂巢设计令牌。深浅两套 CSS 变量，统一挂在 .dsb-root 上。
// 颜色只在角色身份色与状态色上做区分，UI chrome 保持中性。

const HIVE_FONT = '"Segoe UI Variable Text", "Segoe UI", "Microsoft YaHei UI", "PingFang SC", system-ui, sans-serif'
const HIVE_MONO = '"Cascadia Mono", "Cascadia Code", Consolas, "Liberation Mono", monospace'

const HIVE_VARS = {
  dark: {
    '--dsb-font': HIVE_FONT,
    '--dsb-mono': HIVE_MONO,
    '--dsb-stage-0': '#080a0f',
    '--dsb-stage-1': '#0d1017',
    '--dsb-stage-2': '#161b28',
    '--dsb-panel': '#12151c',
    '--dsb-card': 'rgba(255,255,255,.035)',
    '--dsb-card-hi': 'rgba(255,255,255,.07)',
    '--dsb-card-border': 'rgba(255,255,255,.09)',
    '--dsb-hair': 'rgba(255,255,255,.075)',
    '--dsb-text-1': '#f3f5f9',
    '--dsb-text-2': 'rgba(243,245,249,.72)',
    '--dsb-text-3': 'rgba(243,245,249,.48)',
    '--dsb-accent': '#4d6bfe',
    '--dsb-accent-2': '#8b9bff',
    '--dsb-cyan': '#62d6ff',
    '--dsb-wait': '#f2b84b',
    '--dsb-fail': '#ff6b72',
    '--dsb-ok': '#2bd98a',
    '--dsb-pod-bg': 'radial-gradient(circle at 50% 28%, rgba(255,255,255,.16), rgba(255,255,255,.04) 66%, rgba(255,255,255,.012) 100%)',
    '--dsb-pod-shadow': '0 12px 28px -10px rgba(0,0,0,.78), inset 0 1px 0 rgba(255,255,255,.16)',
    '--dsb-pod-ring': 'rgba(255,255,255,.15)',
    '--dsb-star': 'rgba(255,255,255,.55)',
    '--dsb-orbit': 'rgba(255,255,255,.13)',
    '--dsb-dock': 'rgba(17,21,30,.94)',
    '--dsb-shadow-card': '0 20px 44px -22px rgba(0,0,0,.78)',
    '--dsb-name-shadow': '0 1px 3px rgba(0,0,0,.55)',
    '--dsb-scroll': 'rgba(255,255,255,.16)',
    '--dsb-pill-bg': 'rgba(12,16,26,.82)',
    '--dsb-pill-border': 'rgba(255,255,255,.13)',
    '--dsb-pill-model': 'rgba(226,232,248,.88)',
    '--dsb-pill-tok': '#7ae0ff',
    '--dsb-tip-bg': 'rgba(15,19,29,.96)',
    '--dsb-tip-border': 'rgba(255,255,255,.14)',
    '--dsb-tip-shadow': '0 16px 38px -10px rgba(0,0,0,.76), 0 0 0 1px rgba(255,255,255,.06) inset',
  },
  light: {
    '--dsb-font': HIVE_FONT,
    '--dsb-mono': HIVE_MONO,
    '--dsb-stage-0': '#e6ebf4',
    '--dsb-stage-1': '#f2f5fb',
    '--dsb-stage-2': '#ffffff',
    '--dsb-panel': '#ffffff',
    '--dsb-card': 'rgba(255,255,255,.94)',
    '--dsb-card-hi': '#ffffff',
    '--dsb-card-border': 'rgba(24,32,60,.10)',
    '--dsb-hair': 'rgba(24,32,60,.09)',
    '--dsb-text-1': '#12151c',
    '--dsb-text-2': 'rgba(18,21,28,.74)',
    '--dsb-text-3': 'rgba(18,21,28,.52)',
    '--dsb-accent': '#3a56e8',
    '--dsb-accent-2': '#4d6bfe',
    '--dsb-cyan': '#0b8fce',
    '--dsb-wait': '#b26b00',
    '--dsb-fail': '#d92d3d',
    '--dsb-ok': '#008f52',
    '--dsb-pod-bg': 'radial-gradient(circle at 50% 28%, #ffffff, #f2f5fb 66%, #e6ebf6 100%)',
    '--dsb-pod-shadow': '0 12px 26px -12px rgba(24,36,80,.40), inset 0 1px 0 #ffffff',
    '--dsb-pod-ring': 'rgba(24,32,60,.16)',
    '--dsb-star': 'rgba(24,36,80,.28)',
    '--dsb-orbit': 'rgba(24,36,80,.16)',
    '--dsb-dock': 'rgba(255,255,255,.95)',
    '--dsb-shadow-card': '0 18px 40px -24px rgba(24,36,80,.45)',
    '--dsb-name-shadow': 'none',
    '--dsb-scroll': 'rgba(24,32,60,.18)',
    '--dsb-pill-bg': 'rgba(255,255,255,.94)',
    '--dsb-pill-border': 'rgba(24,36,80,.14)',
    '--dsb-pill-model': '#24304a',
    '--dsb-pill-tok': '#066fa8',
    '--dsb-tip-bg': 'rgba(255,255,255,.98)',
    '--dsb-tip-border': 'rgba(24,36,80,.14)',
    '--dsb-tip-shadow': '0 14px 34px -12px rgba(20,32,72,.30), 0 0 0 1px rgba(255,255,255,.8) inset',
  },
}


    // 角色数据必须在工厂顶层：boardViewModule 和 globalData 都要读它。
// 由 .extract-characters.cjs 从 ds-bot 0.4.3 的 client.js 抽取，勿手改。
const CHARACTERS = {"whale":{"label":"Whale","body":"M65.3 20.9l5.1 .1 4.8 .9 4.8 1.7 4.3 2.3 3.8 3.1 3 3.4 2.3 3.8 1.6 4.3 .9 4.3 0 4.8-.8 4.8-1.4 4.3-2.3 4.3-3.2 4.3-3.4 3.3-4.3 3.1-7.2 3.5-7.6 1.7-7.2 .1-9.6-1.6-3.3-1-2.9-1.7-8.8-8.9-6-4.7-3.3-.5-7.7 1.1-4.8-.1-4.7-1.2-1.9-1.2-1-1-.5-1.5 .4-1.4 1.1-1.3 1.9-1.3 4.7-1.5 7.7-.6 1.1-.5 .7-1 0-1.4-2.8-7.2-1.2-5.3-.1-4.3 .4-1.4 .9-1.2 1.9-.2 2 1 2.2 2.3 2.2 3.4 3.2 7.6 1.9 9.7 .5-.1 1.1-7.2 1.8-4.8 3.2-5.2 3.9-4.3 4.9-3.9 5.6-2.9 5.8-1.9z","eyes":[[72.5,48.4,9.3,23,-15.8],[85.6,43.4,7,22.9,-21.2]],"paints":[["M93.3 55.8l1-.3 .1 1.2-2.4 5.3-3.4 4.8-3.8 3.8-4.8 3.4-5.7 2.8-4.8 1.5-4.8 .4 20.1-17.4 5.2-3.7z","#fff",1]],"shade":"M88.6 29.5l2.4 2.9 1.9 2.8 2.4 6.3 .5 3.3 .1 5.3-1.5 6.6-1.9 4.3-2 3.3-4.8 5.4-5.7 4.3-7.2 3.3-6.2 1.5-6.7 .1-3.3-.2-9.6-1.8-3.3-1.5-2.4-1.9-8.6-8.9-5.3-3.9-3.3-.1-2.9 .2-3.3 .8-5.8 0-4.3-1-2.9-1.9 .6-.6 3.8-1.3 10.5-2.5 4.3 .9 1.4-.1 2.2-1.7 .5-1.4-.3-1.5-1.2-1.4-2.2-1.4-1.2-1.9-.6-12 .4-3.3 .5-.5 2.9 3.8 2.4 4.8 1.9 5.7 .7 5.8 .7 2.8 2.1 2.4 2.7 5.5 3.8 4.3 2.9 2.2 3.3 1 3.4-.4 6.2-3 7.1-4.5 7.3-5.6 6.6-5.9 5.9-6.5 3.7-5.3 1.7-4.2 .1-2.9z","light":"M55.6 22.8l1.9-.3 1.5 .3 .6 1 .1 .9-2 4.3-3.8 5.3-5.8 6.2-5.4 4.4-4.8 2.3-1.4 0-1.2-.5-.8-1.9 .5-3.3 2.5-4.8 3.3-4.3 2.4-2.4 5.3-3.9zM19.3 28.1l-1.4 2 .3-1.1zM21.7 49.1l.6 .5-.3 .5-.8 0zM35.8 52l1.2-.4 .9 .7 .7 1.6-.4 .9-1.2 .1-2.6-.5zM7.2 52.9l-2.9 2.9 1.2-1.6z"},"star":{"label":"Star","body":"M40.1 4.4l1.5-.4 1.9 .1 5.2 1.1 1.9 .9 13.2 14.9 17.1-.8 5.2 1.1 1.8 .9 1.7 1.6 .7 2.4-.4 1.9-9.7 23.6 5.6 23.7 .1 1.9-.6 1.4-2.1 1.8-2.3 .5-19.9-1.8-16.6 15.5-1.9 1-1.9 .3-7-1.5-2.6-2.1-.9-2.4-2.8-24.1-16-13.6-1.1-1.5-.5-1.9 .4-1.9 1.2-1.5 18.9-13.6 7.1-24.6 1-1.7z","eyes":[[53.9,53.4,7.2,18.8,-10],[65.1,49.2,7.2,18.8,-10]]},"moon":{"label":"Moon","body":"M44.4 4.3l8-.1 11.7 2.5 6.6 2.6 5.6 3.8 5.6 5.7 4.4 7.1 3.1 7.9 1.5 8.5 .1 9.4-1.6 9.4-3.2 8.9-4.9 8.4-5.9 6.8-7 5.4-7.5 3.6-8 1.7-7.5-.2-10.7-2.3-5.8-2.1-5-3-5.3-4.7-4.7-6.1-3.4-7.1-1.6-6.1 .3-4.2 .5-.9 .9-.4 7.5 1.7 6.1 5.3 1.5 0 2.8-1.1 2.5-1.8 2.3-2.3 2.2-3.1 2.7-6.3 .9-7-.9-6.6-1.3-3.1-1.6-2.5-1.8-1.9-1.3-.7-2.8 .9-6.1 3.1-1.9 .4-7-1.6-.7-1.2 .1-1.9 1.1-3.7 2.2-3.8 3.9-4.8 4.3-4.1 4.6-3.2 4.7-2.5 4.7-1.7z","eyes":[[61.3,54.8,6.9,18.1,-10],[72.4,50.7,6.9,18.1,-10]]},"cloud":{"label":"Cloud","body":"M43.6 11.6l6.7 .1 6.6 1.9 5.3 3.4 7.7 7.9 11.3 2.5 3.6 1.6 3.6 2.5 4.1 4.7 2.6 5.7 .9 6.6-1.1 6.5-1.5 3.6-1.9 2.9-4.9 5.3-17 11.4-6.8 3.5-8.9 2.8-9.5 1.3-13.1 2.5-6.5 .2-5.9-1.1-4.2-1.8-3.6-2.6-2.7-3-2.2-3.6-1.5-4.2-.7-4.1 .2-4.2 1-4.1 1.5-3.6 2.4-3.6 8.6-8.8 1.8-2.5 1.3-2.9 2.5-10.7 1.7-3.6 2.2-3.2 3.5-3.6 3.9-2.7 4.5-1.9z","eyes":[[55.7,62.2,8.5,20.1,-10.7],[74.4,55.5,6.8,20,-11.5]]},"spark":{"label":"Spark","body":"M32.9 4.3l2.9-.2 2.3 1 21.5 19.1 1.5-.7 2.4-2.3 1.9-1.1 2.3-.1 2.1 1.2 1.2 1.7 3.1 7.6 8.4 13.9 2.6 6.5 1.2 6.2-.2 7-1.6 7-3.1 6.4-4.4 5.8-5.3 4.8-6.3 3.9-6.4 2.4-7 1.4-7 .1-6.9-1.2-6.4-2.4-5.8-3.7-5-4.8-3.7-5.5-2.4-6.1-.9-4-.3-4.1 .3-4.6 .8-4.1 2.5-7 6-11 1.8-4.1 .9-3.4 3.4-21.5 1.2-2.5z","eyes":[[60.7,67.1,8.3,19.7,-11.2],[76.9,61,6.2,19.6,-12.1]]},"bear":{"label":"Bear","body":"M63.8 4.5l5.2-.4 4.9 1.4 3.9 2.8 2.9 4.4 1 3.2 .1 3.9-.5 2.7-1.7 4.4-.2 2.1 .9 2.2 3.8 4.4 2.6 3.8 1.9 3.9 1.3 3.8 1 4.4 .3 4.9-.3 4.9-1.1 4.9-2.8 7.1-4.3 6.7-5.7 5.9-6.9 4.7-7.6 3.3-7.7 1.8-8.2 .2-7.6-1.3-7.1-2.7-6.6-4.3-5.4-5.5-3.6-6.1-2.5-7.1-.8-7.1 .6-7.1 2.1-7.1-3.5-3.3-2.3-3.8-1.1-4.3 .5-5 1.3-3.2 2.5-3.3 2.9-2.2 3.8-1.5 4.4-.4 3.9 .8 3.8 2 3.2 3.3 7.1-2.9 8.2-2 1.1-.7 .9-1.3 1.3-6.1 2.2-4 3.3-3.1z","eyes":[[62.1,63.9,9,21.4,-11.5],[80.4,57,6.7,21.3,-13.3]]},"puppy":{"label":"Puppy","body":"M48.2 13.7l4.1 0 4.3 .5 7.7 2.3 3.8-2.2 3.9-.5 3.2 .8 2.8 1.7 2.2 2.7 15 26.4 .8 4.4-.3 2.2-.9 2.2-2.6 3.1-3.8 1.9-3.8 .2-3.9-1.3-3.8 6.5-4.9 5.5-5.5 4.2-6.6 3.2-4.4 1.3-4.3 .8-5 .2-4.3-.4-4.4-1-4.4-1.6-3.8-2-3.9-2.8-.4 .8-1.4 7.1-1.2 2.2-1.9 2-2.7 1.6-2.8 .6-2.7-.1-2.7-.9-2.3-1.5-1.8-2.2-1.2-2.8-.3-2.7 5.5-34.5 1.1-3.2 1.3-1.7 1.8-1.7 4.1-1.6 5.4-7.7 3.4-3.3 3.8-2.8 4.3-2.4 4.4-1.8 4.4-1.1z","eyes":[[58,51.9,8.8,20.6,-11.1],[74.8,45.6,6.3,20.5,-12.6]]},"kitty":{"label":null,"body":"M62.4 4.2l1.6-.1 1.5 1.2 7.4 21.3 3.7 6.4 6.2 7.4 3.1 5.9 1.5 4.8 .7 5.3-.2 5.4-1.1 5.3-3 7.4-4.4 6.4-5.3 5.4-6.9 4.6-7.5 3.1-8 1.7-8 .2-7.4-1.4-4.3-1.5-3.7-1.8-3.8-2.5-3.1-2.7-2.7-3-2.5-3.7-1.9-3.7-1.4-4.3-.9-5.3 .1-5.8 1.4-7 1.6-4.2 2-3.8 .8-3.2 .2-20.2 1.1-1.4 1.1-.3 1.1 .3 12.2 9.7 5.9-2.5 8-2.1 3.2-1.8 2.3-2.4 8.3-16z","eyes":[[59.6,65.1,9.4,22.6,-11.9],[77.5,58.4,7,22.5,-14]]},"bunny":{"label":null,"body":"M49.3 4.4l1.5-.4 2 1.2 1.6 2.7 1.2 3.4 1.6 8.9 .2 6-.2 6.4 .6 3 2.4 2.5 5.4 3 3.4 2.4 5.1 5.5 2.4 3.9 1.7 4 1.1 4.4 .4 4.5-.5 5.9-1.6 5.5-2.8 5.4-3.6 4.5-4.6 3.8-4.9 2.7-5.5 1.7-5.9 .7-6-.5-5.4-1.7-4.9-2.5-4.7-3.7-3.8-4.5-2.7-4.9-1.8-5.5-.7-5.9 .6-6.5 1.9-5.9 3.1-5.4 4.6-5.5-.4-2-3.4-8.4-1.8-6.9-.6-6.9 .3-3 .6-2 1.3-1.4 2-.1 2.5 1.5 2.1 2.5 4 6.9 2.1 5.5 1.7 5.9 1.5 2.1 1.8-1.6 .7-2-.4-12.4 1-8.9 1.6-4.9z","eyes":[[59.2,69.2,8.2,19.3,-12],[72.9,64,5.6,19.1,-15.4]]},"octopus":{"label":"Octopus","body":"M41.9 4.2l4.4-.2 4.5 .3 8 2 4 1.7 3.5 2.1 3.4 2.7 2.8 3 2.4 3.3 1.9 3.4 1.5 4 .8 4 .3 4-.3 4.5-.9 4-1.4 4 1.4 1.5 9.8 5.7 1.7 1.5 1.2 1.6 .9 2.3 .4 2.3-.2 2.3-.8 2.3-1.6 2.2-2.2 1.8-2.9 1.1-2.3 .1-2.2-.3-6.6-3.2 2.7 6.2 .2 4-.6 2.3-1.4 2.3-1.8 1.7-1.7 1-4 .8-4-.9-2.8-2-2.3-3.6-.3 .7 .2 5.7-1.6 3.8-1.7 1.8-2 1.3-2.6 .8-2.3 .1-3.4-.9-3-2.3-1.7-2.8-1.3-5.2-.3-.6-.6 .1-3.1 7.9-2 2.9-1.7 1.3-2.3 1-2.3 .4-2.3-.2-2.4-.8-2.4-1.7-1.7-2.3-.9-2.3-.3-2.3 .3-2.2 4.8-13.8 .4-3.4-1.2-3.4-6.9-7.9-3.4-6.4-1.2-4-.6-4 0-4 .5-4.5 1.6-5.2 2.5-5.1 3.2-4.6 4.3-4.3 5-3.7 5.3-2.7 5.7-1.9z","eyes":[[53.6,44.1,8.6,19.9,-10],[71.1,37.5,6.1,19.9,-10]]},"sprout":{"label":"Sprout","body":"M63.2 4.1l3 .2 1.2 .8 .7 1.1 .3 1.6-.2 2.1-1.6 4.2-3.6 5-4.7 4.4-4.8 3-5.4 1.7-.3 1.1 .4 2.6 .6 .5 4.7-.1 4.3 .5 6.3 1.7 6.3 3.2 5.7 4.9 4.4 6.1 2.6 6.8 .8 7.4-1.1 7.4-2.4 6.3-3.7 5.7-4.8 5-5.7 4-6.3 2.8-6.9 1.6-6.8 .2-6.8-1-4.8-1.6-4.7-2.5-4.1-3.2-3.5-3.7-2.7-4.2-2-4.7-1.1-4.7-.4-5.3 .6-4.7 1.2-4.8 2.1-4.7 2.8-4.2 3.4-3.9 4.2-3.5 4.8-2.9 5.4-2.3 0-1.6-.2-.4-3.1 1.6-3.7 .7-3.7-.2-3.7-.9-3.1-1.5-2.6-2.1-1.4-2.4 0-2.1 .9-1.6 1.5-1.2 2.6-1 2.7-.4 5.7 .5 6.3 2.6 .3-3.1 1.3-1.9 2.1-.7 2.6 .9 4-5.7 4.4-4.5 5.1-3.3z","eyes":[[59.4,69.3,8.7,20.6,-11.1],[75.5,63.2,6.3,20.6,-12.6]]},"bloom":{"label":"Blossom","body":"M45 4.1l3-.1 2.9 .4 2.9 .9 2.8 1.5 2.4 1.9 2.1 2.3 3 5.3 4-1.3 4.6-.4 4.6 .9 4 2 3.7 3.3 2.7 4 1.5 4.6 .4 4.6-.7 4.6-1.9 4.6-2.2 3.3-4.1 3.6-.5 1.1 3.1 4.1 1.6 2.8 1.2 3.5 .6 3.4-.1 4.1-.8 3.4-1.4 3.5-1.9 2.9-2.3 2.5-2.8 2-3 1.5-2.8 .9-3.5 .3-2.8-.2-6.4-2-2.8 4.9-4.1 3.9-5.1 2.5-5.8 .8-4-.6-4-1.7-3.5-2.6-2.5-3.1-2.3-4.6-.9-4.6 .3-5.1 1.4-4.6-6.3-2.6-2.7-2-2.2-2.3-1.8-2.9-1.2-2.9-.8-3.4-.2-3.5 .4-3.4 1.1-3.5 1.8-3.4 2.2-2.9 2.8-2.4 2.9-1.7 3.4-1.2 4.1-.5 .3-.5-.9-5.2 .3-4.6 1.3-4.6 2.4-4.1 2.6-2.8 3.1-2.3 3.5-1.5z","eyes":[[54.2,55.2,8,18.1,-10],[69.4,49.5,5.1,18.1,-10]]},"acorn":{"label":null,"body":"M47.6 4l2.1 .6 1.3 1.5 .4 1.5-.4 5.2 .3 .3 8.8-.1 7.7 1 7.3 2.1 5.7 2.9 3.6 2.9 2.6 3 1.8 3.4 .9 3.7 0 4.1-1 3.6-1.7 2.2-3.9 3 2.9 8.3 .9 8.3-.9 8.3-2.7 7.7-4.2 6.8-2.9 3.1-3.2 2.6-6.7 3.8-3.7 1.2-4.1 .8-7.2 0-7.3-1.7-7-3.6-5.9-5.1-4.8-6.3-3.3-7.3-1.8-7.7-.1-8.3-4.5-1.5-2.6-1.7-2.6-4.1-1.1-4.1 0-4.2 1.2-4.1 2.2-4.1 2.8-3.7 5.2-4.6 6.3-3.8 7.2-3.2 8.3-2.3 .9-8.3 1.2-1.4z","eyes":[[63.6,63.3,9.6,22.7,-11.9],[79.5,57.3,6.5,22.5,-15.5]]},"squircle":{"label":"Squircle","body":"M54.5 4.2l3.9-.2 3.7 .3 11.6 2.7 3.1 1.6 2.8 1.9 2.6 2.7 2.2 3.1 2.4 4.8 1.9 5.8 3.7 19.4 .8 11.1-.4 4.7-1 4.7-1.3 3.5-1.8 3.4-4.8 5.8-6.4 4.7-8 4-14.2 5.3-9.5 2.2-7.4 .1-10.5-2.2-5.3-2.5-4.3-3.7-3.3-4.8-2.7-6.3-2.4-9.5-2.8-17.9-.2-7.8 1.3-7.9 2.2-5.3 2.8-4.2 4.1-4.2 4.3-3.1 6.3-3.4 11.6-4.6 7.9-2.7z","eyes":[[52.6,52.4,8.4,22.1,-10],[67.3,46.9,8.4,22.1,-10]]},"gumdrop":{"label":null,"body":"M38.7 4.5l4.4-.5 4.6 .8 4.1 1.9 3.7 3.2 23.2 36.6 2.3 5 1.4 5.1 .7 6.4-.7 6.4-1.8 6.1-3.1 5.7-4.1 5.1-5.2 4.2-5.8 3.1-6 1.8-6.4 .6-6.4-.6-6-1.8-5.9-3.1-5.1-4.2-4.1-5.1-3-5.4-1.9-6.4-.7-6 .5-5.9 9-41.6 2-4.1 2.6-3.2 3.4-2.5z","eyes":[[52.1,40.3,9.7,22.9,-15.2],[64.8,35.6,6.3,23,-27]]},"peanut":{"label":null,"body":"M43.5 4l6.6 .7 5.8 2.2 5.4 3.8 4.1 4.7 2 3.8 1.4 4.3 1.3 11.9 1 4.3 1.6 3.8 5.8 10.5 1.4 3.8 .8 4.3 .1 6.2-1 5.7-2.1 5.5-3.2 4.9-4.1 4.3-4.8 3.4-5.6 2.4-5.7 1.3-6.1 .1-5.8-1.1-5.7-2.2-4.7-3.1-4.3-4.1-3.3-4.8-2.5-5.7-1.2-5.7-.1-6.7 1.7-9 .4-4.3-.5-4.7-2.5-9.6-.6-3.8 .2-5.2 1.2-5.2 1.5-3.4 2.2-3.3 2.5-2.9 2.8-2.3 3.4-2.1 3.4-1.4 3.8-.9z","eyes":[[50.9,31.5,8.7,20.5,-11.9],[64.2,26.5,5.7,20.3,-16.3]]},"saucer":{"label":null,"body":"M45 22.7l6.7 .1 6.7 1.9 4.3 2.5 3.5 3.1 2.8 3.5 2.5 4.5 6.8 .9 5.6 1.2 4.5 1.6 3.5 2.1 2.8 2.8 1.3 3.5-.5 3.5-2 3.5-2.6 2.8-3.5 2.8-4.5 2.8-5.1 2.6-12 4.4-13.6 3.1-13.6 1.5-12.6-.3-5.5-.7-5-1.2-4.1-1.6-3.5-2-2.8-3.1-1.1-3 .5-3.5 2-3.6 2.7-3 3.7-2.9 10.3-5.6 .7-5.1 1.5-4.5 2.6-4.5 3.1-3.5 3-2.4 3.5-2 3.5-1.4z","eyes":[[53.6,45,7.8,18.4,-14.5],[66.2,40.3,5,18.3,-25.1]]},"beacon":{"label":null,"body":"M40 4.1l2.7 0 2.5 .9 2 1.7 1.1 2.1 .5 2-.2 2.1-2.1 4.1-.4 1.6 1.5 7.7 9-3.1 4.1-.2 18.5 4 3.1 1.6 2.4 2.3 1.3 2.1 .9 2.6 5.8 33.4-.4 3.1-1.3 3.1-2 2.5-2.6 1.9-41.7 15.7-4.1 .7-19.6-4-3.5-1.9-2.5-2.5-1.2-2.1-.8-2.6-5.7-32.9 .4-3.1 1-2.7 1.7-2.5 2.4-1.9 28.4-10.9-1.5-9.3-.7-1-3.5-3.3-.9-1.9-.4-2 .5-2.6 1.1-2.1 1.7-1.5z","eyes":[[55.5,65.3,8.4,22.1,-10],[74.2,58.3,8.4,22.1,-10]]},"pebbles":{"label":null,"body":"M47.3 4.5l2.7-.4 2.7 .1 13.7 3 4.3 2.1 3.3 3.4 1.3 2.2 1 2.8 2 12-.5 4.3-3.1 7.7 .2 .5 8.4 1.9 2.7 1 3.3 2.1 2.7 2.8 2.4 4.3 1.4 6.5 .1 4.4-.8 3.8-1.3 2.7-2 2.8-2.4 2.2-2.7 1.6-45.5 17-3.3 .6-3.2-.2-19.2-4.2-4.9-2.8-3.4-3.8-1.9-4.4-1.3-7.7 .2-3.2 .8-2.8 1.3-2.7 2-2.7 3.2-2.8 7.9-3.8 2.5-2.2-.4-1.6-5.4-6.1-1.8-3.8-2.3-12.5 .2-3.3 .7-2.7 2.6-4.4 2.2-2 2.2-1.4z","eyes":[[51.2,34.1,6.9,18.1,-10],[66.4,28.4,6.9,18.1,-10]]},"plus":{"label":null,"body":"M44.6 4.3l3.3-.1 11.9 2.5 2.5 1.3 1.3 1.4 .7 1.6 2.1 11.4 4.1-1.2 2.1 0 12.3 2.6 2.8 1.6 1.2 1.5 .7 1.5 3.8 21.6-.5 3.1-1 1.5-1.3 1.3-17 6.6 3.4 20.4-.4 2.5-1.2 2.1-2.3 1.6-19 6.9-2-.2-11.9-2.5-2.5-1.3-1.3-1.4-.7-1.6-2.1-11.4-4.1 1.2-2.1 0-12.3-2.6-2.8-1.6-1.2-1.5-.7-1.5-3.8-21.6 .5-3.1 1-1.5 1.3-1.3 17-6.6-3.4-20.4 .2-2 1.1-2.2 2.6-2z","eyes":[[54.5,53.1,6.1,15.9,-10],[64.5,49.4,6.1,15.9,-10]]},"magnet":{"label":null,"body":"M71.9 4.2l1.2-.2 12.1 2.6 .5 .3 .6 1 6.2 35.6 .6 5.8-.1 5.7-.7 5.8-1.5 5.7-2.2 5.8-4.2 7.3-5.5 6.5-6.5 5-7.1 3.4-6.3 1.3-6.3 0-15.2-3.1-5.2-1.8-5.2-3-4.6-4.1-4-5.2-2.9-5.8-2.4-7.8-6.4-36.2 25-9.5 13.1 2.9 .5 .9 6.3 35.3 1.8-3.9 .5-4.7-6.3-36.1 .4-.6z","eyes":[[59.6,82.1,6.1,15.9,-10],[72,77.5,6.1,15.9,-10]]},"ring":{"label":null,"body":"M48.1 4.3l8-.1 7.8 1.8 7.3 3.5 6.7 5.4 5.2 6.7 4.1 8.3 2.3 8.9 .7 9-1 9.5-2.5 8.9-4.1 8.3-5.3 7.3-6.6 6.1-7.3 4.5-7.8 2.7-8.4 .9-7.2-.8-7.3-2.5-6.7-4.1-5.6-5.3-4.5-6.5-3.5-7.8-2-8.4-.6-8.4 .9-8.9 2.2-8.4 3.5-7.8 4.9-7.2 5.8-6.1 6.3-4.5 7.1-3.3zM50.5 33.8l2.3-.3 1.7 .4 1.6 1.1 2 2.2 1.3 2.8 .8 2.7 .4 3.4-.1 3.3-1.4 6.2-3 5.6-2.2 2.4-2.2 1.6-2.3 1-2.2 .3-1.7-.4-1.6-1.1-2.8-3.7-1.5-5.2-.1-5.5 1.2-5.6 2.4-5 3.6-4z","eyes":[[56.2,84.6,5.3,13.3,-6.8],[71.7,78.8,5.1,13.4,-6.5]]},"gem":{"label":null,"body":"M57 9.3l2.9-.4 14.9 3.5 19.6 14.1 1 1.4 .6 1.6-.5 2.6-27.1 56.5-1.6 1.8-2.1 .7-15.9-3.4-42.9-30.7-1.3-1.6-.6-1.6 .5-2.6 12-25.2 1.1-1.5 1.5-1z","eyes":[[51.4,42.9,6.7,17.7,-10],[66.1,37.4,6.7,17.7,-10]]}}
const GRADIENTS = {"aurora":[[0,"#A4FFB0"],[0.42,"#00F0E4"],[1,"#2E9EF7"]]}


    // 视图 + GPU 引擎 + 角色渲染 + 样式文本各自一个作用域，避免同名工具函数互相覆盖。
    const boardViewModule = (function () {
// Starboard 角色渲染与画布样式。由 .build-client.cjs 内联；不能有 import/export。

function characterMarkupOf(shapeId, size) {
  const id = characterShapeId(shapeId)
  const def = id ? CHARACTERS[id] : null
  if (!def || !def.body) return null
  const scale = size / 100
  return { id, def, scale }
}

function characterShapeId(value) {
  const raw = String(value || '')
  const alias = {
    zed: 'bear', wave: 'octopus', hex: 'bloom', cushion: 'squircle',
    dolphin: 'whale', turtle: 'acorn', crab: 'octopus', puffer: 'cloud',
    jelly: 'octopus', starfish: 'star', seahorse: 'whale',
  }
  const id = alias[raw] || raw
  return Object.prototype.hasOwnProperty.call(CHARACTERS, id) ? id : null
}

// DS Bot 原生 Bot 色映射成角色渐变。UI chrome 不使用这些颜色，身份色只留在角色上。
const BOT_GRADIENTS = {
  deepseek: [[0, '#7c8cf8'], [1, '#4d5df5']],
  blue: [[0, '#63b3ff'], [1, '#2f80ed']],
  violet: [[0, '#c08cff'], [1, '#7c4dff']],
  orange: [[0, '#ffb36b'], [1, '#f2803c']],
  green: [[0, '#6fe0a8'], [1, '#2fae74']],
  magenta: [[0, '#ff8cc6'], [1, '#d4408f']],
  cyan: [[0, '#6fd8e8'], [1, '#2b93a8']],
  red: [[0, '#ff8f8f'], [1, '#d64545']],
  yellow: [[0, '#ffd76b'], [1, '#d9a021']],
  brown: [[0, '#c9a27a'], [1, '#8b6a45']],
  gray: [[0, '#b6bfcc'], [1, '#7d8794']],
  black: [[0, '#5a626e'], [1, '#2b3038']],
  aurora: [[0, '#A4FFB0'], [0.42, '#00F0E4'], [1, '#2E9EF7']],
  rose: [[0, '#ffa8c0'], [1, '#d95477']],
  sky: [[0, '#9ccfff'], [1, '#4f9bd9']],
  tangerine: [[0, '#ffc078'], [1, '#ef8a2b']],
  cobalt: [[0, '#8fa8ff'], [1, '#3f5ed6']],
  charcoal: [[0, '#767d88'], [1, '#3b4048']],
  graphite: [[0, '#8a9099'], [1, '#4c525b']],
}

function gradientOf(color, seed) {
  const key = String(color || '')
  if (BOT_GRADIENTS[key]) return BOT_GRADIENTS[key]
  if (GRADIENTS[key]) return GRADIENTS[key]
  if (/^#[0-9a-f]{6}$/i.test(key)) return [[0, key], [1, shadeHex(key, -0.35)]]
  let hash = 0
  const text = String(seed || key || 'x')
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) >>> 0
  const hue = hash % 360
  return [[0, 'hsl(' + hue + ' 62% 62%)'], [1, 'hsl(' + ((hue + 28) % 360) + ' 58% 44%)']]
}

function shadeHex(hex, amount) {
  const value = parseInt(String(hex).slice(1), 16)
  const clampByte = (channel) => Math.max(0, Math.min(255, Math.round(channel)))
  const red = clampByte(((value >> 16) & 255) * (1 + amount))
  const green = clampByte(((value >> 8) & 255) * (1 + amount))
  const blue = clampByte((value & 255) * (1 + amount))
  return '#' + ((1 << 24) + (red << 16) + (green << 8) + blue).toString(16).slice(1)
}

// ── 与 ds-bot 宿主逐字一致的默认头像派生 ────────────────────────────────
// 宿主 lookOf(bot)：bot 没配 avatar.shape / color 时，按 bot.id 做 FNV-1a 哈希派生角色与颜色。
// 看板以前自己按名字派生 + localStorage 注册表避让，导致同一个 bot 在宿主列表和看板里长成两只，
// 所以这里必须照抄宿主算法（常量与 ds-bot/client.js 的 DEFAULT_SHAPES / DEFAULT_COLORS 对齐）。
// DEFAULT_COLORS = CHARACTER_COLORS 去掉 black/gray/brown，再去掉 GRADIENTS 里有的 aurora。
const HOST_DEFAULT_SHAPES = ['star', 'moon', 'cloud', 'octopus', 'spark', 'bear', 'puppy', 'sprout', 'bloom', 'squircle', 'gumdrop', 'peanut', 'bunny', 'kitty', 'acorn']
const HOST_FALLBACK_SHAPE = 'gumdrop'
const HOST_DEFAULT_COLORS = ['red', 'orange', 'yellow', 'green', 'cyan', 'blue', 'violet', 'magenta']

function hostFnv1a(text) {
  let value = 2166136261
  for (let index = 0; index < text.length; index += 1) value = Math.imul(value ^ text.charCodeAt(index), 16777619)
  return value >>> 0
}

function hostDefaultColor(id) {
  const seed = hostFnv1a(id) + 1831565813 | 0
  let mixed = Math.imul(seed ^ seed >>> 15, 1 | seed)
  mixed = mixed + Math.imul(mixed ^ mixed >>> 7, 61 | mixed) ^ mixed
  return HOST_DEFAULT_COLORS[Math.floor(((mixed ^ mixed >>> 14) >>> 0) / 4294967296 * HOST_DEFAULT_COLORS.length)]
}

function hostDefaultShape(id) {
  let value = hostFnv1a(id) | 0
  value = Math.imul(value ^ value >>> 16, 73244475)
  value = Math.imul(value ^ value >>> 13, 3266489909)
  return HOST_DEFAULT_SHAPES[((value ^ value >>> 16) >>> 0) % HOST_DEFAULT_SHAPES.length]
}

function hostIsColor(color) {
  const key = String(color || '')
  return /^#[0-9a-f]{6}$/i.test(key)
    || Object.prototype.hasOwnProperty.call(BOT_GRADIENTS, key)
    || Object.prototype.hasOwnProperty.call(GRADIENTS, key)
}

// 宿主 lookOf(bot) 的等价实现：shape / color / image 三件套，看板任何地方画 bot 都走它。
function hostLookOf(bot) {
  const avatar = (bot && bot.avatar) || {}
  const stored = characterShapeId(avatar.shape)
  return {
    shape: stored || (bot && bot.id ? hostDefaultShape(String(bot.id)) : HOST_FALLBACK_SHAPE),
    image: typeof avatar.image === 'string' && avatar.image.length > 0 ? avatar.image : null,
    color: hostIsColor(bot && bot.color) ? bot.color : (bot && bot.id ? hostDefaultColor(String(bot.id)) : 'black'),
  }
}

function renderCharacter(h, opts) {
  const { def, id, r, color, uid, status, reducedMotion, active, seed, blinkDelay, nodeKey, simple } = opts
  const identity = String(nodeKey || seed || id).replace(/[^a-z0-9]/gi, '')
  const gradId = uid + '-cg-' + id + '-' + identity
  const maskId = uid + '-cm-' + id + '-' + identity
  const stops = gradientOf(color, seed)
  const scale = (r * 2) / 100
  const canBlink = !reducedMotion
  const group = {
    'aria-hidden': 'true',
    // Starboard里角色放大到 29–57px，曲线要抗锯齿才干净（旧像素风的 crispEdges 会出锯齿）
    shapeRendering: 'geometricPrecision',
    transform: 'translate(' + (-r) + ' ' + (-r) + ') scale(' + scale + ')',
  }
  const eyes = def.eyes
    ? h('g', { fill: '#0b1220' }, def.eyes.map(([cx, cy, width, height, tilt], index) => h('g', {
        key: index,
        transform: 'translate(' + cx + ' ' + cy + ') rotate(' + tilt + ')',
      }, h('g', {
        className: canBlink ? 'dsb-eye-blink' : undefined,
        style: canBlink ? { animationDelay: (blinkDelay == null ? -index * 0.37 : blinkDelay) + 's' } : undefined,
      }, h('rect', { x: -width / 2, y: -height / 2, width, height, rx: width / 2 })))))
    : null

  // 极简模式（待机坞 18px）：纯色身体 + 眼睛，不建渐变与遮罩。
  // 宿主里 url(#id) 引用偶发失效时，渐变身体会整块不画、只剩眼睛；小尺寸下纯色看不出差别。
  if (simple) {
    return h('g', group,
      h('path', { d: def.body, fill: stops[0][1] }),
      eyes)
  }

  return h('g', group,
  h('defs', null,
    h('linearGradient', {
      id: gradId, gradientUnits: 'userSpaceOnUse', x1: 18, y1: 10, x2: 78, y2: 92,
    }, stops.map(([offset, value], index) => h('stop', { key: index, offset, stopColor: value }))),
    h('mask', {
      id: maskId, maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 100, height: 100,
    }, h('path', { d: def.body, fill: '#fff' }))),
  h('g', { mask: 'url(#' + maskId + ')' },
    h('path', { d: def.body, fill: 'url(#' + gradId + ')' }),
    (def.paints || []).map((paint, index) => Array.isArray(paint)
      ? h('path', {
          key: 'p' + index, d: paint[0], fill: paint[1] || '#fff',
          opacity: typeof paint[2] === 'number' ? paint[2] : 1,
        })
      : null),
    def.shade ? h('path', { d: def.shade, fill: '#000', opacity: 0.14 }) : null,
    def.light ? h('path', { d: def.light, fill: '#fff', opacity: 0.5 }) : null),
  eyes)
}

// 角色眨眼动效的 CSS 由 board-view.js 的 hiveStyleText() 提供（.dsb-eye-blink）。


// Starboard GPU 舞台渲染引擎（WebGL + Canvas 2D 自动回退）。
// 由 .build-client.cjs / .build-desktop.cjs 内联进 boardViewModule；不能有 import/export。
//
// 设计原则：
//   1. 全局只持有一个离屏 WebGL 上下文，渲染完单帧后直接 GPU blit 到各任务卡的可见 <canvas>，
//      永远不会撞上 Chromium/Electron 的 WebGL 上下文上限（16 个）。
//   2. 贝塞尔光束仅在布局/悬停变化时预细分一次，动画每帧只更新 1 个 u_time uniform，
//      彻底消灭 SVG feGaussianBlur + SMIL 的 CPU 逐帧软光栅化卡顿。
//   3. 动效关闭、prefers-reduced-motion 或页面隐藏（document.hidden）时，静态绘制 1 帧后立刻停掉 rAF，
//      空闲 CPU/GPU 占用趋近于 0。
//   4. 若 WebGL 不可用或上下文丢失，自动无缝降级到高 DPI Canvas 2D（无 shadowBlur），视觉一致。

function tessellateBezier(p, segCount) {
  const n = Math.max(12, Math.min(64, segCount || Math.round((p.len || 120) / 5)))
  const pts = new Array(n + 1)
  let total = 0
  let prevX = p.sx
  let prevY = p.sy
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const u = 1 - t
    let x
    let y
    if (p.c1x != null) {
      x = u * u * u * p.sx + 3 * u * u * t * p.c1x + 3 * u * t * t * p.c2x + t * t * t * p.ex
      y = u * u * u * p.sy + 3 * u * u * t * p.c1y + 3 * u * t * t * p.c2y + t * t * t * p.ey
    } else {
      x = u * u * p.sx + 2 * u * t * p.cx + t * t * p.ex
      y = u * u * p.sy + 2 * u * t * p.cy + t * t * p.ey
    }
    if (i > 0) total += Math.hypot(x - prevX, y - prevY)
    pts[i] = { x, y, dist: total }
    prevX = x
    prevY = y
  }
  const len = Math.max(1, total)
  for (let i = 0; i <= n; i++) pts[i].u = pts[i].dist / len
  return { pts, len }
}

function parseTintRgb(tintStr) {
  if (typeof tintStr !== 'string') return [0.486, 0.553, 1.0]
  const parts = tintStr.split(',')
  if (parts.length < 3) return [0.486, 0.553, 1.0]
  const r = Math.max(0, Math.min(255, Number(parts[0]) || 124)) / 255
  const g = Math.max(0, Math.min(255, Number(parts[1]) || 141)) / 255
  const b = Math.max(0, Math.min(255, Number(parts[2]) || 255)) / 255
  return [r, g, b]
}

// ── GLSL 着色器（纯 GLSL ES 1.00，同时兼容 WebGL1 与 WebGL2） ──
const GL_PREC = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n'

const BACKDROP_VS = [
  'attribute vec2 a_pos;',
  'varying vec2 v_uv;',
  'void main() {',
  '  v_uv = a_pos * 0.5 + 0.5;',
  '  gl_Position = vec4(a_pos, 0.0, 1.0);',
  '}',
].join('\n')

const BACKDROP_FS = GL_PREC + [
  'varying vec2 v_uv;',
  'uniform vec2 u_res;',
  'uniform float u_time;',
  'uniform float u_dark;',
  'uniform float u_motion;',
  'uniform vec3 u_tint;',
  'float hash21(vec2 p) {',
  '  p = fract(p * vec2(123.34, 456.21));',
  '  p += dot(p, p + 45.32);',
  '  return fract(p.x * p.y);',
  '}',
  'void main() {',
  '  vec2 px = vec2(v_uv.x * u_res.x, (1.0 - v_uv.y) * u_res.y);',
  // 顶部柔和星云辉光（跟随任务主控色）
  '  vec2 nebP = vec2((v_uv.x - 0.5) / 0.72, (1.0 - v_uv.y + 0.14) / 0.62);',
  '  float nebD = dot(nebP, nebP);',
  '  float nebA = exp(-nebD * 2.1) * mix(0.085, 0.16, u_dark);',
  '  vec3 rgb = u_tint * nebA;',
  '  float alpha = nebA;',
  // 轻盈双层星空微尘（暗色清澈闪烁，浅色淡雅星点）
  '  float starAcc = 0.0;',
  '  for (int layer = 0; layer < 2; layer++) {',
  '    float cell = layer == 0 ? 54.0 : 88.0;',
  '    vec2 gid = floor(px / cell);',
  '    vec2 gv = fract(px / cell) - 0.5;',
  '    float h = hash21(gid + float(layer) * 37.1);',
  '    if (h > 0.62) {',
  '      vec2 off = vec2(hash21(gid + 11.7) - 0.5, hash21(gid + 29.3) - 0.5) * 0.66;',
  '      float d = length((gv - off) * cell);',
  '      float radius = layer == 0 ? 0.95 : 0.72;',
  '      float dotMask = smoothstep(radius + 0.55, 0.0, d);',
  '      float tw = u_motion > 0.5 ? (0.64 + 0.36 * sin(u_time * (1.1 + h * 1.9) + h * 62.8)) : 0.82;',
  '      starAcc += dotMask * tw * (layer == 0 ? 0.52 : 0.34);',
  '    }',
  '  }',
  '  vec2 fadeP = vec2((v_uv.x - 0.5) / 0.62, (1.0 - v_uv.y - 0.34) / 0.58);',
  '  float starFade = clamp(1.0 - dot(fadeP, fadeP) * 0.58, 0.18, 1.0);',
  '  float starAlpha = starAcc * starFade * mix(0.20, 0.52, u_dark);',
  '  vec3 starCol = mix(vec3(0.14, 0.21, 0.42), vec3(0.84, 0.90, 1.0), u_dark);',
  '  rgb += starCol * starAlpha;',
  '  alpha = clamp(alpha + starAlpha * (1.0 - alpha), 0.0, 1.0);',
  '  gl_FragColor = vec4(rgb, alpha);',
  '}',
].join('\n')

// 统一 SDF 四边形管线：kind 0=舱体光晕 1=等待声呐波 2=活跃微光环 3=椭圆星轨 4=传送带总线 5=光束箭头
const QUAD_VS = [
  'attribute vec2 a_pos;',
  'attribute vec2 a_local;',
  'attribute vec4 a_color;',
  'attribute vec4 a_param;',
  'uniform vec2 u_res;',
  'varying vec2 v_local;',
  'varying vec4 v_color;',
  'varying vec4 v_param;',
  'void main() {',
  '  vec2 clip = vec2((a_pos.x / u_res.x) * 2.0 - 1.0, 1.0 - (a_pos.y / u_res.y) * 2.0);',
  '  v_local = a_local;',
  '  v_color = a_color;',
  '  v_param = a_param;',
  '  gl_Position = vec4(clip, 0.0, 1.0);',
  '}',
].join('\n')

const QUAD_FS = GL_PREC + [
  'varying vec2 v_local;',
  'varying vec4 v_color;',
  'varying vec4 v_param;',
  'uniform float u_time;',
  'uniform float u_dark;',
  'uniform float u_motion;',
  'float segDist(vec2 p, vec2 a, vec2 b) {',
  '  vec2 pa = p - a, ba = b - a;',
  '  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);',
  '  return length(pa - ba * h);',
  '}',
  'void main() {',
  '  float kind = v_param.x;',
  '  vec3 col = v_color.rgb;',
  '  float baseA = v_color.a;',
  '  float a = 0.0;',
  '  vec3 rgb = col;',
  '  if (kind < 0.5) {',
  // 0: 舱体柔和径向光晕
  '    float r = length(v_local);',
  '    float g1 = exp(-r * r * 4.4);',
  '    float g2 = exp(-r * r * 1.9) * 0.28;',
  '    float pulse = u_motion > 0.5 ? (0.92 + 0.08 * sin(u_time * 2.0 + v_param.z * 6.283)) : 1.0;',
  '    a = (g1 + g2) * baseA * pulse * smoothstep(1.0, 0.65, r);',
  '  } else if (kind < 1.5) {',
  // 1: 等待状态双层声呐涟漪（v_param.y = 起始半径占比, v_param.z = 相位偏移）
  '    float r = length(v_local);',
  '    float r0 = v_param.y;',
  '    float waveSum = 0.0;',
  '    for (int i = 0; i < 2; i++) {',
  '      float ph = u_motion > 0.5 ? fract(u_time * 0.42 + v_param.z + float(i) * 0.5) : (0.28 + float(i) * 0.35);',
  '      float rr = mix(r0, 0.96, ph);',
  '      float ring = exp(-pow((r - rr) * 34.0, 2.0));',
  '      float fade = pow(1.0 - ph, 1.55) * smoothstep(0.0, 0.08, ph);',
  '      waveSum += ring * fade;',
  '    }',
  '    a = clamp(waveSum, 0.0, 1.0) * baseA;',
  '  } else if (kind < 2.5) {',
  // 2: 工作/思考舱体柔和呼吸环
  '    float r = length(v_local);',
  '    float r0 = v_param.y;',
  '    float breathe = u_motion > 0.5 ? (0.55 + 0.45 * sin(u_time * 2.4 + v_param.z * 6.283)) : 0.7;',
  '    float ring = exp(-pow((r - r0) * 26.0, 2.0));',
  '    a = ring * baseA * breathe;',
  '  } else if (kind < 3.5) {',
  // 3: 抗锯齿椭圆虚线星轨（v_local 为像素相对圆心偏移，v_param.y=rx, v_param.z=ry, v_param.w=周长）
  '    vec2 rad = max(vec2(v_param.y, v_param.z), vec2(1.0));',
  '    vec2 q = v_local / rad;',
  '    float k0 = length(q);',
  '    float k1 = length(v_local / (rad * rad));',
  '    float dist = abs(k0 * (k0 - 1.0) / max(k1, 1e-4));',
  '    float stroke = smoothstep(1.35, 0.25, dist);',
  '    float ang = length(v_local) > 1e-4 ? atan(v_local.y * rad.x, v_local.x * rad.y) : 0.0;',
  '    float arcNorm = fract(ang / 6.2831853 + (u_motion > 0.5 ? u_time * 0.008 : 0.0));',
  '    float dashCount = max(12.0, floor(v_param.w / 9.0));',
  '    float cell = fract(arcNorm * dashCount);',
  '    float dash = smoothstep(0.0, 0.09, cell) * smoothstep(0.36, 0.27, cell);',
  '    a = stroke * dash * baseA;',
  '  } else if (kind < 4.5) {',
  // 4: 传送带水平虚线总线（v_local 为像素相对中心偏移，v_param.y=半长）
  '    float dy = abs(v_local.y);',
  '    float dx = abs(v_local.x);',
  '    float line = smoothstep(1.25, 0.2, dy) * smoothstep(v_param.y, v_param.y - 12.0, dx);',
  '    float cell = fract((v_local.x + v_param.y - (u_motion > 0.5 ? u_time * 14.0 : 0.0)) / 9.0);',
  '    float dash = smoothstep(0.0, 0.1, cell) * smoothstep(0.42, 0.32, cell);',
  '    a = line * dash * baseA;',
  '  } else if (kind < 5.5) {',
  // 5: 抗锯齿发光箭头（v_local 为局部像素坐标）
  '    float d1 = segDist(v_local, vec2(-5.4, -4.1), vec2(1.4, 0.0));',
  '    float d2 = segDist(v_local, vec2(-5.4, 4.1), vec2(1.4, 0.0));',
  '    float d = min(d1, d2);',
  '    float core = smoothstep(1.75, 0.65, d);',
  '    float glow = exp(-d * d / 8.5) * mix(0.28, 0.55, u_dark);',
  '    vec3 hi = mix(col, vec3(1.0), core * 0.45);',
  '    rgb = hi;',
  '    a = clamp(core + glow, 0.0, 1.0) * baseA;',
  '  } else {',
  // 6: GPU 舱体状态环 + 主控金环（v_local 为像素偏移，v_param.y=状态码 0..5, v_param.z=主环半径px, v_param.w=是否主控）
  '    float r = length(v_local);',
  '    float rArc = v_param.z;',
  '    float st = v_param.y;',
  '    float ang = r > 1e-4 ? atan(v_local.y, v_local.x) : 0.0;',
  '    float ringMask = smoothstep(1.85, 0.45, abs(r - rArc));',
  '    float arcGlow = exp(-pow(r - rArc, 2.0) / 7.5) * mix(0.14, 0.34, u_dark);',
  '    float pat = 1.0;',
  '    if (st < 0.5) {',
  // working: 旋转流畅弧段（带柔顺拖尾）
  '      float aNorm = fract(ang / 6.2831853 - (u_motion > 0.5 ? u_time * 0.38 : 0.12));',
  '      float seg1 = smoothstep(0.0, 0.05, aNorm) * smoothstep(0.36, 0.28, aNorm);',
  '      float seg2 = smoothstep(0.50, 0.55, aNorm) * smoothstep(0.70, 0.64, aNorm) * 0.52;',
  '      pat = max(seg1, seg2);',
  '    } else if (st < 1.5) {',
  // thinking: 旋转青色虚线段
  '      float aNorm = fract((ang / 6.2831853 - (u_motion > 0.5 ? u_time * 0.26 : 0.0)) * 8.0);',
  '      pat = smoothstep(0.04, 0.14, aNorm) * smoothstep(0.52, 0.42, aNorm);',
  '    } else if (st < 2.5) {',
  // waiting: 琥珀虚线呼吸环
  '      float aNorm = fract((ang / 6.2831853) * 16.0);',
  '      float br = u_motion > 0.5 ? (0.58 + 0.42 * sin(u_time * 2.8)) : 0.85;',
  '      pat = smoothstep(0.05, 0.16, aNorm) * smoothstep(0.52, 0.40, aNorm) * br;',
  '    } else if (st < 3.5) {',
  // failed: 实心红环
  '      pat = 1.0;',
  '    } else if (st < 4.5) {',
  // idle: 轻柔静态虚线环（PR #2）
  '      float aNorm = fract((ang / 6.2831853) * 14.0);',
  '      pat = smoothstep(0.06, 0.18, aNorm) * smoothstep(0.46, 0.34, aNorm) * 0.65;',
  '    } else if (st < 5.5) {',
  // user: 极细点状环
  '      float aNorm = fract((ang / 6.2831853) * 20.0);',
  '      pat = smoothstep(0.06, 0.18, aNorm) * smoothstep(0.36, 0.24, aNorm) * 0.55;',
  '    } else {',
  // approval: 琥珀金双拍呼吸提示环（等待用户确认，非错误红环）
  '      float br = u_motion > 0.5 ? (0.64 + 0.36 * sin(u_time * 3.4)) : 0.92;',
  '      pat = br;',
  '    }',
  '    float arcA = clamp((ringMask + arcGlow) * pat, 0.0, 1.0) * baseA;',
  '    vec3 arcRgb = col * arcA;',
  '    float gA = 0.0;',
  '    vec3 gRgb = vec3(0.0);',
  '    if (v_param.w > 0.5) {',
  '      float rGold = rArc + 3.2;',
  '      float gMask = smoothstep(1.35, 0.32, abs(r - rGold));',
  '      gA = gMask * mix(0.82, 0.92, u_dark) * min(1.0, baseA);',
  '      gRgb = vec3(0.95, 0.79, 0.42) * gA;',
  '    }',
  '    rgb = arcRgb + gRgb * (1.0 - arcA);',
  '    a = clamp(arcA + gA * (1.0 - arcA), 0.0, 1.0);',
  '    if (a < 0.002) discard;',
  '    gl_FragColor = vec4(rgb, a);',
  '    return;',
  '  }',
  '  if (a < 0.002) discard;',
  '  gl_FragColor = vec4(rgb * a, a);',
  '}',
].join('\n')

// 体积发光彗尾光束管线（一次 Draw Call 画出整张舞台全部光束）
const BEAM_VS = [
  'attribute vec2 a_pos;',
  'attribute vec2 a_uv;',
  'attribute vec4 a_meta;',
  'uniform vec2 u_res;',
  'varying vec2 v_uv;',
  'varying vec4 v_meta;',
  'void main() {',
  '  vec2 clip = vec2((a_pos.x / u_res.x) * 2.0 - 1.0, 1.0 - (a_pos.y / u_res.y) * 2.0);',
  '  v_uv = a_uv;',
  '  v_meta = a_meta;',
  '  gl_Position = vec4(clip, 0.0, 1.0);',
  '}',
].join('\n')

const BEAM_FS = GL_PREC + [
  'varying vec2 v_uv;',
  'varying vec4 v_meta;',
  'uniform float u_time;',
  'uniform float u_dark;',
  'uniform float u_motion;',
  'void main() {',
  '  float u = v_uv.x;',
  '  float v = v_uv.y;',
  '  float len = max(v_meta.x, 1.0);',
  '  float isWait = v_meta.y;',
  '  float phase = v_meta.z;',
  '  float focus = v_meta.w;',
  // 两端柔和淡入淡出，避免光晕切边
  '  float endFade = smoothstep(0.0, min(0.10, 10.0 / len), u) * smoothstep(1.0, 1.0 - min(0.06, 6.0 / len), u);',
  // 深浅色双套高对比光束色板
  '  vec3 curStart = mix(vec3(0.19, 0.31, 0.89), vec3(0.30, 0.42, 1.00), u_dark);',
  '  vec3 curEnd   = mix(vec3(0.02, 0.54, 0.80), vec3(0.38, 0.84, 1.00), u_dark);',
  '  vec3 waitCol  = mix(vec3(0.76, 0.45, 0.02), vec3(0.95, 0.72, 0.29), u_dark);',
  '  vec3 baseCol  = mix(mix(curStart, curEnd, u), waitCol, isWait);',
  // 等待关系使用清晰虚线节拍，不仅靠颜色区分
  '  float dashMask = 1.0;',
  '  if (isWait > 0.5) {',
  '    float flow = u_motion > 0.5 ? u_time * 18.0 : 0.0;',
  '    float c = fract((u * len - flow) / 9.5);',
  '    dashMask = smoothstep(0.02, 0.14, c) * smoothstep(0.56, 0.44, c);',
  '  }',
  '  float coreSigma = isWait > 0.5 ? 1.15 : 1.35;',
  '  float haloSigma = isWait > 0.5 ? 4.2 : 5.4;',
  '  float core = exp(-(v * v) / (2.0 * coreSigma * coreSigma));',
  '  float halo = exp(-(v * v) / (2.0 * haloSigma * haloSigma));',
  '  float baseIntensity = (core * mix(0.78, 0.90, u_dark) + halo * mix(0.18, 0.36, u_dark)) * dashMask;',
  '  float uAlpha = mix(0.36, 0.98, u);',
  '  vec3 outRgb = baseCol * baseIntensity * uAlpha;',
  '  float outA = clamp(baseIntensity * uAlpha, 0.0, 1.0);',
  // 流动彗星光团与长彗尾（GPU 实时解析计算，无任何 CPU blur）
  '  if (u_motion > 0.5) {',
  '    float dur = isWait > 0.5 ? 3.2 : 2.0;',
  '    float tailLen = isWait > 0.5 ? 34.0 : 54.0;',
  '    vec3 headCol = isWait > 0.5 ? mix(vec3(0.95, 0.64, 0.10), vec3(1.0, 0.92, 0.72), u_dark) : mix(vec3(0.04, 0.66, 0.94), vec3(0.92, 0.99, 1.0), u_dark);',
  '    float pulses = len > 155.0 ? 2.0 : 1.0;',
  '    for (int k = 0; k < 2; k++) {',
  '      if (float(k) >= pulses) break;',
  '      float hU = -0.14 + fract(u_time / dur + phase + float(k) * 0.5) * 1.28;',
  '      float behind = (hU - u) * len;',
  '      float tail = behind >= 0.0 ? exp(-behind / tailLen) * smoothstep(tailLen * 2.4, 0.0, behind) : exp(behind / 6.5);',
  '      float tailCore = exp(-(v * v) / 3.8);',
  '      float tailHalo = exp(-(v * v) / 22.0);',
  '      float headDist2 = behind * behind + v * v;',
  '      float headDot = exp(-headDist2 / (isWait > 0.5 ? 11.0 : 15.0));',
  '      float headGlow = exp(-headDist2 / 46.0) * mix(0.28, 0.52, u_dark);',
  '      float streak = tail * (tailCore * 0.85 + tailHalo * mix(0.22, 0.42, u_dark));',
  '      float pulseWeight = float(k) > 0.5 ? 0.68 : 1.0;',
  '      vec3 pCol = mix(baseCol, headCol, clamp(headDot * 1.15 + tail * 0.35, 0.0, 1.0));',
  '      float pA = clamp((streak * 0.78 + headDot * 0.95 + headGlow) * pulseWeight, 0.0, 1.0);',
  '      outRgb += pCol * pA;',
  '      outA = clamp(outA + pA * (1.0 - outA * 0.45), 0.0, 1.0);',
  '    }',
  '  }',
  '  float finalGain = endFade * focus;',
  '  float finalA = clamp(outA * finalGain, 0.0, 1.0);',
  '  float maxRgb = mix(finalA, min(1.0, finalA * 1.18), u_dark);',
  '  vec3 finalRgb = min(clamp(outRgb * finalGain, 0.0, 1.0), vec3(maxRgb));',
  '  if (finalA < 0.003) discard;',
  '  gl_FragColor = vec4(finalRgb, finalA);',
  '}',
].join('\n')

function compileShader(gl, type, src) {
  const sh = gl.createShader(type)
  if (!sh) return null
  gl.shaderSource(sh, src)
  gl.compileShader(sh)
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    gl.deleteShader(sh)
    return null
  }
  return sh
}

function createProgram(gl, vsSrc, fsSrc) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc)
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc)
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs)
    if (fs) gl.deleteShader(fs)
    return null
  }
  const prog = gl.createProgram()
  gl.attachShader(prog, vs)
  gl.attachShader(prog, fs)
  gl.linkProgram(prog)
  gl.deleteShader(vs)
  gl.deleteShader(fs)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog)
    return null
  }
  return prog
}

function pushQuad(arr, cx, cy, hw, hh, lxmin, lymin, lxmax, lymax, r, g, b, a, p0, p1, p2, p3, rotRad) {
  const c = rotRad ? Math.cos(rotRad) : 1
  const s = rotRad ? Math.sin(rotRad) : 0
  const x0 = cx + (-hw * c - -hh * s)
  const y0 = cy + (-hw * s + -hh * c)
  const x1 = cx + (hw * c - -hh * s)
  const y1 = cy + (hw * s + -hh * c)
  const x2 = cx + (hw * c - hh * s)
  const y2 = cy + (hw * s + hh * c)
  const x3 = cx + (-hw * c - hh * s)
  const y3 = cy + (-hw * s + hh * c)
  arr.push(
    x0, y0, lxmin, lymin, r, g, b, a, p0, p1, p2, p3,
    x1, y1, lxmax, lymin, r, g, b, a, p0, p1, p2, p3,
    x2, y2, lxmax, lymax, r, g, b, a, p0, p1, p2, p3,
    x0, y0, lxmin, lymin, r, g, b, a, p0, p1, p2, p3,
    x2, y2, lxmax, lymax, r, g, b, a, p0, p1, p2, p3,
    x3, y3, lxmin, lymax, r, g, b, a, p0, p1, p2, p3,
  )
}

function buildStageGeometry(scene, tessCache) {
  const quadData = []
  const beamData = []
  const dark = scene.dark ? 1 : 0
  const cache = tessCache instanceof Map ? tessCache : null
  if (cache && cache.size > 128) cache.clear()

  // 1. 轨道 / 总线参考线
  if (scene.orbit) {
    const o = scene.orbit
    const pad = 6
    const rx = Math.max(2, o.rx)
    const ry = Math.max(2, o.ry)
    const h = Math.pow((rx - ry) / (rx + ry), 2)
    const perim = Math.PI * (rx + ry) * (1 + (3 * h) / (10 + Math.sqrt(Math.max(0.001, 4 - 3 * h))))
    const col = dark ? [0.82, 0.88, 1.0] : [0.16, 0.24, 0.45]
    pushQuad(
      quadData, o.cx, o.cy, rx + pad, ry + pad,
      -(rx + pad), -(ry + pad), rx + pad, ry + pad,
      col[0], col[1], col[2], dark ? 0.17 : 0.20,
      3, rx, ry, perim, 0,
    )
  } else if (scene.corridor != null) {
    const halfLen = Math.max(20, (scene.width - 36) / 2)
    const col = dark ? [0.76, 0.85, 1.0] : [0.16, 0.24, 0.45]
    pushQuad(
      quadData, scene.width / 2, scene.corridor, halfLen, 4,
      -halfLen, -4, halfLen, 4,
      col[0], col[1], col[2], dark ? 0.14 : 0.16,
      4, halfLen, 0, 0, 0,
    )
  }

  // 2. 舱体辉光、等待声呐涟漪、活跃呼吸光环
  const pods = scene.pods || []
  for (let i = 0; i < pods.length; i++) {
    const pod = pods[i]
    const rgb = parseTintRgb(pod.tint)
    const rHalf = pod.pod * 0.5
    const focus = pod.dimmed ? 0.35 : (pod.focused ? 1.38 : 1.0)
    const auraR = rHalf + (pod.focused ? 24 : 18)
    const auraAlpha = (dark ? 0.34 : 0.22) * focus
    pushQuad(
      quadData, pod.x, pod.y, auraR, auraR,
      -1, -1, 1, 1,
      rgb[0], rgb[1], rgb[2], Math.min(0.65, auraAlpha),
      0, 0, (i * 0.19) % 1, 0, 0,
    )
    if (pod.status === 'waiting' || pod.status === 'approval') {
      const rippleR = rHalf + 24
      const wCol = pod.status === 'approval'
        ? (dark ? [1.0, 0.75, 0.24] : [0.85, 0.49, 0.02])
        : (dark ? [0.95, 0.72, 0.29] : [0.80, 0.47, 0.02])
      pushQuad(
        quadData, pod.x, pod.y, rippleR, rippleR,
        -1, -1, 1, 1,
        wCol[0], wCol[1], wCol[2], (dark ? 0.82 : 0.72) * (pod.dimmed ? 0.3 : 1),
        1, (rHalf + 4) / rippleR, (i * 0.27) % 1, 0, 0,
      )
    } else if (pod.status === 'working' || pod.status === 'thinking') {
      const haloR = rHalf + 14
      const hCol = pod.status === 'thinking'
        ? (dark ? [0.38, 0.84, 1.0] : [0.04, 0.56, 0.81])
        : (dark ? [0.55, 0.61, 1.0] : [0.23, 0.34, 0.91])
      pushQuad(
        quadData, pod.x, pod.y, haloR, haloR,
        -1, -1, 1, 1,
        hCol[0], hCol[1], hCol[2], (dark ? 0.34 : 0.24) * (pod.dimmed ? 0.28 : (pod.focused ? 1.45 : 1)),
        2, (rHalf + 5) / haloR, (i * 0.31) % 1, 0, 0,
      )
    }
    // 2b. GPU 舱体状态环 + 主控金环（替代每舱体独立 SVG 动画圆环，零主线程 style recalc）
    const stCode = pod.status === 'working' ? 0
      : pod.status === 'thinking' ? 1
      : pod.status === 'waiting' ? 2
      : pod.status === 'failed' ? 3
      : pod.status === 'idle' ? 4
      : pod.status === 'approval' ? 6 : 5
    const rArc = rHalf + 4.2
    const ringQuadR = rArc + (pod.coord ? 9.5 : 6.5)
    const ringCol = stCode === 0
      ? (dark ? [0.55, 0.61, 1.0] : [0.23, 0.34, 0.91])
      : stCode === 1
        ? (dark ? [0.38, 0.84, 1.0] : [0.04, 0.56, 0.81])
        : (stCode === 2 || stCode === 6)
          ? (dark ? [0.98, 0.74, 0.26] : [0.80, 0.47, 0.02])
          : stCode === 3
            ? (dark ? [1.0, 0.42, 0.45] : [0.85, 0.18, 0.24])
            : (dark ? [0.75, 0.82, 0.94] : [0.16, 0.24, 0.45])
    const ringAlpha = pod.dimmed ? 0.36 : (pod.focused ? 1.0 : 0.92)
    pushQuad(
      quadData, pod.x, pod.y, ringQuadR, ringQuadR,
      -ringQuadR, -ringQuadR, ringQuadR, ringQuadR,
      ringCol[0], ringCol[1], ringCol[2], ringAlpha,
      6, stCode, rArc, pod.coord ? 1 : 0, 0,
    )
  }

  const underCount = quadData.length / 12

  // 3. 光束条带（预细分贝塞尔曲线）+ 终点方向箭头（箭头排在 quadData 后半段，画在光束之上）
  const beams = scene.beams || []
  const halfW = 14
  const tessellated = []
  for (let i = 0; i < beams.length; i++) {
    const b = beams[i]
    const route = b.route
    const cacheKey = route && route.d ? route.d : null
    let tess = cache && cacheKey ? cache.get(cacheKey) : null
    if (!tess) {
      tess = tessellateBezier(route)
      if (cache && cacheKey) cache.set(cacheKey, tess)
    }
    tessellated.push({ b, tess })
    const pts = tess.pts
    const len = tess.len
    const isWait = b.kind === 'wait' ? 1 : 0
    const phase = ((i * 0.37) % 1)
    const focus = b.dimmed ? 0.22 : (b.focused ? 1.32 : 1.0)
    for (let j = 0; j < pts.length - 1; j++) {
      const p0 = pts[j]
      const p1 = pts[j + 1]
      const pPrev = j > 0 ? pts[j - 1] : p0
      const pNext = j + 2 < pts.length ? pts[j + 2] : p1
      let tx0 = p1.x - pPrev.x
      let ty0 = p1.y - pPrev.y
      let l0 = Math.hypot(tx0, ty0) || 1
      let nx0 = -ty0 / l0
      let ny0 = tx0 / l0
      let tx1 = pNext.x - p0.x
      let ty1 = pNext.y - p0.y
      let l1 = Math.hypot(tx1, ty1) || 1
      let nx1 = -ty1 / l1
      let ny1 = tx1 / l1
      const ax = p0.x + nx0 * halfW
      const ay = p0.y + ny0 * halfW
      const bx = p0.x - nx0 * halfW
      const by = p0.y - ny0 * halfW
      const cx = p1.x + nx1 * halfW
      const cy = p1.y + ny1 * halfW
      const dx = p1.x - nx1 * halfW
      const dy = p1.y - ny1 * halfW
      beamData.push(
        ax, ay, p0.u, halfW, len, isWait, phase, focus,
        bx, by, p0.u, -halfW, len, isWait, phase, focus,
        cx, cy, p1.u, halfW, len, isWait, phase, focus,
        bx, by, p0.u, -halfW, len, isWait, phase, focus,
        dx, dy, p1.u, -halfW, len, isWait, phase, focus,
        cx, cy, p1.u, halfW, len, isWait, phase, focus,
      )
    }
    // 终点发光箭头
    const arrowCol = isWait
      ? (dark ? [0.95, 0.72, 0.29] : [0.76, 0.45, 0.02])
      : (dark ? [0.38, 0.84, 1.0] : [0.02, 0.54, 0.80])
    const rad = ((route.angle || 0) * Math.PI) / 180
    pushQuad(
      quadData, route.ex, route.ey, 11, 10,
      -11, -10, 11, 10,
      arrowCol[0], arrowCol[1], arrowCol[2], Math.min(1, 0.96 * focus),
      5, 0, 0, 0, rad,
    )
  }

  const totalQuads = quadData.length / 12
  return {
    quadVerts: new Float32Array(quadData),
    underCount,
    arrowCount: totalQuads - underCount,
    quadCount: totalQuads,
    beamVerts: new Float32Array(beamData),
    beamCount: beamData.length / 8,
    tessellated,
  }
}

// ── Canvas 2D 高 DPI 兜底渲染（无 shadowBlur，同样流畅） ──
function renderSceneCanvas2D(ctx, scene, geom, timeSec) {
  const w = scene.width
  const h = scene.height
  const dark = !!scene.dark
  const motion = !!scene.motion
  ctx.clearRect(0, 0, w, h)

  // 顶部主控星云微晕
  const tint = scene.cardTint || '124,141,255'
  const neb = ctx.createRadialGradient(w * 0.5, -h * 0.12, 4, w * 0.5, h * 0.15, Math.max(w, h) * 0.72)
  neb.addColorStop(0, 'rgba(' + tint + ',' + (dark ? 0.15 : 0.08) + ')')
  neb.addColorStop(1, 'rgba(' + tint + ',0)')
  ctx.fillStyle = neb
  ctx.fillRect(0, 0, w, h)

  // 椭圆轨道 / 传送带总线
  if (scene.orbit) {
    const o = scene.orbit
    ctx.save()
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.14)' : 'rgba(24,36,80,0.16)'
    ctx.lineWidth = 1
    ctx.setLineDash([2, 7])
    ctx.lineDashOffset = motion ? -(timeSec * 6) : 0
    ctx.beginPath()
    ctx.ellipse(o.cx, o.cy, Math.max(1, o.rx), Math.max(1, o.ry), 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  } else if (scene.corridor != null) {
    ctx.save()
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.13)' : 'rgba(24,36,80,0.14)'
    ctx.lineWidth = 1
    ctx.setLineDash([3, 6])
    ctx.lineDashOffset = motion ? -(timeSec * 12) : 0
    ctx.beginPath()
    ctx.moveTo(18, scene.corridor)
    ctx.lineTo(w - 18, scene.corridor)
    ctx.stroke()
    ctx.restore()
  }

  // 舱体光晕 & 等待声呐波
  for (let i = 0; i < (scene.pods || []).length; i++) {
    const pod = scene.pods[i]
    const focus = pod.dimmed ? 0.32 : (pod.focused ? 1.3 : 1)
    const auraR = pod.pod * 0.5 + (pod.focused ? 22 : 16)
    const g = ctx.createRadialGradient(pod.x, pod.y, pod.pod * 0.15, pod.x, pod.y, auraR)
    g.addColorStop(0, 'rgba(' + pod.tint + ',' + Math.min(0.55, (dark ? 0.30 : 0.20) * focus) + ')')
    g.addColorStop(0.55, 'rgba(' + pod.tint + ',' + Math.min(0.24, (dark ? 0.10 : 0.06) * focus) + ')')
    g.addColorStop(1, 'rgba(' + pod.tint + ',0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(pod.x, pod.y, auraR, 0, Math.PI * 2)
    ctx.fill()

    if (pod.status === 'waiting' || pod.status === 'approval') {
      for (let k = 0; k < 2; k++) {
        const ph = motion ? ((timeSec * 0.42 + i * 0.27 + k * 0.5) % 1) : (0.28 + k * 0.35)
        const rr = pod.pod * 0.5 + 4 + ph * 20
        const al = Math.pow(1 - ph, 1.5) * (dark ? 0.55 : 0.48) * (pod.dimmed ? 0.3 : 1)
        ctx.strokeStyle = dark ? 'rgba(242,184,75,' + al.toFixed(3) + ')' : 'rgba(178,107,0,' + al.toFixed(3) + ')'
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.arc(pod.x, pod.y, rr, 0, Math.PI * 2)
        ctx.stroke()
      }
    }
    // 舱体状态环 + 主控金环（Canvas 2D 降级同步绘制）
    const rArc = pod.pod * 0.5 + 4.2
    ctx.save()
    ctx.globalAlpha = pod.dimmed ? 0.36 : 0.92
    ctx.lineCap = 'round'
    ctx.lineWidth = 2
    if (pod.coord) {
      ctx.strokeStyle = '#f2c96b'
      ctx.lineWidth = 1.3
      ctx.beginPath()
      ctx.arc(pod.x, pod.y, rArc + 3.2, 0, Math.PI * 2)
      ctx.stroke()
      ctx.lineWidth = 2
    }
    const rot = motion ? timeSec * (pod.status === 'thinking' ? 1.6 : 2.3) : 0
    if (pod.status === 'working') {
      ctx.strokeStyle = dark ? '#8b9bff' : '#3a56e8'
      ctx.beginPath()
      ctx.arc(pod.x, pod.y, rArc, rot, rot + Math.PI * 0.65)
      ctx.stroke()
    } else if (pod.status === 'thinking') {
      ctx.strokeStyle = dark ? '#62d6ff' : '#0b8fce'
      ctx.setLineDash([7, 10])
      ctx.beginPath()
      ctx.arc(pod.x, pod.y, rArc, rot, rot + Math.PI * 2)
      ctx.stroke()
    } else if (pod.status === 'waiting') {
      ctx.strokeStyle = dark ? '#f2b84b' : '#b26b00'
      ctx.setLineDash([4, 6])
      ctx.beginPath()
      ctx.arc(pod.x, pod.y, rArc, 0, Math.PI * 2)
      ctx.stroke()
    } else if (pod.status === 'approval') {
      ctx.strokeStyle = dark ? '#ffb830' : '#c27100'
      ctx.beginPath()
      ctx.arc(pod.x, pod.y, rArc, 0, Math.PI * 2)
      ctx.stroke()
    } else if (pod.status === 'failed') {
      ctx.strokeStyle = dark ? '#ff6b72' : '#d92d3d'
      ctx.beginPath()
      ctx.arc(pod.x, pod.y, rArc, 0, Math.PI * 2)
      ctx.stroke()
    } else {
      ctx.strokeStyle = dark ? 'rgba(255,255,255,0.2)' : 'rgba(24,36,80,0.22)'
      ctx.setLineDash([4, 6])
      ctx.beginPath()
      ctx.arc(pod.x, pod.y, rArc, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.restore()
  }

  // 光束 + 彗尾 + 箭头
  for (let i = 0; i < geom.tessellated.length; i++) {
    const item = geom.tessellated[i]
    const b = item.b
    const pts = item.tess.pts
    const len = item.tess.len
    if (pts.length < 2) continue
    const isWait = b.kind === 'wait'
    const focus = b.dimmed ? 0.22 : (b.focused ? 1.25 : 1)
    const r = b.route
    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    const tracePath = () => {
      ctx.beginPath()
      ctx.moveTo(pts[0].x, pts[0].y)
      for (let j = 1; j < pts.length; j++) ctx.lineTo(pts[j].x, pts[j].y)
    }

    // 柔和宽辉光层
    ctx.globalAlpha = (dark ? 0.24 : 0.16) * focus
    ctx.strokeStyle = isWait ? (dark ? '#f2b84b' : '#c27000') : (dark ? '#62d6ff' : '#2d5be8')
    ctx.lineWidth = isWait ? 6.5 : 8
    if (isWait) {
      ctx.setLineDash([4, 6])
      ctx.lineDashOffset = motion ? -(timeSec * 18) : 0
    }
    tracePath()
    ctx.stroke()

    // 主光束核心层
    const grad = ctx.createLinearGradient(r.sx, r.sy, r.ex, r.ey)
    if (isWait) {
      grad.addColorStop(0, dark ? 'rgba(242,184,75,0.22)' : 'rgba(178,107,0,0.28)')
      grad.addColorStop(1, dark ? 'rgba(242,184,75,0.88)' : 'rgba(178,107,0,0.92)')
    } else {
      grad.addColorStop(0, dark ? 'rgba(77,107,254,0.34)' : 'rgba(45,74,224,0.36)')
      grad.addColorStop(1, dark ? 'rgba(98,214,255,0.96)' : 'rgba(6,132,188,0.96)')
    }
    ctx.globalAlpha = Math.min(1, focus)
    ctx.strokeStyle = grad
    ctx.lineWidth = isWait ? 2.1 : 2.6
    tracePath()
    ctx.stroke()
    ctx.setLineDash([])

    // 流动彗星头点与彗尾
    if (motion) {
      const dur = isWait ? 3.2 : 2.0
      const phase = (i * 0.37) % 1
      const hU = -0.1 + (((timeSec / dur + phase) % 1) * 1.2)
      if (hU >= 0 && hU <= 1) {
        const idx = Math.min(pts.length - 1, Math.max(0, Math.floor(hU * (pts.length - 1))))
        const tailStart = Math.max(0, idx - Math.max(3, Math.round((isWait ? 34 : 52) / Math.max(1, len / pts.length))))
        ctx.strokeStyle = isWait ? (dark ? '#ffd88a' : '#d88200') : (dark ? '#8ce8ff' : '#0891c8')
        ctx.lineWidth = 3.2
        ctx.globalAlpha = Math.min(1, 0.72 * focus)
        ctx.beginPath()
        ctx.moveTo(pts[tailStart].x, pts[tailStart].y)
        for (let j = tailStart + 1; j <= idx; j++) ctx.lineTo(pts[j].x, pts[j].y)
        ctx.stroke()

        const hp = pts[idx]
        const hg = ctx.createRadialGradient(hp.x, hp.y, 0.5, hp.x, hp.y, 8)
        hg.addColorStop(0, isWait ? '#fff3cc' : '#eefcff')
        hg.addColorStop(0.45, isWait ? 'rgba(242,184,75,0.65)' : 'rgba(98,214,255,0.75)')
        hg.addColorStop(1, 'rgba(98,214,255,0)')
        ctx.globalAlpha = Math.min(1, focus)
        ctx.fillStyle = hg
        ctx.beginPath()
        ctx.arc(hp.x, hp.y, 8, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    // 箭头
    ctx.translate(r.ex, r.ey)
    ctx.rotate(((r.angle || 0) * Math.PI) / 180)
    ctx.strokeStyle = isWait ? (dark ? '#f2b84b' : '#b86800') : (dark ? '#62d6ff' : '#0684bc')
    ctx.lineWidth = 2
    ctx.globalAlpha = Math.min(1, 0.96 * focus)
    ctx.beginPath()
    ctx.moveTo(-5.2, -3.9)
    ctx.lineTo(1.2, 0)
    ctx.lineTo(-5.2, 3.9)
    ctx.stroke()
    ctx.restore()
  }
}

// ── 全局共享 WebGL 调度器（可见卡直连 WebGL2 零 blit + 超出上限走高水位共享离屏 + 单 rAF 调度） ──
let sharedEngine = null
const MAX_DIRECT_GL = 6

function isCanvasLive(canvas) {
  if (!canvas || canvas.isConnected === false) return false
  if (canvas.clientWidth > 0 && canvas.clientHeight > 0) return true
  if (typeof canvas.getBoundingClientRect === 'function') {
    const r = canvas.getBoundingClientRect()
    return r.width > 0 && r.height > 0
  }
  return false
}

function initGlStateOnCanvas(canvas, onLost, onRestored) {
  try {
    const attrs = {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false,
      powerPreference: 'default',
    }
    let gl = canvas.getContext('webgl2', attrs)
    let webglVersion = gl ? 'webgl2' : null
    if (!gl) {
      gl = canvas.getContext('webgl', attrs) || canvas.getContext('experimental-webgl', attrs)
      if (gl) webglVersion = 'webgl1'
    }
    if (!gl) return null

    const bgProg = createProgram(gl, BACKDROP_VS, BACKDROP_FS)
    const qProg = createProgram(gl, QUAD_VS, QUAD_FS)
    const bProg = createProgram(gl, BEAM_VS, BEAM_FS)
    if (!bgProg || !qProg || !bProg) return null

    const programs = {
      bg: {
        prog: bgProg,
        aPos: gl.getAttribLocation(bgProg, 'a_pos'),
        uRes: gl.getUniformLocation(bgProg, 'u_res'),
        uTime: gl.getUniformLocation(bgProg, 'u_time'),
        uDark: gl.getUniformLocation(bgProg, 'u_dark'),
        uMotion: gl.getUniformLocation(bgProg, 'u_motion'),
        uTint: gl.getUniformLocation(bgProg, 'u_tint'),
      },
      quad: {
        prog: qProg,
        aPos: gl.getAttribLocation(qProg, 'a_pos'),
        aLocal: gl.getAttribLocation(qProg, 'a_local'),
        aColor: gl.getAttribLocation(qProg, 'a_color'),
        aParam: gl.getAttribLocation(qProg, 'a_param'),
        uRes: gl.getUniformLocation(qProg, 'u_res'),
        uTime: gl.getUniformLocation(qProg, 'u_time'),
        uDark: gl.getUniformLocation(qProg, 'u_dark'),
        uMotion: gl.getUniformLocation(qProg, 'u_motion'),
      },
      beam: {
        prog: bProg,
        aPos: gl.getAttribLocation(bProg, 'a_pos'),
        aUv: gl.getAttribLocation(bProg, 'a_uv'),
        aMeta: gl.getAttribLocation(bProg, 'a_meta'),
        uRes: gl.getUniformLocation(bProg, 'u_res'),
        uTime: gl.getUniformLocation(bProg, 'u_time'),
        uDark: gl.getUniformLocation(bProg, 'u_dark'),
        uMotion: gl.getUniformLocation(bProg, 'u_motion'),
      },
    }
    const bgVbo = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, bgVbo)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW)
    const quadVbo = gl.createBuffer()
    const beamVbo = gl.createBuffer()

    const state = {
      canvas,
      gl,
      webglVersion,
      programs,
      bgVbo,
      quadVbo,
      beamVbo,
      uploadedQuadGeom: null,
      uploadedBeamGeom: null,
      onLostFn: null,
      onRestoredFn: null,
    }
    state.onLostFn = (e) => {
      if (e && typeof e.preventDefault === 'function') e.preventDefault()
      state.uploadedQuadGeom = null
      state.uploadedBeamGeom = null
      if (onLost) onLost(state)
    }
    state.onRestoredFn = () => {
      if (onRestored) onRestored(state)
    }
    canvas.addEventListener('webglcontextlost', state.onLostFn)
    canvas.addEventListener('webglcontextrestored', state.onRestoredFn)
    return state
  } catch (error) {
    return null
  }
}

function disposeGlState(state, loseCtx) {
  if (!state) return
  try {
    if (state.canvas && state.onLostFn) state.canvas.removeEventListener('webglcontextlost', state.onLostFn)
    if (state.canvas && state.onRestoredFn) state.canvas.removeEventListener('webglcontextrestored', state.onRestoredFn)
    const gl = state.gl
    if (gl && !gl.isContextLost()) {
      if (state.bgVbo) gl.deleteBuffer(state.bgVbo)
      if (state.quadVbo) gl.deleteBuffer(state.quadVbo)
      if (state.beamVbo) gl.deleteBuffer(state.beamVbo)
      if (state.programs) {
        if (state.programs.bg) gl.deleteProgram(state.programs.bg.prog)
        if (state.programs.quad) gl.deleteProgram(state.programs.quad.prog)
        if (state.programs.beam) gl.deleteProgram(state.programs.beam.prog)
      }
      if (loseCtx) {
        const ext = gl.getExtension('WEBGL_lose_context')
        if (ext && typeof ext.loseContext === 'function') ext.loseContext()
      }
    }
  } catch (error) { /* 忽略清理异常 */ }
}

function drawSceneOnGlState(state, scene, geom, pw, ph, vpY, timeSec) {
  const gl = state.gl
  const programs = state.programs
  gl.viewport(0, vpY, pw, ph)
  if (vpY > 0 || state.canvas.width !== pw || state.canvas.height !== ph) {
    gl.enable(gl.SCISSOR_TEST)
    gl.scissor(0, vpY, pw, ph)
  } else {
    gl.disable(gl.SCISSOR_TEST)
  }
  gl.disable(gl.DEPTH_TEST)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  gl.clearColor(0, 0, 0, 0)
  gl.clear(gl.COLOR_BUFFER_BIT)

  const darkF = scene.dark ? 1 : 0
  const motionF = scene.motion ? 1 : 0
  const tint = parseTintRgb(scene.cardTint)

  // Pass 1: 背景星空与顶部主控星云微光
  const bg = programs.bg
  gl.useProgram(bg.prog)
  gl.uniform2f(bg.uRes, scene.width, scene.height)
  gl.uniform1f(bg.uTime, timeSec)
  gl.uniform1f(bg.uDark, darkF)
  gl.uniform1f(bg.uMotion, motionF)
  gl.uniform3f(bg.uTint, tint[0], tint[1], tint[2])
  gl.bindBuffer(gl.ARRAY_BUFFER, state.bgVbo)
  gl.enableVertexAttribArray(bg.aPos)
  gl.vertexAttribPointer(bg.aPos, 2, gl.FLOAT, false, 0, 0)
  gl.drawArrays(gl.TRIANGLES, 0, 6)
  gl.disableVertexAttribArray(bg.aPos)

  // Pass 2 & 4: 轨道 + 舱体辉光 + 声呐涟漪 + 箭头（零重复上传）
  const drawQuadRange = (startVert, count) => {
    if (count <= 0) return
    const q = programs.quad
    gl.useProgram(q.prog)
    gl.uniform2f(q.uRes, scene.width, scene.height)
    gl.uniform1f(q.uTime, timeSec)
    gl.uniform1f(q.uDark, darkF)
    gl.uniform1f(q.uMotion, motionF)
    gl.bindBuffer(gl.ARRAY_BUFFER, state.quadVbo)
    if (state.uploadedQuadGeom !== geom) {
      gl.bufferData(gl.ARRAY_BUFFER, geom.quadVerts, gl.STATIC_DRAW)
      state.uploadedQuadGeom = geom
    }
    const stride = 12 * 4
    gl.enableVertexAttribArray(q.aPos)
    gl.vertexAttribPointer(q.aPos, 2, gl.FLOAT, false, stride, 0)
    gl.enableVertexAttribArray(q.aLocal)
    gl.vertexAttribPointer(q.aLocal, 2, gl.FLOAT, false, stride, 8)
    gl.enableVertexAttribArray(q.aColor)
    gl.vertexAttribPointer(q.aColor, 4, gl.FLOAT, false, stride, 16)
    gl.enableVertexAttribArray(q.aParam)
    gl.vertexAttribPointer(q.aParam, 4, gl.FLOAT, false, stride, 32)
    gl.drawArrays(gl.TRIANGLES, startVert, count)
    gl.disableVertexAttribArray(q.aPos)
    gl.disableVertexAttribArray(q.aLocal)
    gl.disableVertexAttribArray(q.aColor)
    gl.disableVertexAttribArray(q.aParam)
  }

  drawQuadRange(0, geom.underCount)

  // Pass 3: 体积发光彗尾光束（一次批处理 Draw Call）
  if (geom.beamCount > 0) {
    const b = programs.beam
    gl.useProgram(b.prog)
    gl.uniform2f(b.uRes, scene.width, scene.height)
    gl.uniform1f(b.uTime, timeSec)
    gl.uniform1f(b.uDark, darkF)
    gl.uniform1f(b.uMotion, motionF)
    gl.bindBuffer(gl.ARRAY_BUFFER, state.beamVbo)
    if (state.uploadedBeamGeom !== geom) {
      gl.bufferData(gl.ARRAY_BUFFER, geom.beamVerts, gl.STATIC_DRAW)
      state.uploadedBeamGeom = geom
    }
    const stride = 8 * 4
    gl.enableVertexAttribArray(b.aPos)
    gl.vertexAttribPointer(b.aPos, 2, gl.FLOAT, false, stride, 0)
    gl.enableVertexAttribArray(b.aUv)
    gl.vertexAttribPointer(b.aUv, 2, gl.FLOAT, false, stride, 8)
    gl.enableVertexAttribArray(b.aMeta)
    gl.vertexAttribPointer(b.aMeta, 4, gl.FLOAT, false, stride, 16)
    gl.drawArrays(gl.TRIANGLES, 0, geom.beamCount)
    gl.disableVertexAttribArray(b.aPos)
    gl.disableVertexAttribArray(b.aUv)
    gl.disableVertexAttribArray(b.aMeta)
  }

  drawQuadRange(geom.underCount, geom.arrowCount)
  gl.disable(gl.SCISSOR_TEST)
}

function createSharedStageEngine() {
  const stages = new Set()
  let sharedGl = null
  let glBroken = false
  let directCount = 0
  let rafId = 0
  let hidden = typeof document !== 'undefined' && document.hidden === true
  let startTime = typeof performance !== 'undefined' ? performance.now() : Date.now()
  let lastTick = startTime
  let lastAmbientDraw = 0
  let framesRendered = 0
  const frameTimes = []
  const deltaTimes = []

  function activeWebglVersion() {
    for (const st of stages) {
      if (st.directGl && st.directGl.gl && !st.directGl.gl.isContextLost()) return st.directGl.webglVersion
    }
    if (sharedGl && sharedGl.gl && !sharedGl.gl.isContextLost()) return sharedGl.webglVersion
    return null
  }

  function publishPerf(frameMs, paused) {
    if (typeof window === 'undefined') return
    let totalBeams = 0
    let totalPods = 0
    let visibleStages = 0
    for (const st of stages) {
      if (st.visible && st.scene) {
        visibleStages += 1
        totalBeams += (st.scene.beams || []).length
        totalPods += (st.scene.pods || []).length
      }
    }
    if (frameMs != null) {
      frameTimes.push(frameMs)
      if (frameTimes.length > 30) frameTimes.shift()
    }
    const avgMs = frameTimes.length ? frameTimes.reduce((a, b) => a + b, 0) / frameTimes.length : 0
    const avgDelta = deltaTimes.length ? deltaTimes.reduce((a, b) => a + b, 0) / deltaTimes.length : 16.67
    const ver = activeWebglVersion()
    window.__dsbotBoardPerf = {
      renderer: ver && !glBroken ? 'webgl' : 'canvas2d',
      webglVersion: ver && !glBroken ? ver : null,
      stages: visibleStages,
      beams: totalBeams,
      pods: totalPods,
      fps: paused ? 0 : Math.min(240, Math.round(1000 / Math.max(4, avgDelta))),
      avgFrameMs: Math.round(avgMs * 100) / 100,
      lastFrameMs: frameMs != null ? Math.round(frameMs * 100) / 100 : 0,
      framesRendered,
      paused: !!paused,
    }
  }

  function ensureSharedGl() {
    if (glBroken || typeof document === 'undefined') return null
    if (sharedGl && sharedGl.gl && !sharedGl.gl.isContextLost()) return sharedGl
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 256
    const state = initGlStateOnCanvas(
      canvas,
      () => { sharedGl = null },
      () => { glBroken = false; ensureSharedGl(); requestRedrawAll() },
    )
    if (!state) {
      glBroken = true
      return null
    }
    sharedGl = state
    return sharedGl
  }

  function ensureStageRenderer(stage) {
    if (stage.mode) return stage.mode
    if (!glBroken && directCount < MAX_DIRECT_GL) {
      const direct = initGlStateOnCanvas(
        stage.canvas,
        () => {
          stage.directGl = null
          stage.mode = null
        },
        () => {
          stage.dirty = true
          kick()
        },
      )
      if (direct) {
        stage.directGl = direct
        stage.mode = 'direct-gl'
        directCount += 1
        return stage.mode
      }
      // 首次创建直接 WebGL 失败，标记并走 Canvas2D 降级
      if (directCount === 0 && !sharedGl) glBroken = true
    }
    stage.ctx2d = stage.canvas.getContext('2d', { alpha: true })
    stage.mode = stage.ctx2d ? 'blit-2d' : null
    return stage.mode
  }

  function renderOne(stage, timeSec, visibleStages, totalPods) {
    const scene = stage.scene
    if (!scene || scene.width <= 0 || scene.height <= 0 || !stage.canvas) return
    // 多卡/多 Bot 时把像素密度轻收至 1.5x（清晰度肉眼无损，片段着色器填充率降 44%）
    const maxDpr = (visibleStages > 1 || totalPods >= 10) ? 1.5 : 2
    const dpr = Math.min(maxDpr, (typeof window !== 'undefined' && window.devicePixelRatio) || 1)
    stage.dpr = dpr
    const pw = Math.max(1, Math.round(scene.width * dpr))
    const ph = Math.max(1, Math.round(scene.height * dpr))
    if (stage.canvas.width !== pw || stage.canvas.height !== ph) {
      stage.canvas.width = pw
      stage.canvas.height = ph
    }
    if (!stage.geom) stage.geom = buildStageGeometry(scene, stage.tessCache)

    const mode = ensureStageRenderer(stage)
    if (mode === 'direct-gl' && stage.directGl && !stage.directGl.gl.isContextLost()) {
      // 零 drawImage 拷贝、零帧缓冲重建、零稳态 VBO 重传
      drawSceneOnGlState(stage.directGl, scene, stage.geom, pw, ph, 0, timeSec)
    } else if (stage.ctx2d) {
      const off = ensureSharedGl()
      if (off) {
        // 仅按 64px 桶向上扩容，绝不在多卡间来回缩容重建 GPU 帧缓冲
        const bucketW = Math.ceil(pw / 64) * 64
        const bucketH = Math.ceil(ph / 64) * 64
        if (off.canvas.width < bucketW) off.canvas.width = bucketW
        if (off.canvas.height < bucketH) off.canvas.height = bucketH
        const vpY = off.canvas.height - ph
        drawSceneOnGlState(off, scene, stage.geom, pw, ph, vpY, timeSec)
        stage.ctx2d.save()
        stage.ctx2d.setTransform(1, 0, 0, 1, 0, 0)
        stage.ctx2d.clearRect(0, 0, pw, ph)
        stage.ctx2d.drawImage(off.canvas, 0, 0, pw, ph, 0, 0, pw, ph)
        stage.ctx2d.restore()
      } else {
        stage.ctx2d.save()
        stage.ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0)
        renderSceneCanvas2D(stage.ctx2d, scene, stage.geom, timeSec)
        stage.ctx2d.restore()
      }
    }
    stage.dirty = false
  }

  function pruneDisconnected() {
    for (const st of [...stages]) {
      if (!st.canvas || st.canvas.isConnected === false) {
        cleanupStage(st)
      }
    }
  }

  function cleanupStage(stage) {
    if (!stages.has(stage)) return
    if (stage.io) { try { stage.io.disconnect() } catch (e) {} }
    if (stage.ro) { try { stage.ro.disconnect() } catch (e) {} }
    if (stage.directGl) {
      disposeGlState(stage.directGl, true)
      stage.directGl = null
      directCount = Math.max(0, directCount - 1)
    }
    stage.ctx2d = null
    stage.mode = null
    stage.tessCache.clear()
    stages.delete(stage)
  }

  function needsLoop() {
    if (hidden) return false
    for (const st of stages) {
      if (st.visible && st.scene && st.scene.motion && isCanvasLive(st.canvas)) return true
    }
    return false
  }

  function frame(now) {
    rafId = 0
    pruneDisconnected()
    if (hidden || stages.size === 0) {
      publishPerf(null, true)
      return
    }
    let visibleStages = 0
    let totalPods = 0
    let anyDirty = false
    for (const st of stages) {
      if (!st.scene) continue
      const live = isCanvasLive(st.canvas)
      if (!live) {
        st.visible = false
        continue
      }
      if (!st.visible) continue
      visibleStages += 1
      totalPods += (st.scene.pods || []).length
      if (st.dirty) anyDirty = true
    }
    if (visibleStages === 0) {
      publishPerf(null, true)
      return
    }

    // 多卡/多 Bot 稳态环境光效在 120–240Hz 高刷屏上按 60fps 节流（dirty 交互依然 0 延迟首帧即绘），
    // 为宿主 Electron 聊天流式排版留出充足主线程与合成器余量。
    const heavy = visibleStages > 1 || totalPods >= 10
    if (!anyDirty && heavy && lastAmbientDraw > 0 && (now - lastAmbientDraw) < 15.2) {
      if (needsLoop()) rafId = requestAnimationFrame(frame)
      return
    }

    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now()
    const dt = Math.max(1, now - lastTick)
    lastTick = now
    lastAmbientDraw = now
    if (dt < 500) {
      deltaTimes.push(dt)
      if (deltaTimes.length > 30) deltaTimes.shift()
    }
    const timeSec = (now - startTime) * 0.001
    let drew = false
    for (const st of stages) {
      if (!st.visible || !st.scene) continue
      if (st.scene.motion || st.dirty) {
        renderOne(st, timeSec, visibleStages, totalPods)
        drew = true
      }
    }
    if (drew) {
      framesRendered += 1
      const elapsed = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0
      const loop = needsLoop()
      publishPerf(elapsed, !loop)
    }
    if (needsLoop()) {
      rafId = requestAnimationFrame(frame)
    }
  }

  function kick() {
    if (hidden || stages.size === 0) return
    if (!rafId && typeof requestAnimationFrame === 'function') {
      lastTick = typeof performance !== 'undefined' ? performance.now() : Date.now()
      rafId = requestAnimationFrame(frame)
    }
  }

  function requestRedrawAll() {
    for (const st of stages) st.dirty = true
    kick()
  }

  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('visibilitychange', () => {
      hidden = document.hidden === true
      if (hidden) {
        if (rafId && typeof cancelAnimationFrame === 'function') {
          cancelAnimationFrame(rafId)
          rafId = 0
        }
        publishPerf(null, true)
      } else {
        requestRedrawAll()
      }
    })
  }

  return {
    register(canvas) {
      const stage = {
        canvas,
        mode: null,
        directGl: null,
        ctx2d: null,
        scene: null,
        geom: null,
        tessCache: new Map(),
        visible: isCanvasLive(canvas),
        dirty: true,
        dpr: 1,
        io: null,
        ro: null,
      }
      const syncVis = (intersecting) => {
        const next = intersecting !== false && isCanvasLive(canvas)
        if (stage.visible !== next) {
          stage.visible = next
          if (next) {
            stage.dirty = true
            kick()
          } else if (!needsLoop() && rafId && typeof cancelAnimationFrame === 'function') {
            cancelAnimationFrame(rafId)
            rafId = 0
            publishPerf(null, true)
          }
        }
      }
      if (typeof IntersectionObserver !== 'undefined' && canvas) {
        try {
          stage.io = new IntersectionObserver((entries) => {
            const entry = entries && entries[0]
            if (!entry) return
            syncVis(entry.isIntersecting)
          })
          stage.io.observe(canvas)
        } catch (error) { /* 忽略不可用环境 */ }
      }
      if (typeof ResizeObserver !== 'undefined' && canvas) {
        try {
          stage.ro = new ResizeObserver(() => syncVis(true))
          stage.ro.observe(canvas)
        } catch (error) { /* 忽略不可用环境 */ }
      }
      stages.add(stage)
      return {
        update(scene) {
          stage.scene = scene
          stage.geom = buildStageGeometry(scene, stage.tessCache)
          stage.dirty = true
          if (isCanvasLive(canvas)) stage.visible = true
          kick()
        },
        destroy() {
          cleanupStage(stage)
          if (stages.size === 0 && rafId && typeof cancelAnimationFrame === 'function') {
            cancelAnimationFrame(rafId)
            rafId = 0
            publishPerf(null, true)
          }
        },
      }
    },
    getMode() {
      const ver = activeWebglVersion()
      return ver && !glBroken ? 'webgl' : 'canvas2d'
    },
  }
}

function getStageEngine() {
  if (!sharedEngine) sharedEngine = createSharedStageEngine()
  return sharedEngine
}


// Starboard · 星轨蜂巢视图（WebGL 加速 + 模型/Token 遥测 + 悬停聚焦）。
// 由 .build-client.cjs / .build-desktop.cjs 内联；不能有 import/export。
// 宿主只提供 React.createElement，所以整份视图用 h() 手写，不依赖 JSX。
//
//   关系  edgesOf       最后一条真实消息的 @ = 派活；synthetic = 等待 / 私聊委派
//   布局  layoutHive    主控居中，其余绕椭圆星轨；开启模型/Token 遥测时自动预留标签空间
//         layoutStrip   主控在左、团队在右一到两排（多任务同屏、纵向不够时）
//   布线  routeBeam     径向走直线；环上互连走外弧/内弧，避开舱体、名字与遥测徽章
//   渲染  HiveGlStage（WebGL / Canvas2D）+ 轻量 GPU 合成舱体 + 悬停聚焦浮卡

const HIVE_STATUS_TEXT = {
  working: '工作中',
  thinking: '思考中',
  waiting: '等回执',
  approval: '待确认',
  failed: '失败',
  idle: '待命',
  user: '你',
}

// DS Bot 原生 Bot 色 → 身份辉光（rgb 分量，WebGL 与 CSS 共用）
const HIVE_TINT = {
  deepseek: '124,141,255', blue: '99,179,255', violet: '192,140,255', orange: '255,179,107',
  green: '111,224,168', cyan: '111,216,232', magenta: '255,140,198', rose: '255,168,192',
  tangerine: '255,192,120', sky: '156,207,255', cobalt: '143,168,255', yellow: '255,215,107',
  red: '255,143,143', brown: '201,162,122', charcoal: '150,158,170', graphite: '138,144,153',
  gray: '182,191,204', black: '120,130,145', aurora: '120,240,220',
}

// 三档密度：单任务大舱体、双任务、三个及以上任务同屏
// beam = 主控到卫星之间「光束」的基准长度。线优先于图标：舞台不够宽时先缩舱体，光束只缩到 BEAM_FLOOR 为止。
const HIVE_MODES = {
  solo: { pod: 68, coord: 84, name: 38, padT: 18, padB: 22, padX: 40, beam: 72 },
  duo: { pod: 50, coord: 60, name: 34, padT: 12, padB: 16, padX: 32, beam: 52 },
  crowd: { pod: 42, coord: 50, name: 18, padT: 10, padB: 12, padX: 34, beam: 44 },
}
const BEAM_FLOOR = 34   // 再窄的面板也至少留这么长一截光束
const LABEL_MIN_READABLE = 46   // 名字块宽度低于这个值就只剩「DS…」这种残桩，不如整个收起（悬停可看）
const TELEMETRY_PILL_H = 26     // 模型 + Token 遥测胶囊额外高度（含间距与底边安全余量）

function naturalWidthOf(modeKey) {
  const M = HIVE_MODES[modeKey] || HIVE_MODES.duo
  return M.coord + 2 * M.pod + 2 * M.beam + 2 * M.padX
}

function densityOf(modeKey, W) {
  if (!W) return 1
  return Math.max(0.55, Math.min(1, (W - 8) / naturalWidthOf(modeKey)))
}

function chromeDensityOf(width) {
  if (!width) return 1
  return Math.max(0.7, Math.min(1, width / 460))
}

const HIVE_HEAD_H = 28
const HIVE_GAP = 12
const HIVE_PAD_X = 12
const HIVE_PAD_Y = 16

function singleTaskFills(naturalTotal, canvasHeight) {
  return naturalTotal <= canvasHeight - HIVE_PAD_Y + 1
}

function formatTokensShort(count) {
  if (typeof count !== 'number' || !Number.isFinite(count) || count < 0) return ''
  if (count === 0) return '0'
  const trim = (value) => {
    const text = value >= 100 ? value.toFixed(0) : value >= 10 ? value.toFixed(1) : value.toFixed(2)
    return text.includes('.') ? text.replace(/\.?0+$/, '') : text
  }
  const units = [[1e9, 'B'], [1e6, 'M'], [1e3, 'K']]
  for (const [size, unit] of units) {
    if (count >= size * 0.9995) return trim(count / size) + unit
  }
  return String(Math.round(count))
}

function formatElapsed(since) {
  const ts = typeof since === 'number' && Number.isFinite(since) ? since : (typeof since === 'string' ? Date.parse(since) : NaN)
  if (!Number.isFinite(ts)) return ''
  const sec = Math.max(0, Math.floor((Date.now() - ts) / 1000))
  if (sec < 60) return sec + 's'
  const min = Math.floor(sec / 60)
  if (min < 60) return min + 'm ' + (sec % 60) + 's'
  const hr = Math.floor(min / 60)
  return hr + 'h ' + (min % 60) + 'm'
}

function localModelInfo(bot, catalogMap, defaultModel) {
  if (!bot) return { name: '', short: '', ref: '', provider: '', engine: '' }
  if (bot.model && bot.modelShort) {
    return {
      name: bot.model,
      short: bot.modelShort,
      ref: bot.modelRef || '',
      provider: bot.providerName || '',
      engine: bot.engine || '',
    }
  }
  const rawRef = String(bot.modelRef || bot.model || bot.appliedModel || defaultModel || '').trim()
  const strip = (s) => {
    const idx = s.indexOf('/')
    return idx >= 0 ? s.slice(idx + 1) : s
  }
  const prov = (s) => {
    const idx = s.indexOf('/')
    return idx > 0 ? s.slice(0, idx) : ''
  }
  const entry = rawRef && catalogMap ? (catalogMap.get(rawRef) || catalogMap.get(strip(rawRef))) : null
  const engine = typeof bot.engine === 'string' ? bot.engine.trim() : ''
  const name = String((entry && entry.name) || strip(rawRef) || engine || '').trim()
  let short = strip(name)
  const dotIdx = short.indexOf(' · ')
  if (dotIdx >= 3) short = short.slice(0, dotIdx).trim()
  const trimmed = short.replace(/\s*\([^)]{2,36}\)\s*$/, '').trim()
  if (trimmed.length >= 4) short = trimmed
  return {
    name,
    short,
    ref: rawRef,
    provider: String((entry && entry.providerName) || prov(rawRef) || '').trim(),
    engine,
  }
}

function hiveStyleText() {
  return [
    '.dsb-root { position: relative; height: 100%; min-height: 0; display: flex; flex-direction: column; overflow: hidden;',
    '  font-family: var(--dsb-font); color: var(--dsb-text-1); -webkit-font-smoothing: antialiased;',
    '  background: radial-gradient(130% 80% at 50% -10%, var(--dsb-stage-2) 0%, var(--dsb-stage-1) 46%, var(--dsb-stage-0) 100%); }',
    '.dsb-root *, .dsb-root *::before, .dsb-root *::after { box-sizing: border-box; }',

    // ── HUD ──（--dsb-k = 面板密度：侧栏拖窄时外围 chrome 一起收紧）
    '.dsb-hud { position: relative; z-index: 2; flex: 0 0 auto; padding: calc(12px * var(--dsb-k, 1)) calc(14px * var(--dsb-k, 1)) calc(10px * var(--dsb-k, 1)); display: grid;',
    '  grid-template-columns: auto 1fr auto; column-gap: calc(10px * var(--dsb-k, 1)); row-gap: calc(8px * var(--dsb-k, 1)); align-items: center; }',
    '.dsb-hud__brand { width: calc(34px * var(--dsb-k, 1)); height: calc(34px * var(--dsb-k, 1)); border-radius: calc(11px * var(--dsb-k, 1)); display: grid; place-items: center; color: #fff;',
    '  background: linear-gradient(140deg, #6f80ff 0%, #4d6bfe 45%, #2f49d8 100%);',
    '  box-shadow: 0 0 0 1px rgba(255,255,255,.14) inset, 0 8px 22px -8px rgba(77,107,254,.9); }',
    '.dsb-hud__title { display: flex; align-items: center; gap: calc(8px * var(--dsb-k, 1)); font-size: max(12px, calc(15px * var(--dsb-k, 1))); font-weight: 700; letter-spacing: .01em; }',
    '.dsb-hud__live { width: 7px; height: 7px; border-radius: 50%; background: var(--dsb-ok);',
    '  box-shadow: 0 0 0 3px rgba(43,217,138,.18); animation: dsb-pulse 2.4s ease-in-out infinite; }',
    '.dsb-hud__live[data-stale="true"] { background: var(--dsb-wait); box-shadow: 0 0 0 3px rgba(242,184,75,.18); animation: none; }',
    '.dsb-hud__sub { margin-top: 2px; font-size: max(10px, calc(11.5px * var(--dsb-k, 1))); line-height: 1.35; color: var(--dsb-text-3); display: flex; flex-wrap: wrap; row-gap: 3px; column-gap: 5px; align-items: center; font-variant-numeric: tabular-nums; }',
    '.dsb-hud__sub > span { white-space: nowrap; }',
    '.dsb-hud__sub b { font-family: var(--dsb-mono); font-weight: 600; color: var(--dsb-text-2); }',
    '.dsb-hud__sub .dsb-amber { color: var(--dsb-wait); }',
    '.dsb-hud__sub .dsb-tok-sum { color: var(--dsb-pill-tok); }',
    '.dsb-hud__tok { padding: 0.5px 6px; border-radius: 99px; background: var(--dsb-pill-bg); border: 1px solid var(--dsb-pill-border); font-size: max(10px, calc(10.5px * var(--dsb-k, 1))); color: var(--dsb-text-2); }',
    '.dsb-hud__actions { display: flex; gap: calc(6px * var(--dsb-k, 1)); }',
    '.dsb-hud__btn { width: calc(30px * var(--dsb-k, 1)); height: calc(30px * var(--dsb-k, 1)); border-radius: calc(9px * var(--dsb-k, 1)); border: 1px solid var(--dsb-hair); padding: 0;',
    '  background: var(--dsb-card); color: var(--dsb-text-2); display: grid; place-items: center; cursor: pointer;',
    '  transition: background-color .15s ease, border-color .15s ease, color .15s ease, transform .15s ease; }',
    '.dsb-hud__btn:hover { color: var(--dsb-text-1); border-color: var(--dsb-card-border); }',
    '.dsb-hud__btn:active { transform: translateY(1px); }',
    '.dsb-hud__btn[data-active="true"] { color: var(--dsb-accent-2); border-color: rgba(124,141,255,.45); background: rgba(77,107,254,.14); }',
    '.dsb-hud__btn:focus-visible, .dsb-tab:focus-visible, .dsb-retry:focus-visible, .dsb-dock__item:focus-visible { outline: 2px solid var(--dsb-accent-2); outline-offset: 2px; }',
    '.dsb-hud__meter { grid-column: 1 / -1; height: 4px; border-radius: 99px; display: flex; gap: 3px; }',
    '.dsb-hud__meter i { display: block; height: 100%; border-radius: 99px; transition: flex-grow .25s ease; }',
    '.dsb-hud__meter .dsb-m-work { background: linear-gradient(90deg, var(--dsb-accent), var(--dsb-cyan)); }',
    '.dsb-hud__meter .dsb-m-wait { background: var(--dsb-wait); }',
    '.dsb-hud__meter .dsb-m-idle { background: var(--dsb-orbit); }',

    // ── 任务页签 ──
    '.dsb-tabs { position: relative; z-index: 2; flex: 0 0 auto; display: flex; gap: calc(6px * var(--dsb-k, 1)); padding: 0 calc(14px * var(--dsb-k, 1)) calc(10px * var(--dsb-k, 1)); overflow-x: auto; scrollbar-width: none; }',
    '.dsb-tabs::-webkit-scrollbar { display: none; }',
    '.dsb-tab { flex: 0 0 auto; height: calc(26px * var(--dsb-k, 1)); padding: 0 calc(11px * var(--dsb-k, 1)) 0 calc(9px * var(--dsb-k, 1)); border-radius: 99px; display: inline-flex; align-items: center; gap: calc(6px * var(--dsb-k, 1));',
    '  font: inherit; font-size: max(10.5px, calc(11.5px * var(--dsb-k, 1))); font-weight: 600; color: var(--dsb-text-2); background: var(--dsb-card);',
    '  border: 1px solid var(--dsb-hair); white-space: nowrap; cursor: pointer;',
    '  transition: background-color .15s ease, border-color .15s ease, color .15s ease; }',
    '.dsb-tab i { width: 6px; height: 6px; border-radius: 50%; background: rgb(var(--dsb-tint, 124,141,255)); }',
    '.dsb-tab:hover { color: var(--dsb-text-1); }',
    '.dsb-tab[aria-pressed="true"] { color: var(--dsb-text-1); background: rgba(77,107,254,.16); border-color: rgba(124,141,255,.5); }',

    // ── 画布与任务卡（contain 隔离重排，消除全页联动） ──
    '.dsb-canvas { position: relative; z-index: 1; flex: 1 1 auto; min-height: 0; overflow-x: hidden; overflow-y: auto;',
    '  padding: 2px 12px 14px; display: grid; grid-template-columns: 1fr; grid-auto-rows: max-content; gap: 12px;',
    '  align-content: start; align-items: stretch; scrollbar-width: thin; scrollbar-color: var(--dsb-scroll) transparent; }',
    '.dsb-canvas[data-cols="2"] { grid-template-columns: 1fr 1fr; }',
    '.dsb-canvas[data-empty="true"] { align-content: center; }',
    '.dsb-canvas[data-center="true"] { align-content: center; }',
    '.dsb-canvas[data-fill="true"] { grid-auto-rows: minmax(0, 1fr); }',
    '.dsb-canvas::-webkit-scrollbar { width: 6px; }',
    '.dsb-canvas::-webkit-scrollbar-thumb { background: var(--dsb-scroll); border-radius: 99px; }',
    '.dsb-canvas::-webkit-scrollbar-track { background: transparent; }',
    '.dsb-task { position: relative; contain: layout style; display: flex; flex-direction: column; border-radius: calc(18px * var(--dsb-k, 1)); border: 1px solid var(--dsb-card-border);',
    '  background: var(--dsb-card); box-shadow: var(--dsb-shadow-card), inset 0 1px 0 var(--dsb-card-hi); overflow: hidden; }',
    '.dsb-task__head { position: relative; z-index: 2; display: flex; align-items: center; gap: calc(8px * var(--dsb-k, 1)); padding: calc(10px * var(--dsb-k, 1)) calc(12px * var(--dsb-k, 1)) 0; height: 28px; flex: 0 0 auto; }',
    '.dsb-task__dot { width: 8px; height: 8px; border-radius: 50%; flex: 0 0 auto; background: rgb(var(--dsb-card-tint, 124,141,255));',
    '  box-shadow: 0 0 8px rgba(var(--dsb-card-tint, 124,141,255), .75); }',
    '.dsb-task__name { font-size: max(11px, calc(12.5px * var(--dsb-k, 1))); font-weight: 700; letter-spacing: .01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }',
    '.dsb-task__name--link { padding: 0; border: 0; background: none; color: inherit; font-family: inherit; text-align: left; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; max-width: 100%; border-radius: 4px; transition: color .14s ease; }',
    '.dsb-task__name--link:hover { color: var(--dsb-accent-2); }',
    '.dsb-task__name--link:focus-visible { outline: 2px solid var(--dsb-accent-2); outline-offset: 2px; }',
    '.dsb-task__name-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }',
    '.dsb-task__jump { font-size: 10px; opacity: 0; flex: 0 0 auto; transition: opacity .14s ease; }',
    '.dsb-task__name--link:hover .dsb-task__jump, .dsb-task__name--link:focus-visible .dsb-task__jump { opacity: .82; }',
    '.dsb-task__legend { display: inline-flex; align-items: center; gap: 8px; margin-left: 6px; font-size: 10px; color: var(--dsb-text-3); flex: 0 0 auto; }',
    '.dsb-task__legend span { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }',
    '.dsb-task__legend i { display: inline-block; width: 12px; height: 2px; border-radius: 99px; }',
    '.dsb-task__legend .dsb-leg-cur { background: linear-gradient(90deg, var(--dsb-accent), var(--dsb-cyan)); }',
    '.dsb-task__legend .dsb-leg-wait { background: repeating-linear-gradient(90deg, var(--dsb-wait) 0 4px, transparent 4px 7px); }',
    '.dsb-task__stats { margin-left: auto; font-size: max(10px, calc(11px * var(--dsb-k, 1))); color: var(--dsb-text-3); display: flex; gap: 6px; align-items: center; white-space: nowrap; flex: 0 0 auto; font-variant-numeric: tabular-nums; }',
    '.dsb-task__stats b { font-family: var(--dsb-mono); font-weight: 600; color: var(--dsb-text-2); }',
    '.dsb-task__stats .dsb-amber { color: var(--dsb-wait); }',
    '.dsb-stage { position: relative; flex: 1 1 auto; min-height: 0; }',
    '.dsb-gl-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; pointer-events: none; z-index: 0; }',
    '.dsb-beams { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; z-index: 0; }',
    '.dsb-orbit { fill: none; stroke: var(--dsb-orbit); stroke-width: 1; stroke-dasharray: 2 7; stroke-linecap: round; }',

    // ── 角色舱（纯 GPU transform 合成，去掉动画元素上的 drop-shadow 滤波） ──
    '.dsb-pod { position: absolute; z-index: 1; width: 0; height: 0; margin: 0; padding: 0; border: 0; background: none;',
    '  font: inherit; color: inherit; text-align: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent;',
    '  transition: opacity .16s ease; }',
    '.dsb-pod--dimmed { opacity: .38; }',
    '.dsb-pod--focused { z-index: 4; }',
    '.dsb-pod--static { cursor: default; }',
    '.dsb-pod:focus { outline: none; }',
    '.dsb-pod:focus-visible .dsb-pod__body { box-shadow: 0 0 0 2px var(--dsb-accent-2), var(--dsb-pod-shadow); transform: scale(1.06); }',
    '.dsb-pod:hover .dsb-pod__body { transform: scale(1.06); }',
    '.dsb-pod--static:hover .dsb-pod__body { transform: none; }',
    // SVG 降级时仍保留光晕类定义（WebGL 激活时由 GPU 统一绘制，不创建 DOM 节点）
    '.dsb-pod__glow { position: absolute; top: calc(var(--dsb-pod) / -2 - 10px); left: calc(var(--dsb-pod) / -2 - 10px);',
    '  width: calc(var(--dsb-pod) + 20px); height: calc(var(--dsb-pod) + 20px); border-radius: 50%; pointer-events: none;',
    '  background: radial-gradient(circle, rgba(var(--dsb-tint), .34) 0%, rgba(var(--dsb-tint), .10) 44%, transparent 70%); }',
    '.dsb-pod__body { position: absolute; top: calc(var(--dsb-pod) / -2); left: calc(var(--dsb-pod) / -2); width: var(--dsb-pod); height: var(--dsb-pod);',
    '  contain: layout style; border-radius: 50%; display: grid; place-items: center; background: var(--dsb-pod-bg); box-shadow: var(--dsb-pod-shadow);',
    '  transition: transform .16s ease, box-shadow .16s ease; }',
    '.dsb-pod__body::after { content: ""; position: absolute; inset: 0; border-radius: 50%; border: 1px solid var(--dsb-pod-ring); pointer-events: none; }',
    '.dsb-pod[data-current="true"] .dsb-pod__body::after { border-color: var(--dsb-accent-2); box-shadow: inset 0 0 0 1px rgba(139,155,255,.35); }',
    '.dsb-pod__badge { position: absolute; top: -2px; right: -2px; z-index: 3; width: 16px; height: 16px; border-radius: 50%; display: grid; place-items: center;',
    '  font-size: 10px; font-weight: 800; line-height: 1; color: #fff; border: 1.5px solid var(--dsb-stage-1); box-shadow: 0 2px 6px rgba(0,0,0,.35); pointer-events: none; }',
    '.dsb-pod__badge--approval { background: #e8960c; }',
    '.dsb-pod__badge--failed { background: #e03344; }',
    '.dsb-pod__char { position: relative; display: grid; place-items: center;',
    '  animation: dsb-ava-work 2.6s ease-in-out infinite; animation-delay: var(--dsb-ava-delay, 0s); }',
    '.dsb-pod--thinking .dsb-pod__char { animation: dsb-ava-think 3.4s ease-in-out infinite; }',
    '.dsb-pod--waiting .dsb-pod__char { animation: dsb-ava-breathe 2.4s ease-in-out infinite; }',
    '.dsb-pod--approval .dsb-pod__char { animation: dsb-ava-breathe 2.0s ease-in-out infinite; }',
    '.dsb-pod--failed .dsb-pod__char { animation: dsb-ava-shake 6s ease-in-out infinite; }',
    '.dsb-pod--idle .dsb-pod__char { animation: none; }',
    '.dsb-pod--user .dsb-pod__char { animation: none; }',
    // 多 Bot 密集视图下停掉每个 SVG 角色的持续 CSS 动画（动态全部交由 WebGL GPU 环与彗尾光束承担，零多合成层抖动）
    '.dsb-task[data-dense="true"] .dsb-pod__char { animation: none !important; }',
    '.dsb-pod__char img { width: 100%; height: 100%; border-radius: 50%; object-fit: cover; display: block; }',
    '.dsb-pod__user { display: grid; place-items: center; color: var(--dsb-text-2); }',
    '.dsb-pod__letter { font-size: 12px; font-weight: 700; color: var(--dsb-text-2); }',
    '.dsb-pod__ring { position: absolute; inset: -5px; width: calc(100% + 10px); height: calc(100% + 10px); pointer-events: none; overflow: visible; }',
    '.dsb-pod__ring circle { fill: none; stroke-width: 2; }',
    '.dsb-pod__ring .dsb-halo, .dsb-pod__ring .dsb-tick { opacity: 0; }',
    '.dsb-pod__ring .dsb-gold { stroke: #f2c96b; stroke-width: 1.3; opacity: .9; }',
    '.dsb-pod--working .dsb-pod__ring .dsb-arc { stroke: var(--dsb-accent-2); stroke-linecap: round; stroke-dasharray: 34 96; transform-origin: 50% 50%; animation: dsb-spin 2.6s linear infinite; }',
    '.dsb-pod--thinking .dsb-pod__ring .dsb-arc { stroke: var(--dsb-cyan); stroke-linecap: round; stroke-dasharray: 12 20; transform-origin: 50% 50%; animation: dsb-spin 3.4s linear infinite; }',
    '.dsb-pod--waiting .dsb-pod__ring .dsb-arc { stroke: var(--dsb-wait); stroke-linecap: round; stroke-dasharray: 5 7; transform-origin: 50% 50%; animation: dsb-breathe 2.2s ease-in-out infinite; }',
    '.dsb-pod--approval .dsb-pod__ring .dsb-arc { stroke: var(--dsb-wait); stroke-linecap: round; stroke-dasharray: 96 0; transform-origin: 50% 50%; animation: dsb-breathe 1.8s ease-in-out infinite; }',
    '.dsb-pod--failed .dsb-pod__ring .dsb-arc { stroke: var(--dsb-fail); stroke-linecap: round; stroke-dasharray: 96 0; }',
    '.dsb-pod--idle .dsb-pod__ring .dsb-arc { stroke: var(--dsb-orbit); stroke-linecap: round; stroke-dasharray: 4 6; animation: none; }',
    '.dsb-pod--user .dsb-pod__ring .dsb-arc { stroke: var(--dsb-text-3); stroke-linecap: round; stroke-dasharray: 2 6; }',
    '.dsb-pod__pulse { position: absolute; top: calc(var(--dsb-pod) / -2 - 5px); left: calc(var(--dsb-pod) / -2 - 5px);',
    '  width: calc(var(--dsb-pod) + 10px); height: calc(var(--dsb-pod) + 10px); border-radius: 50%; border: 1.5px solid var(--dsb-wait);',
    '  opacity: 0; animation: dsb-ripple 2.2s ease-out infinite; pointer-events: none; }',

    // ── 标签与模型/Token 遥测胶囊 ──
    '.dsb-pod__label { position: absolute; left: 0; top: calc(var(--dsb-pod) / 2 + 7px); transform: translateX(calc(-50% + var(--dsb-shift, 0px)));',
    '  display: flex; flex-direction: column; align-items: center; pointer-events: none; width: var(--dsb-label-w, max-content); }',
    '.dsb-pod--up .dsb-pod__label { top: auto; bottom: calc(var(--dsb-pod) / 2 + 7px); }',
    '.dsb-pod__name { font-size: 12px; font-weight: 650; line-height: 1.15; text-align: center; max-width: var(--dsb-name-max, 112px); overflow: hidden;',
    '  text-shadow: var(--dsb-name-shadow); white-space: nowrap; display: inline-flex; align-items: center; justify-content: center; gap: 5px; width: 100%; }',
    '.dsb-pod__name > span:last-child { min-width: 0; overflow: hidden; text-overflow: ellipsis; }',
    '.dsb-pod--coord .dsb-pod__name { max-width: 156px; }',
    '.dsb-pod__meta { margin-top: 2px; font-size: 10.5px; line-height: 1.1; color: var(--dsb-text-3); display: flex; align-items: center; gap: 4px; white-space: nowrap; }',
    '.dsb-pod__meta i { width: 5px; height: 5px; border-radius: 50%; background: currentColor; }',
    '.dsb-pod--working .dsb-pod__meta { color: var(--dsb-accent-2); }',
    '.dsb-pod--thinking .dsb-pod__meta { color: var(--dsb-cyan); }',
    '.dsb-pod--waiting .dsb-pod__meta { color: var(--dsb-wait); }',
    '.dsb-pod--approval .dsb-pod__meta { color: var(--dsb-wait); font-weight: 600; }',
    '.dsb-pod--failed .dsb-pod__meta { color: var(--dsb-fail); }',
    '.dsb-pod--idle .dsb-pod__meta { color: var(--dsb-text-3); }',
    '.dsb-pod__telemetry { margin-top: 3px; display: inline-flex; align-items: center; gap: 4px; max-width: var(--dsb-tel-max, 146px);',
    '  padding: 1.5px 6px; border-radius: 99px; background: var(--dsb-pill-bg); border: 1px solid var(--dsb-pill-border);',
    '  font-family: var(--dsb-mono); font-size: 10px; line-height: 1.25; white-space: nowrap; font-variant-numeric: tabular-nums; }',
    '.dsb-pod__model { min-width: 0; overflow: hidden; text-overflow: ellipsis; color: var(--dsb-pill-model); font-weight: 550; }',
    '.dsb-pod__tokens { flex: 0 0 auto; color: var(--dsb-pill-tok); font-weight: 650; }',
    '.dsb-pod__model + .dsb-pod__tokens { padding-left: 4px; border-left: 1px solid var(--dsb-hair); }',
    '.dsb-pod__crown { flex: 0 0 auto; height: 13px; padding: 0 5px; border-radius: 99px;',
    '  font-size: 9px; font-weight: 700; letter-spacing: .04em; display: inline-flex; align-items: center; color: #0b1020; white-space: nowrap;',
    '  text-shadow: none; background: linear-gradient(180deg, #ffe9a8, #f2b84b); box-shadow: 0 3px 8px -4px rgba(242,184,75,.8); }',
    '.dsb-pod--user .dsb-pod__name { color: var(--dsb-text-2); }',
    '.dsb-pod--user .dsb-pod__body { background: radial-gradient(circle at 50% 28%, rgba(255,255,255,.12), rgba(255,255,255,.03) 70%); }',

    '.dsb-task[data-mode="crowd"] .dsb-pod__label { top: calc(var(--dsb-pod) / 2 + 5px); }',
    '.dsb-task[data-mode="crowd"] .dsb-pod--up .dsb-pod__label { top: auto; bottom: calc(var(--dsb-pod) / 2 + 5px); }',
    '.dsb-task[data-mode="crowd"] .dsb-pod__name { font-size: 11px; }',
    '.dsb-task[data-mode="crowd"] .dsb-pod__meta { display: none; }',
    '.dsb-task[data-mode="crowd"] .dsb-pod__crown { height: 12px; font-size: 8.5px; padding: 0 4px; }',

    '.dsb-task[data-mode="strip"] .dsb-pod__label { top: calc(var(--dsb-pod) / 2 + 5px); }',
    '.dsb-task[data-mode="strip"] .dsb-pod--up .dsb-pod__label { top: auto; bottom: calc(var(--dsb-pod) / 2 + 5px); }',
    '.dsb-task[data-mode="strip"] .dsb-pod__meta { display: none; }',
    '.dsb-task[data-mode="strip"] .dsb-pod__name { font-size: 11px; }',
    '.dsb-task[data-mode="strip"] .dsb-pod__name > span:last-child { display: inline-block; max-width: var(--dsb-name-max, 74px); overflow: hidden; text-overflow: ellipsis; vertical-align: bottom; }',
    '.dsb-root .dsb-pod__name > span:last-child { max-width: var(--dsb-name-max, 112px); }',
    '.dsb-task[data-mode="strip"] .dsb-pod__crown { height: 12px; font-size: 8.5px; padding: 0 4px; }',

    // ── 悬停/聚焦详情浮卡（舞台内自适应象限定位，contain 隔离重排，绝不遮挡点击） ──
    '.dsb-inspector { position: absolute; z-index: 20; contain: layout style paint; width: 214px; max-width: calc(100% - 16px); padding: 9px 11px; border-radius: 12px;',
    '  background: var(--dsb-tip-bg); border: 1px solid var(--dsb-tip-border); box-shadow: var(--dsb-tip-shadow);',
    '  pointer-events: none; font-size: 11px; line-height: 1.45; color: var(--dsb-text-1); }',
    '.dsb-inspector__head { display: flex; align-items: center; gap: 6px; margin-bottom: 5px; }',
    '.dsb-inspector__name { font-weight: 700; font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }',
    '.dsb-inspector__badge { margin-left: auto; flex: 0 0 auto; padding: 1px 6px; border-radius: 99px; font-size: 10px; font-weight: 600; background: var(--dsb-card-hi); color: var(--dsb-text-2); }',
    '.dsb-inspector__badge[data-status="working"] { color: var(--dsb-accent-2); background: rgba(77,107,254,.16); }',
    '.dsb-inspector__badge[data-status="thinking"] { color: var(--dsb-cyan); background: rgba(98,214,255,.15); }',
    '.dsb-inspector__badge[data-status="waiting"] { color: var(--dsb-wait); background: rgba(242,184,75,.16); }',
    '.dsb-inspector__badge[data-status="approval"] { color: var(--dsb-wait); background: rgba(255,184,48,.20); }',
    '.dsb-inspector__badge[data-status="failed"] { color: var(--dsb-fail); background: rgba(255,107,114,.16); }',
    '.dsb-inspector__row { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-top: 3px; font-size: 10.5px; color: var(--dsb-text-2); font-variant-numeric: tabular-nums; }',
    '.dsb-inspector__k { color: var(--dsb-text-3); flex: 0 0 auto; }',
    '.dsb-inspector__v { font-family: var(--dsb-mono); color: var(--dsb-text-1); text-align: right; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }',
    '.dsb-inspector__v--tok { color: var(--dsb-pill-tok); font-weight: 650; }',
    '.dsb-inspector__rel { margin-top: 5px; padding-top: 5px; border-top: 1px solid var(--dsb-hair); font-size: 10.5px; color: var(--dsb-text-2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
    '.dsb-inspector__hint { margin-top: 5px; font-size: 10px; color: var(--dsb-text-3); display: flex; justify-content: space-between; align-items: center; }',

    // ── 待机坞（去掉昂贵 backdrop-filter，改为轻盈单层呼吸） ──
    '.dsb-dock { position: relative; z-index: 2; contain: layout style; flex: 0 0 auto; margin: 0 calc(12px * var(--dsb-k, 1)) calc(12px * var(--dsb-k, 1)); padding: calc(8px * var(--dsb-k, 1)) calc(10px * var(--dsb-k, 1)) calc(9px * var(--dsb-k, 1)); border-radius: calc(14px * var(--dsb-k, 1));',
    '  background: var(--dsb-dock); border: 1px solid var(--dsb-hair); box-shadow: inset 0 1px 0 var(--dsb-card-hi); }',
    '.dsb-dock__head { display: flex; align-items: center; gap: 6px; min-height: 16px; font-size: max(10px, calc(10.5px * var(--dsb-k, 1))); font-weight: 650; color: var(--dsb-text-3); letter-spacing: .04em; min-width: 0; }',
    '.dsb-dock__head b { font-family: var(--dsb-mono); color: var(--dsb-text-2); }',
    '.dsb-dock__probe { margin-left: auto; font-family: var(--dsb-mono); font-weight: 500; letter-spacing: 0; color: var(--dsb-text-2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-variant-numeric: tabular-nums; }',
    '.dsb-dock__probe .dsb-tok-sum { color: var(--dsb-pill-tok); font-weight: 650; }',
    '.dsb-dock__row { margin-top: calc(7px * var(--dsb-k, 1)); display: flex; gap: calc(7px * var(--dsb-k, 1)); flex-wrap: wrap; }',
    '.dsb-dock__item { position: relative; width: calc(30px * var(--dsb-k, 1)); height: calc(30px * var(--dsb-k, 1)); padding: 0; border: 0; border-radius: 50%; display: grid; place-items: center;',
    '  background: var(--dsb-pod-bg); box-shadow: inset 0 1px 0 rgba(255,255,255,.10), 0 0 0 1px var(--dsb-pod-ring); opacity: .78; cursor: pointer;',
    '  transition: opacity .15s ease, transform .15s ease; }',
    '.dsb-dock__item--current { opacity: 1; box-shadow: inset 0 1px 0 rgba(255,255,255,.14), 0 0 0 1.5px var(--dsb-accent-2); }',
    '.dsb-dock__item:hover, .dsb-dock__item:focus-visible { opacity: 1; transform: translateY(-1.5px) scale(1.06); }',
    '.dsb-dock__glyph { display: grid; place-items: center; width: calc(20px * var(--dsb-k, 1)); height: calc(20px * var(--dsb-k, 1)); flex: 0 0 auto; }',
    '.dsb-dock__glyph > svg { display: block; width: calc(18px * var(--dsb-k, 1)); height: calc(18px * var(--dsb-k, 1)); flex: 0 0 auto; }',
    '.dsb-dock__letter { font-size: 11px; font-weight: 700; color: var(--dsb-text-2); }',

    // ── 空状态 ──
    '.dsb-empty { grid-column: 1 / -1; position: relative; display: grid; place-items: center; text-align: center; padding: 40px 20px; min-height: 260px; }',
    '.dsb-empty__orbit { position: absolute; width: 220px; height: 220px; border-radius: 50%; border: 1px dashed var(--dsb-orbit); animation: dsb-spin 40s linear infinite; }',
    '.dsb-empty__orbit::after { content: ""; position: absolute; top: -4px; left: 50%; width: 8px; height: 8px; border-radius: 50%;',
    '  background: var(--dsb-accent-2); box-shadow: 0 0 12px var(--dsb-accent-2); }',
    '.dsb-empty__core { position: relative; margin: 0 auto; width: 54px; height: 54px; border-radius: 50%; background: var(--dsb-pod-bg);',
    '  box-shadow: var(--dsb-pod-shadow); display: grid; place-items: center; color: var(--dsb-text-3); }',
    '.dsb-empty__title { position: relative; margin-top: 16px; font-size: 13.5px; font-weight: 650; color: var(--dsb-text-2); }',
    '.dsb-empty__sub { position: relative; margin-top: 6px; font-size: 11.5px; color: var(--dsb-text-3); }',

    // ── 局部提示 / 骨架 / 错误 ──
    '.dsb-banner { position: relative; z-index: 2; flex: 0 0 auto; display: flex; align-items: center; gap: 6px; margin: 0 calc(12px * var(--dsb-k, 1)) calc(8px * var(--dsb-k, 1)); padding: 6px 10px;',
    '  border-radius: 10px; border: 1px solid rgba(242,184,75,.28); background: rgba(242,184,75,.10); color: var(--dsb-wait); font-size: 11px; }',
    '.dsb-skeleton { position: relative; z-index: 1; flex: 1 1 auto; min-height: 0; padding: 16px; display: flex; flex-direction: column; gap: 12px; }',
    '.dsb-skeleton__row, .dsb-skeleton__dot { background: linear-gradient(100deg, var(--dsb-card) 20%, var(--dsb-card-hi) 45%, var(--dsb-card) 70%);',
    '  background-size: 220% 100%; animation: dsb-skeleton-flow 1.4s ease-in-out infinite; border-radius: 10px; }',
    '.dsb-skeleton__stage { position: relative; flex: 1 1 auto; min-height: 180px; }',
    '.dsb-skeleton__dot { position: absolute; border-radius: 50%; }',
    '.dsb-error { position: relative; z-index: 1; flex: 1 1 auto; min-height: 0; display: grid; place-items: center; padding: 24px; }',
    '.dsb-error__box { max-width: 280px; text-align: center; }',
    '.dsb-error__icon { display: flex; justify-content: center; color: var(--dsb-fail); margin-bottom: 12px; }',
    '.dsb-error__title { font-size: 12.5px; font-weight: 650; margin-bottom: 4px; }',
    '.dsb-error__msg { font-size: 11px; line-height: 1.7; color: var(--dsb-text-2); font-family: var(--dsb-mono); word-break: break-word; }',
    '.dsb-retry { margin-top: 16px; display: inline-flex; align-items: center; gap: 8px; padding: 8px 12px; border-radius: 10px;',
    '  border: 1px solid var(--dsb-card-border); background: var(--dsb-card); color: var(--dsb-text-1); font: inherit; font-size: 11px; cursor: pointer; }',
    '.dsb-retry:hover { border-color: var(--dsb-accent-2); }',

    '@keyframes dsb-pulse { 0%,100% { opacity: 1 } 50% { opacity: .45 } }',
    '@keyframes dsb-spin { to { transform: rotate(360deg) } }',
    '@keyframes dsb-breathe { 0%,100% { opacity: 1 } 50% { opacity: .45 } }',
    '@keyframes dsb-ripple { 0% { transform: scale(1); opacity: .55 } 100% { transform: scale(1.34); opacity: 0 } }',
    '@keyframes dsb-dock-breathe { 0%,100% { opacity: .66 } 50% { opacity: .88 } }',
    '@keyframes dsb-skeleton-flow { from { background-position: 120% 0 } to { background-position: -120% 0 } }',
    '@keyframes dsb-eye-blink { 0%,90%,100% { transform: scaleY(1) } 95% { transform: scaleY(.08) } }',
    '.dsb-root .dsb-pod:hover .dsb-eye-blink, .dsb-root .dsb-pod:focus-visible .dsb-eye-blink { transform-box: fill-box; transform-origin: center; animation: dsb-eye-blink 2.2s ease-in-out infinite; }',
    '@keyframes dsb-ava-work { 0%,100% { transform: translateY(0) rotate(0deg) } 30% { transform: translateY(-1.5px) rotate(-2.2deg) } 65% { transform: translateY(-.5px) rotate(1.8deg) } }',
    '@keyframes dsb-ava-think { 0%,100% { transform: rotate(-4.5deg) translateY(0) } 50% { transform: rotate(4.5deg) translateY(-1px) } }',
    '@keyframes dsb-ava-breathe { 0%,100% { transform: scale(1) } 50% { transform: scale(1.06) } }',
    '@keyframes dsb-ava-shake { 0%,84%,100% { transform: translateX(0) } 88% { transform: translateX(-2px) } 92% { transform: translateX(2px) } 96% { transform: translateX(-1px) } }',
    '@keyframes dsb-ava-idle { 0%,100% { transform: scale(1) } 50% { transform: scale(1.05) } }',

    '.dsb-motion-off .dsb-pod__ring .dsb-arc, .dsb-motion-off .dsb-pod__pulse, .dsb-motion-off .dsb-hud__live,',
    '.dsb-motion-off .dsb-dock__item, .dsb-motion-off .dsb-empty__orbit, .dsb-motion-off .dsb-skeleton__row,',
    '.dsb-motion-off .dsb-skeleton__dot, .dsb-motion-off .dsb-eye-blink,',
    '.dsb-motion-off .dsb-pod__char, .dsb-motion-off .dsb-dock__glyph { animation: none !important; }',
    '.dsb-motion-off .dsb-skeleton__row, .dsb-motion-off .dsb-skeleton__dot { background: var(--dsb-card); }',
    '@media (prefers-reduced-motion: reduce) {',
    '  .dsb-root .dsb-pod__ring .dsb-arc, .dsb-root .dsb-pod__pulse, .dsb-root .dsb-hud__live, .dsb-root .dsb-dock__item,',
    '  .dsb-root .dsb-empty__orbit, .dsb-root .dsb-skeleton__row, .dsb-root .dsb-skeleton__dot, .dsb-root .dsb-eye-blink,',
    '  .dsb-root .dsb-pod__char, .dsb-root .dsb-dock__glyph { animation: none !important; }',
    '  .dsb-root .dsb-skeleton__row, .dsb-root .dsb-skeleton__dot { background: var(--dsb-card); }',
    '}',
  ].join('\n')
}

function createBoardView(React) {
  const h = React.createElement
  const Fragment = React.Fragment
  const { useState, useLayoutEffect, useMemo, useRef, useEffect } = React
  const memo = typeof React.memo === 'function' ? React.memo : (comp) => comp

  let fallbackInstance = 0
  function useInstanceId() {
    if (typeof React.useId === 'function') return React.useId().replace(/[^a-zA-Z0-9]/g, '')
    const slot = useRef(null)
    if (slot.current === null) slot.current = 'i' + (++fallbackInstance)
    return slot.current
  }

  const tintOf = (color) => HIVE_TINT[color] || '124,141,255'

  // ── 关系：最后一条真实消息的 @ = 派活；synthetic.wait = 等待；synthetic.delegation = 私聊派活 ──
  function edgesOf(group) {
    const byName = {}
    for (const node of group.nodes) byName[node.name] = node
    const out = []
    const seen = {}
    const synthetic = group.messages.filter((m) => m.synthetic)
    for (const m of synthetic) {
      const target = byName[(m.to || [])[0]]
      if (!target || !m.botId) continue
      const key = m.botId + '>' + target.id
      if (seen[key]) continue
      seen[key] = 1
      out.push({ from: m.botId, to: target.id, kind: m.relation === 'delegation' ? 'cur' : 'wait' })
    }
    const real = group.messages.filter((m) => !m.synthetic)
    const last = real[real.length - 1]
    if (last) {
      const fromId = last.botId || (last.who === 'User' ? '__user__' : '')
      for (const name of last.to || []) {
        const target = byName[name]
        if (!target || !fromId || target.id === fromId) continue
        const key = fromId + '>' + target.id
        if (seen[key]) continue
        seen[key] = 1
        out.push({ from: fromId, to: target.id, kind: 'cur' })
      }
    }
    return out
  }

  // ── 布局：主控居中，其余绕椭圆星轨 ──
  function anglesFor(n) {
    if (n <= 0) return []
    if (n === 1) return [0]
    if (n === 2) return [180, 0]
    const out = []
    for (let i = 0; i < n; i++) out.push(-90 + (i * 360) / n)
    return out
  }

  function evenAngles(rx, ry, n) {
    if (n < 3) return anglesFor(n)
    const STEPS = 360
    const cum = [0]
    let px = rx * Math.cos(-Math.PI / 2)
    let py = ry * Math.sin(-Math.PI / 2)
    for (let i = 1; i <= STEPS; i++) {
      const a = -Math.PI / 2 + (i / STEPS) * 2 * Math.PI
      const x = rx * Math.cos(a)
      const y = ry * Math.sin(a)
      cum.push(cum[i - 1] + Math.hypot(x - px, y - py))
      px = x
      py = y
    }
    const total = cum[STEPS]
    const out = []
    for (let k = 0; k < n; k++) {
      const target = (k / n) * total
      let i = 1
      while (i < STEPS && cum[i] < target) i++
      const span = Math.max(1e-6, cum[i] - cum[i - 1])
      const t = (target - cum[i - 1]) / span
      out.push((-90 + ((i - 1 + t) / STEPS) * 360))
    }
    return out
  }

  function minSpacing(rx, ry, angles) {
    const n = angles.length
    if (n < 2) return Infinity
    let min = Infinity
    for (let i = 0; i < n; i++) {
      const a = (angles[i] * Math.PI) / 180
      const b = (angles[(i + 1) % n] * Math.PI) / 180
      min = Math.min(min, Math.hypot(rx * (Math.cos(b) - Math.cos(a)), ry * (Math.sin(b) - Math.sin(a))))
    }
    return min
  }

  function telemetryTextOf(node, telemetryByBot, telemetryLoaded) {
    if (!node || node.isUser) return null
    const modelText = String(node.modelShort || node.model || '').trim()
    const stat = telemetryByBot && telemetryByBot[node.id]
    let tokText = ''
    if (stat && typeof stat.tokens === 'number' && stat.tokens > 0) {
      tokText = formatTokensShort(stat.tokens)
    } else if ((stat && stat.tokens === 0) || telemetryLoaded) {
      tokText = '0'
    }
    if (!modelText && !tokText) return null
    return { modelText, tokText }
  }

  // 名字块宽度估算（开启遥测时一并计入胶囊宽度，保证碰撞避让不压字）
  function estimateLabelWidth(node, d, showTelemetry, telemetryByBot) {
    const k = d == null ? 1 : d
    const name = String(node.name || '')
    let w = 0
    for (const ch of name) w += ch.charCodeAt(0) > 0x2e7f ? 12 : 6.7
    if (node.coord) w += 33
    let base = Math.min(node.coord ? 156 : 112, Math.max(26, w))
    if (showTelemetry && !node.isUser) {
      const tel = telemetryTextOf(node, telemetryByBot)
      if (tel) {
        let tw = 16
        if (tel.modelText) tw += Math.min(18, tel.modelText.length) * 6.1
        if (tel.tokText) tw += tel.tokText.length * 6.2 + (tel.modelText ? 9 : 0)
        base = Math.max(base, Math.min(node.coord ? 160 : 138, Math.max(58, tw)))
      }
    }
    return base * k
  }

  function resolveLabels(pos, nodes, W, H, labelH, gap, center, lockUp, d, opts) {
    const showTelemetry = !!(opts && opts.showTelemetry)
    const telemetryByBot = opts && opts.telemetryByBot
    const items = []
    for (const node of nodes) {
      const p = pos[node.id]
      if (!p) continue
      const hasTel = showTelemetry && !node.isUser && !!telemetryTextOf(node, telemetryByBot)
      items.push({
        id: node.id,
        node,
        p,
        lh: labelH + (hasTel ? TELEMETRY_PILL_H : 0),
        hw: Math.min(estimateLabelWidth(node, d, showTelemetry, telemetryByBot), p.labelMax || 999) / 2,
      })
    }
    const circles = items.map((it) => ({ id: it.id, x: it.p.x, y: it.p.y, r: it.p.pod / 2 }))
    const rectOf = (it, up, shift) => {
      const cx = it.p.x + shift
      const y0 = up ? it.p.y - it.p.pod / 2 - gap - it.lh : it.p.y + it.p.pod / 2 + gap
      return { x0: cx - it.hw, x1: cx + it.hw, y0, y1: y0 + it.lh }
    }
    const countHits = (rect, selfId, placed) => {
      let hits = 0
      if (rect.x0 < 4 || rect.x1 > W - 4 || rect.y0 < 2 || rect.y1 > H - 2) hits += 2
      for (const c of circles) {
        if (c.id === selfId) continue
        const nx = Math.max(rect.x0, Math.min(c.x, rect.x1))
        const ny = Math.max(rect.y0, Math.min(c.y, rect.y1))
        if (Math.hypot(nx - c.x, ny - c.y) < c.r + 5) hits += 1
      }
      for (const other of placed) {
        if (other.id === selfId) continue
        if (rect.x0 < other.rect.x1 + 2 && rect.x1 > other.rect.x0 - 2 &&
            rect.y0 < other.rect.y1 + 1 && rect.y1 > other.rect.y0 - 1) hits += 1
      }
      return hits
    }
    const placed = []
    let total = 0
    items.sort((a, b) => (b.p.isCenter ? 1 : 0) - (a.p.isCenter ? 1 : 0))
    for (const it of items) {
      const out = it.p.x >= center.x ? 1 : -1
      const shifts = [0]
      for (let s = 6; s <= 78; s += 6) { shifts.push(out * s); shifts.push(-out * s) }
      const ups = lockUp ? [!!it.p.labelUp] : (it.p.labelUp ? [true, false] : [false, true])
      let best = null
      for (const up of ups) {
        for (const shift of shifts) {
          const lo = 4 + it.hw
          const hi = W - 4 - it.hw
          const cx = hi > lo ? Math.min(hi, Math.max(lo, it.p.x + shift)) : it.p.x
          const real = cx - it.p.x
          const rect = rectOf(it, up, real)
          const hits = countHits(rect, it.id, placed)
          if (!best || hits < best.hits) best = { up, shift: real, rect, hits }
          if (hits === 0) break
        }
        if (best && best.hits === 0) break
      }
      it.p.labelUp = best.up
      it.p.nameShift = best.shift
      total += best.hits
      placed.push({ id: it.id, rect: best.rect })
    }
    return total
  }

  function layoutHiveRaw(nodes, W, availH, modeKey, viewH, scale, dense, fill, cap, density, noLabels, opts) {
    const showTelemetry = !!(opts && opts.showTelemetry)
    const base0 = HIVE_MODES[modeKey] || HIVE_MODES.duo
    const d = density == null ? 1 : density
    const base = d === 1 ? base0 : {
      ...base0,
      pod: Math.round(base0.pod * d),
      coord: Math.round(base0.coord * d),
      name: Math.round(base0.name * d),
      padT: Math.round(base0.padT * d),
      padB: Math.round(base0.padB * d),
      padX: Math.round(base0.padX * d),
    }
    const M = scale === 1
      ? base
      : { ...base, pod: Math.round(base.pod * scale), coord: Math.round(base.coord * scale) }
    const beam = Math.max(BEAM_FLOOR, Math.round(base0.beam * d))
    const seg = Math.round(beam * 0.6)
    const compact = dense || modeKey === 'crowd'
    const telExtra = showTelemetry ? TELEMETRY_PILL_H : 0
    const nameH = (compact ? 18 : base0.name) + telExtra
    const satLabelH = noLabels ? 0 : nameH
    const coord = nodes.find((n) => n.coord) || nodes[0]
    const others = nodes.filter((n) => n !== coord)
    const n = others.length
    const rx = Math.max(M.coord / 2 + M.pod / 2 + beam, W / 2 - M.pod / 2 - M.padX)
    let ryNeed = 0
    for (const deg of anglesFor(n)) {
      const rad = (deg * Math.PI) / 180
      const s = Math.sin(rad)
      const dx = Math.abs(Math.cos(rad)) * rx
      let need = 0
      if (s < -0.3) {
        need = !noLabels && dx < M.coord / 2 + M.pod / 2 + Math.round(seg * 0.5) ? M.coord / 2 + M.pod / 2 + 8 * d + seg : 0
      } else if (s > 0.02) {
        if (dx - M.pod / 2 < Math.round(beam * 0.8)) need = M.coord / 2 + nameH + 8 * d + M.pod / 2 + (noLabels ? 6 : seg)
        else if (dx < Math.round(beam * 1.5)) need = M.coord / 2 + nameH + 8 * d - M.pod / 2
      }
      if (need > 0) ryNeed = Math.max(ryNeed, need / Math.max(Math.abs(s), 0.2))
    }
    const needLen = n * (M.pod + (showTelemetry ? 22 : 14) * d)
    const ryCap2 = needLen > 0 ? Math.sqrt(Math.max(0, 2 * Math.pow(needLen / (2 * Math.PI), 2) - rx * rx)) : 0
    const padTExtra = showTelemetry ? 6 : 0
    const padBExtra = showTelemetry ? 8 : 0
    const ryFloor = 56 * d
    const ryCap = Math.max(ryFloor, availH / 2 - M.pod / 2 - satLabelH - 8 * d - (M.padT + M.padB + padTExtra + padBExtra) / 2 - 2)
    const ry = fill
      ? Math.max(ryNeed, ryCap, ryFloor)
      : Math.max(ryNeed, Math.min(ryCap, Math.max(rx * 0.84, ryCap2)), ryFloor)
    const angles = evenAngles(rx, ry, n)
    let top = M.coord / 2 + 20 * d
    let bottom = M.coord / 2 + nameH + 8 * d
    for (const deg of angles) {
      const s = Math.sin((deg * Math.PI) / 180)
      const up = s < -0.3
      top = Math.max(top, -s * ry + M.pod / 2 + (up ? satLabelH + 8 * d : 0) + 2)
      bottom = Math.max(bottom, s * ry + M.pod / 2 + (up ? 0 : satLabelH + 8 * d))
    }
    let cy = M.padT + padTExtra + top
    const height = Math.round(cy + bottom + M.padB + padBExtra)
    if (viewH && height < viewH) cy += (viewH - height) / 2
    const pos = {}
    pos[coord.id] = { x: W / 2, y: cy, pod: M.coord, isCenter: true, angle: null, labelUp: false }
    others.forEach((node, i) => {
      const rad = (angles[i] * Math.PI) / 180
      pos[node.id] = {
        x: W / 2 + rx * Math.cos(rad),
        y: cy + ry * Math.sin(rad),
        pod: M.pod,
        isCenter: false,
        angle: angles[i],
        labelUp: Math.sin(rad) < -0.3,
        labelMax: cap || 0,
      }
    })
    let minX = Infinity
    let maxX = -Infinity
    for (const id of Object.keys(pos)) {
      minX = Math.min(minX, pos[id].x - pos[id].pod / 2)
      maxX = Math.max(maxX, pos[id].x + pos[id].pod / 2)
    }
    const shift = (W - (maxX - minX)) / 2 - minX
    for (const id of Object.keys(pos)) pos[id].x += shift
    const center = { x: W / 2 + shift, y: cy }
    const labelHits = noLabels
      ? 0
      : resolveLabels(pos, nodes, W, Math.max(height, viewH || 0), compact ? 16 : 28, compact ? 5 : 7, center, false, 1, opts)
    return {
      pos, center, rx, ry, height, angles, mode: M, coordId: coord.id, ringCount: n,
      strip: false, hideMeta: compact, labelHits, density: d, hideLabels: !!noLabels, showTelemetry,
    }
  }

  function layoutHive(nodes, W, availH, modeKey, viewH, density, opts) {
    const d = density == null ? 1 : density
    const showTelemetry = !!(opts && opts.showTelemetry)
    const growCap = (W - 8) / (naturalWidthOf(modeKey) * d)
    let scale = 1
    let dense = false
    let fill = false
    let cap = 0
    let L = layoutHiveRaw(nodes, W, availH, modeKey, viewH, 1, false, false, 0, d, false, opts)
    const outOfBounds = (layout) => Object.keys(layout.pos).some((id) => {
      const p = layout.pos[id]
      return p.x - p.pod / 2 < -0.5 || p.x + p.pod / 2 > W + 0.5
    })
    if (availH && L.ringCount >= 1 && L.height < availH * 0.6) {
      const grow = Math.min(1.35, (availH * 0.6) / L.height, growCap)
      if (grow > 1.06) {
        const G = layoutHiveRaw(nodes, W, availH, modeKey, viewH, grow, false, false, 0, d, false, opts)
        if (!outOfBounds(G) && G.labelHits === 0 && (G.ringCount < 2 || minSpacing(G.rx, G.ry, G.angles) >= G.mode.pod + 8)) {
          scale = grow
          L = G
        }
      }
    }
    for (let i = 0; i < 12; i++) {
      const have = L.ringCount >= 2 ? minSpacing(L.rx, L.ry, L.angles) : Infinity
      const need = L.mode.pod + 8
      if (have < need || outOfBounds(L)) {
        if (scale <= 0.42) break
        const k = have < need ? Math.max(0.75, Math.min(0.98, have / need)) : 0.94
        scale = Math.max(0.42, scale * k)
        L = layoutHiveRaw(nodes, W, availH, modeKey, viewH, scale, dense, fill, cap, d, false, opts)
        continue
      }
      if (L.labelHits > 0) {
        if (!dense) dense = true
        else if (!fill) fill = true
        else if (scale > 0.42) scale = Math.max(0.42, scale * 0.88)
        else cap = Math.max(Math.round((showTelemetry ? 58 : 40) * d), Math.round(have - 4))
        L = layoutHiveRaw(nodes, W, availH, modeKey, viewH, scale, dense, fill, cap, d, false, opts)
        continue
      }
      break
    }
    const haveNow = L.ringCount >= 2 ? minSpacing(L.rx, L.ry, L.angles) : Infinity
    const tight = L.labelHits > 0 ? Math.max(showTelemetry ? 52 : 26, Math.round(haveNow - 4)) : (cap || 999)
    if (L.labelHits > 0) L = layoutHiveRaw(nodes, W, availH, modeKey, viewH, scale, true, true, tight, d, false, opts)
    if (!showTelemetry && (L.labelHits > 0 || tight < LABEL_MIN_READABLE)) {
      L = layoutHiveRaw(nodes, W, availH, modeKey, viewH, scale, true, true, 0, d, true, opts)
    } else if (showTelemetry && L.labelHits > 0) {
      // 用户主动开启模型/Token 遥测时尽量保留胶囊；实在放不下再按截断宽兜底
      L = layoutHiveRaw(nodes, W, availH, modeKey, viewH, Math.max(0.42, scale * 0.9), true, true, Math.max(58, tight), d, false, opts)
    }
    return L
  }

  // ── 紧凑「传送带」布局：主控在左，其余在右侧一到两排 ──
  function layoutStrip(nodes, W, viewH, modeKey, density, opts) {
    const showTelemetry = !!(opts && opts.showTelemetry)
    const d = density == null ? 1 : density
    const base0 = HIVE_MODES[modeKey] || HIVE_MODES.duo
    const M = d === 1 ? base0 : { ...base0, pod: Math.round(base0.pod * d), coord: Math.round(base0.coord * d) }
    const coord = nodes.find((n) => n.coord) || nodes[0]
    const others = nodes.filter((n) => n !== coord)
    const n = others.length
    let rows = n >= 2 ? 2 : 1
    const padX = Math.round(16 * d)
    const labelH = 18 + (showTelemetry ? TELEMETRY_PILL_H : 0)
    const labelBlock = 6 + labelH
    const beamX = Math.max(BEAM_FLOOR, Math.round(base0.beam * 0.8 * d))
    const corridor = Math.max(26, Math.round(base0.beam * 0.6 * d))
    const coordSize = M.coord
    const xa = padX + coordSize / 2
    const rawPod = (r) => {
      const per = Math.ceil(n / r)
      if (per <= 1) return M.pod
      const x0 = xa + coordSize / 2 + beamX + M.pod / 2
      const xb = W - 22 * d - M.pod / 2
      return Math.min(M.pod, Math.floor((xb - x0) / (per - 1)) - 8)
    }
    let pod = rawPod(rows)
    if (rows < 3) {
      const wide = rawPod(3)
      if (pod < 22 && wide > pod + 6) { rows = 3; pod = wide }
    }
    pod = Math.max(18, pod)
    const perRow = Math.ceil(n / rows)
    const x0 = xa + coordSize / 2 + beamX + pod / 2
    const xb = W - 22 * d - pod / 2
    const rowH = pod + labelBlock
    const rowY = []
    let height
    if (rows === 2) {
      const y0 = 10 + labelBlock + pod / 2
      rowY.push(y0, y0 + pod + corridor)
      height = Math.round(rowY[1] + pod / 2 + labelBlock + 10)
    } else if (rows === 1) {
      const y = 22 + pod / 2
      rowY.push(y)
      height = Math.round(y + pod / 2 + labelBlock + 10)
    } else {
      const y0 = 12 + pod / 2
      for (let r = 0; r < rows; r++) rowY.push(y0 + r * (rowH + 10))
      height = Math.round(rowY[rows - 1] + pod / 2 + labelBlock + 10)
    }
    const cy = rows === 2 ? (rowY[0] + rowY[1]) / 2 : rowY[Math.floor(rows / 2)]
    const shiftY = viewH && viewH > height ? (viewH - height) / 2 : 0
    const spacing = perRow > 1 ? (xb - x0) / (perRow - 1) : xb - x0
    const labelMax = Math.max(showTelemetry ? 64 : 38, Math.min(showTelemetry ? 116 : 74, Math.floor(spacing + 4)))
    const pos = {}
    pos[coord.id] = { x: xa, y: cy + shiftY, pod: coordSize, isCenter: true, angle: null, labelUp: false }
    others.forEach((node, i) => {
      const row = Math.floor(i / perRow)
      const col = i % perRow
      const cnt = Math.min(perRow, n - perRow * row)
      const t = cnt === 1 ? (rows === 2 ? (row === 0 ? 0.38 : 0.62) : 0.5) : col / (cnt - 1)
      pos[node.id] = {
        x: x0 + (xb - x0) * t,
        y: rowY[Math.min(row, rowY.length - 1)] + shiftY,
        pod,
        isCenter: false,
        angle: null,
        labelUp: rows === 2 && row === 0,
        labelMax,
      }
    })
    const center = { x: xa, y: cy + shiftY }
    resolveLabels(pos, nodes, W, Math.max(height, viewH || 0), 16, 5, center, rows === 2, 1, opts)
    return {
      pos, center, rx: 0, ry: 0, height, mode: M, coordId: coord.id, ringCount: n,
      strip: true, hideMeta: false, labelHits: 0, density: d, showTelemetry,
      corridor: rows === 2 ? cy + shiftY : null,
    }
  }

  // ── 布线：径向走直线，环上互连走外弧/内弧，传送带走中间走廊；全部避开舱体与名字 ──
  function curve(s, c, e) {
    return {
      d: 'M' + s.x.toFixed(1) + ' ' + s.y.toFixed(1) + ' Q' + c.x.toFixed(1) + ' ' + c.y.toFixed(1) + ' ' + e.x.toFixed(1) + ' ' + e.y.toFixed(1),
      sx: s.x, sy: s.y, cx: c.x, cy: c.y, ex: e.x, ey: e.y,
    }
  }

  function cubic(s, c1, c2, e) {
    return {
      d: 'M' + s.x.toFixed(1) + ' ' + s.y.toFixed(1) + ' C' + c1.x.toFixed(1) + ' ' + c1.y.toFixed(1) + ' ' + c2.x.toFixed(1) + ' ' + c2.y.toFixed(1) + ' ' + e.x.toFixed(1) + ' ' + e.y.toFixed(1),
      sx: s.x, sy: s.y, c1x: c1.x, c1y: c1.y, c2x: c2.x, c2y: c2.y, ex: e.x, ey: e.y,
    }
  }

  function pointAt(p, t) {
    const u = 1 - t
    if (p.c1x != null) {
      return {
        x: u * u * u * p.sx + 3 * u * u * t * p.c1x + 3 * u * t * t * p.c2x + t * t * t * p.ex,
        y: u * u * u * p.sy + 3 * u * u * t * p.c1y + 3 * u * t * t * p.c2y + t * t * t * p.ey,
      }
    }
    return {
      x: u * u * p.sx + 2 * u * t * p.cx + t * t * p.ex,
      y: u * u * p.sy + 2 * u * t * p.cy + t * t * p.ey,
    }
  }

  function curveLength(p) {
    let len = 0
    let prev = pointAt(p, 0)
    for (let i = 1; i <= 24; i++) {
      const cur = pointAt(p, i / 24)
      len += Math.hypot(cur.x - prev.x, cur.y - prev.y)
      prev = cur
    }
    return len
  }

  function collides(p, pods, skipA, skipB, W, H) {
    for (let i = 1; i <= 20; i++) {
      const t = i / 20
      const q = pointAt(p, t)
      const x = q.x
      const y = q.y
      if (x < 3 || x > W - 3 || y < 3 || y > H - 3) return true
      for (const pod of pods) {
        const isA = pod.id === skipA
        const isB = pod.id === skipB
        if (isA || isB) {
          if (!pod.rect) continue
          if (isB || t > 0.06) {
            const rc = pod.rect
            if (x > rc.x0 && x < rc.x1 && y > rc.y0 && y < rc.y1) return true
          }
          continue
        }
        if (Math.hypot(x - pod.x, y - pod.y) < pod.pod / 2 + 10) return true
        const rc = pod.rect
        if (rc && x > rc.x0 && x < rc.x1 && y > rc.y0 && y < rc.y1) return true
      }
    }
    return false
  }

  function routeBeam(a, b, L, pods, W, H) {
    const ra = a.pod / 2
    const rb = b.pod / 2
    const dx = b.x - a.x
    const dy = b.y - a.y
    const len = Math.hypot(dx, dy) || 1
    const ux = dx / len
    const uy = dy / len
    const s = { x: a.x + ux * (ra + 8), y: a.y + uy * (ra + 8) }
    const e = { x: b.x - ux * (rb + 8), y: b.y - uy * (rb + 8) }
    const mid = { x: (s.x + e.x) / 2, y: (s.y + e.y) / 2 }
    const chord = Math.hypot(e.x - s.x, e.y - s.y)
    const nx = -uy
    const ny = ux
    const cands = []
    if (L.strip && L.corridor != null) {
      const cy = L.corridor
      const s2 = a.isCenter
        ? { x: a.x + (b.x >= a.x ? 1 : -1) * (ra + 8), y: a.y }
        : { x: a.x, y: a.y + (cy > a.y ? 1 : -1) * (ra + 8) }
      const e2 = b.isCenter
        ? { x: b.x - (b.x >= a.x ? 1 : -1) * (rb + 8), y: b.y }
        : { x: b.x, y: b.y + (cy > b.y ? 1 : -1) * (rb + 8) }
      const span = e2.x - s2.x
      for (const k of [0.16, 0.3, 0.46]) {
        cands.push(cubic(s2, { x: s2.x + span * k, y: cy }, { x: e2.x - span * k, y: cy }, e2))
      }
    }
    if (a.isCenter || b.isCenter) {
      if (L.strip) {
        const toMid = mid.y - L.center.y > 0 ? -1 : 1
        for (const k of [0.14, 0.28, 0.42, 0.6]) {
          cands.push({ x: mid.x, y: mid.y + toMid * chord * k })
          cands.push({ x: mid.x, y: mid.y - toMid * chord * k })
        }
      } else {
        for (const k of [0.08, 0.16, 0.26, 0.38, 0.52]) {
          cands.push({ x: mid.x + nx * chord * k, y: mid.y + ny * chord * k })
          cands.push({ x: mid.x - nx * chord * k, y: mid.y - ny * chord * k })
        }
      }
    } else {
      let ox = mid.x - L.center.x
      let oy = mid.y - L.center.y
      let ol = Math.hypot(ox, oy)
      if (ol < 10) { ox = nx; oy = ny; ol = 1 }
      ox /= ol
      oy /= ol
      for (let k = 0.08; k <= 0.96; k += 0.06) {
        cands.push({ x: mid.x + ox * chord * k, y: mid.y + oy * chord * k })
        cands.push({ x: mid.x - ox * chord * k, y: mid.y - oy * chord * k })
        cands.push({ x: mid.x + nx * chord * k, y: mid.y + ny * chord * k })
        cands.push({ x: mid.x - nx * chord * k, y: mid.y - ny * chord * k })
      }
    }
    let picked = null
    const sourcePod = pods.find((p) => p.id === a.id)
    const starts = [s]
    if (sourcePod && sourcePod.rect) {
      const rc = sourcePod.rect
      const crossesSource = (s.x > rc.x0 && s.x < rc.x1 && s.y > rc.y0 && s.y < rc.y1)
        || (dy > 0 && !a.labelUp && Math.abs(dx) < (rc.x1 - rc.x0) * 0.75)
      if (crossesSource) {
        const baseA = Math.atan2(s.y - a.y, s.x - a.x)
        for (const da of [0.95, -0.95, 1.45, -1.45]) {
          starts.push({ x: a.x + Math.cos(baseA + da) * (ra + 8), y: a.y + Math.sin(baseA + da) * (ra + 8) })
        }
        const midRcY = (rc.y0 + rc.y1) / 2
        cands.push({ x: rc.x1 + 18, y: midRcY })
        cands.push({ x: rc.x0 - 18, y: midRcY })
        cands.push({ x: rc.x1 + 28, y: rc.y1 + 12 })
        cands.push({ x: rc.x0 - 28, y: rc.y1 + 12 })
      }
    }
    const target = pods.find((p) => p.id === b.id)
    const ends = [e]
    if (target && target.rect && e.x > target.rect.x0 && e.x < target.rect.x1 && e.y > target.rect.y0 && e.y < target.rect.y1) {
      const base = Math.atan2(e.y - b.y, e.x - b.x)
      for (const d of [1.05, -1.05, 1.6, -1.6]) {
        ends.push({ x: b.x + Math.cos(base + d) * (rb + 8), y: b.y + Math.sin(base + d) * (rb + 8) })
      }
    }
    for (const cand of cands) {
      if (cand.d) {
        if (!collides(cand, pods, a.id, b.id, W, H)) { picked = cand; break }
        continue
      }
      for (const st of starts) {
        for (const end of ends) {
          const p = curve(st, cand, end)
          if (!collides(p, pods, a.id, b.id, W, H)) { picked = p; break }
        }
        if (picked) break
      }
      if (picked) break
    }
    if (!picked) picked = curve(s, mid, e)
    picked.len = curveLength(picked)
    const tx = picked.ex - (picked.c1x != null ? picked.c2x : picked.cx)
    const ty = picked.ey - (picked.c1y != null ? picked.c2y : picked.cy)
    const tl = Math.hypot(tx, ty) || 1
    picked.angle = (Math.atan2(ty / tl, tx / tl) * 180) / Math.PI
    return picked
  }

  // ── 图标 ──
  function strokeProps() {
    return { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' }
  }

  function HudIcon({ name, size = 16 }) {
    const common = strokeProps()
    let body = null
    if (name === 'telemetry') {
      // 芯片/遥测图标：直观表达 AI 模型与 Token 消耗开关
      body = h(Fragment, null,
        h('rect', { x: 6, y: 6, width: 12, height: 12, rx: 2.5, ...common }),
        h('rect', { x: 9.5, y: 9.5, width: 5, height: 5, rx: 1, ...common }),
        h('path', { d: 'M9 2.5v3.5M15 2.5v3.5M9 18v3.5M15 18v3.5M2.5 9h3.5M2.5 15h3.5M18 9h3.5M18 15h3.5', ...common }))
    } else if (name === 'sun') {
      body = h(Fragment, null,
        h('circle', { cx: 12, cy: 12, r: 4, ...common }),
        h('path', { d: 'M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4', ...common }))
    } else if (name === 'moon') {
      body = h('path', { d: 'M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2Z', ...common })
    } else if (name === 'motion') {
      body = h('path', { d: 'M3 12h4l2.5-6 5 12 2.5-6h4', ...common })
    } else if (name === 'still') {
      body = h('path', { d: 'M8 5v14M16 5v14', ...common })
    } else if (name === 'refresh') {
      body = h(Fragment, null,
        h('path', { d: 'M20 7v5h-5M4 17v-5h5', ...common }),
        h('path', { d: 'M6.1 8a7 7 0 0 1 11.6-2L20 8M4 16l2.3 2A7 7 0 0 0 18 16', ...common }))
    } else if (name === 'alert') {
      body = h(Fragment, null,
        h('path', { d: 'M12 8v5M12 16h.01', ...common }),
        h('path', { d: 'M10.3 4.1 2.6 17.2A2 2 0 0 0 4.3 20h15.4a2 2 0 0 0 1.7-2.8L13.7 4.1a2 2 0 0 0-3.4 0Z', ...common }))
    }
    return h('svg', { width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false', style: { display: 'block' } }, body)
  }

  function BrandGlyph({ size = 18, stroke = 1.9 }) {
    return h('svg', {
      viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor',
      strokeWidth: stroke, strokeLinecap: 'round', 'aria-hidden': 'true', focusable: 'false', style: { display: 'block' },
    },
    h('path', { d: 'M12 6.5v5M12 11.5l-5 4M12 11.5l5 4' }),
    h('circle', { cx: 12, cy: 5, r: 2.4, fill: 'currentColor', stroke: 'none' }),
    h('circle', { cx: 7, cy: 17.5, r: 2.1, fill: 'currentColor', stroke: 'none' }),
    h('circle', { cx: 17, cy: 17.5, r: 2.1, fill: 'currentColor', stroke: 'none' }))
  }

  function UserGlyph({ size = 20 }) {
    return h('svg', {
      viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor',
      strokeWidth: 1.6, strokeLinecap: 'round', 'aria-hidden': 'true', focusable: 'false', style: { display: 'block' },
    },
    h('circle', { cx: 12, cy: 8.5, r: 3.6 }),
    h('path', { d: 'M4.6 20c1.2-3.6 4-5.4 7.4-5.4s6.2 1.8 7.4 5.4' }))
  }

  // ── WebGL / Canvas2D 舞台层（单共享 WebGL 上下文，0 SVG blur 开销） ──
  const hasStageCanvas = () => typeof document !== 'undefined' && typeof document.createElement === 'function' && typeof getStageEngine === 'function'

  const HiveGlStage = memo(function HiveGlStage({ scene }) {
    const canvasRef = useRef(null)
    const handleRef = useRef(null)
    useEffect(() => {
      const el = canvasRef.current
      if (!el || !hasStageCanvas()) return undefined
      const handle = getStageEngine().register(el)
      handleRef.current = handle
      if (scene) handle.update(scene)
      return () => {
        handle.destroy()
        handleRef.current = null
      }
    }, [])
    useEffect(() => {
      if (handleRef.current && scene) handleRef.current.update(scene)
    }, [scene])
    return h('canvas', {
      ref: canvasRef,
      className: 'dsb-gl-canvas',
      'data-dsbot-board-gl': '1',
      'aria-hidden': 'true',
      style: {
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        display: 'block',
        pointerEvents: 'none',
        zIndex: 0,
      },
    })
  })

  // SVG 兜底光束（仅在无 Canvas 的 Node 回归或极端受限宿主里使用；不用 feGaussianBlur）
  function svgFallbackBeams(routes, L, W, H, modeKey, uid, motion) {
    const orbit = !L.strip && (L.ringCount > 2 || (modeKey === 'solo' && L.ringCount > 0))
      ? h('ellipse', { key: 'orbit', className: 'dsb-orbit', cx: L.center.x.toFixed(1), cy: L.center.y.toFixed(1), rx: L.rx.toFixed(1), ry: L.ry.toFixed(1) })
      : null
    const beams = routes.map((item, i) => {
      const isWait = item.kind === 'wait'
      const p = item.route
      const color = isWait ? 'var(--dsb-wait)' : 'var(--dsb-cyan)'
      const dur = isWait ? 3.2 : 2.0
      return h(Fragment, { key: item.from + '>' + item.to + ':' + item.kind + ':' + i },
        h('path', {
          className: 'dsb-beam',
          d: p.d, fill: 'none', stroke: color, strokeWidth: isWait ? 5.5 : 6.5,
          strokeLinecap: 'round', opacity: 0.22,
          strokeDasharray: isWait ? '4 6' : undefined,
        }),
        h('path', {
          d: p.d, fill: 'none', stroke: color, strokeWidth: isWait ? 2 : 2.5,
          strokeLinecap: 'round', opacity: 0.9,
          strokeDasharray: isWait ? '4 6' : undefined,
        }),
        motion ? h('circle', { r: isWait ? 2.8 : 3.4, fill: isWait ? '#ffe2a6' : '#e8fbff' },
          h('animateMotion', { dur: dur + 's', repeatCount: 'indefinite', path: p.d, calcMode: 'linear', keyPoints: '0;1', keyTimes: '0;1' })) : null,
        h('path', {
          d: 'M-5 -4 L1 0 L-5 4', fill: 'none', stroke: color, strokeWidth: 2,
          strokeLinecap: 'round', strokeLinejoin: 'round',
          transform: 'translate(' + p.ex.toFixed(1) + ' ' + p.ey.toFixed(1) + ') rotate(' + p.angle.toFixed(1) + ')',
        }))
    })
    return h('svg', {
      key: 'beams', className: 'dsb-beams', viewBox: '0 0 ' + W + ' ' + H,
      'aria-hidden': 'true', focusable: 'false',
    }, orbit, beams)
  }

  // 头像图片：加载失败时回退到形状/字母，避免宿主里出现破图占位
  function AvatarImg({ src, alt, style, fallback }) {
    const [bad, setBad] = useState(false)
    useEffect(() => { setBad(false) }, [src])
    if (!src || bad) return fallback || null
    return h('img', { src, alt: alt || '', style, onError: () => { setBad(true) } })
  }

  function matchesSessionId(currentSessionId, ...ids) {
    if (!currentSessionId) return false
    const cur = String(currentSessionId)
    const curShort = cur.replace(/^session-/, '')
    for (const raw of ids) {
      if (!raw) continue
      const s = String(raw)
      if (s === cur || s.replace(/^session-/, '') === curShort) return true
    }
    return false
  }

  // ── 角色舱（React.memo 隔离，单节点悬停不重绘整组 SVG） ──
  const HivePod = memo(function HivePod({
    node, p, modeKey, uid, motion, hideLabels, telemetryOn, telemetryLoaded, telemetryStat,
    useGl, focused, dimmed, isCurrent, onHover, onOpenSession,
  }) {
    // PR #2 修复：未显式声明活跃状态的节点默认显示「待命」（idle），不误报「工作中」
    const status = node.isUser ? 'user' : (node.failed ? 'failed' : (node.activeStatus || 'idle'))
    const statusText = HIVE_STATUS_TEXT[status] || '待命'
    const size = Math.round(p.pod * 0.62)
    const mark = node.shape ? characterMarkupOf(node.shape, size) : null
    const glyph = mark
      ? h('svg', {
        width: size, height: size, viewBox: '-50 -50 100 100', 'aria-hidden': 'true', focusable: 'false',
        style: { width: size, height: size, display: 'block', flex: '0 0 auto' },
      },
        renderCharacter(h, {
          def: mark.def, id: mark.id, r: 50, color: node.color,
          uid: uid + '-' + node.id, status,
          reducedMotion: !motion, active: true, seed: node.name, nodeKey: node.id,
        }))
      : h('span', { className: 'dsb-pod__letter' }, String(node.name || '?').slice(0, 1))
    let inner
    if (node.isUser) {
      inner = h('span', { className: 'dsb-pod__user' }, h(UserGlyph, { size: Math.round(p.pod * 0.42) }))
    } else if (node.avatar && node.avatar.image) {
      const box = Math.round(p.pod * 0.74)
      inner = h('span', { className: 'dsb-pod__char', style: { width: box, height: box } },
        h(AvatarImg, { src: node.avatar.image, alt: '', fallback: glyph }))
    } else {
      inner = h('span', { className: 'dsb-pod__char' }, glyph)
    }
    const ring = useGl
      ? null
      : h('svg', { className: 'dsb-pod__ring', viewBox: '0 0 100 100', 'aria-hidden': 'true', focusable: 'false' },
        h('circle', { className: 'dsb-halo', cx: 50, cy: 50, r: 47 }),
        h('circle', { className: 'dsb-tick', cx: 50, cy: 50, r: 47 }),
        node.coord ? h('circle', { className: 'dsb-gold', cx: 50, cy: 50, r: 52 }) : null,
        h('circle', { className: 'dsb-arc', cx: 50, cy: 50, r: 47 }))

    const tel = telemetryOn && !node.isUser
      ? telemetryTextOf(node, telemetryStat ? { [node.id]: telemetryStat } : null, telemetryLoaded)
      : null
    const telPill = tel
      ? h('div', { className: 'dsb-pod__telemetry', 'data-dsbot-board-telemetry': '1' },
        tel.modelText ? h('span', { className: 'dsb-pod__model', title: node.model || tel.modelText }, tel.modelText) : null,
        tel.tokText ? h('span', { className: 'dsb-pod__tokens', title: 'Token 消耗 ' + tel.tokText }, tel.tokText) : null)
      : null

    const label = hideLabels && !node.coord && !telPill
      ? null
      : h('div', { className: 'dsb-pod__label' },
        h('div', { className: 'dsb-pod__name' },
          node.coord ? h('span', { className: 'dsb-pod__crown' }, '主控') : null,
          h('span', { title: node.name }, node.name)),
        modeKey === 'crowd' || modeKey === 'strip'
          ? null
          : h('div', { className: 'dsb-pod__meta' }, h('i'), statusText),
        telPill)

    const labelW = Math.min(estimateLabelWidth(node, 1, telemetryOn, telemetryStat ? { [node.id]: telemetryStat } : null), p.labelMax || 999)
    const nameMax = node.coord ? Math.max(40, Math.round(labelW - 33)) : (p.labelMax || 0)
    const telMax = Math.max(58, Math.round(p.labelMax ? Math.min(148, p.labelMax + 8) : (node.coord ? 164 : 142)))
    let avaSeed = 0
    const seedText = String(node.id || node.name || '')
    for (let i = 0; i < seedText.length; i++) avaSeed = (avaSeed * 31 + seedText.charCodeAt(i)) >>> 0
    const style = {
      left: p.x.toFixed(1) + 'px',
      top: p.y.toFixed(1) + 'px',
      '--dsb-pod': p.pod + 'px',
      '--dsb-tint': tintOf(node.color),
      '--dsb-shift': (p.nameShift || 0).toFixed(1) + 'px',
      '--dsb-name-max': nameMax ? nameMax + 'px' : undefined,
      '--dsb-tel-max': telMax + 'px',
      '--dsb-label-w': labelW + 'px',
      '--dsb-ava-delay': (-((avaSeed % 30) / 10)).toFixed(1) + 's',
    }
    const cls = 'dsb-pod dsb-pod--' + status
      + (node.coord ? ' dsb-pod--coord' : '')
      + (p.labelUp ? ' dsb-pod--up' : '')
      + (focused ? ' dsb-pod--focused' : '')
      + (dimmed ? ' dsb-pod--dimmed' : '')
    const cornerBadge = status === 'approval'
      ? h('span', { className: 'dsb-pod__badge dsb-pod__badge--approval', 'aria-hidden': 'true' }, '!')
      : (status === 'failed'
        ? h('span', { className: 'dsb-pod__badge dsb-pod__badge--failed', 'aria-hidden': 'true' }, '×')
        : null)
    const body = h('div', { className: 'dsb-pod__body' }, ring, inner, cornerBadge)

    const titleParts = [node.name, statusText]
    if (node.model) titleParts.push(node.model)
    if (telemetryStat && telemetryStat.tokens > 0) titleParts.push(formatTokensShort(telemetryStat.tokens) + ' tok')
    const fullTitle = titleParts.join(' · ')

    if (node.isUser) {
      return h('div', { key: node.id, className: cls + ' dsb-pod--static', style, 'aria-hidden': 'true' },
        !useGl ? h('div', { className: 'dsb-pod__glow' }) : null,
        body,
        label)
    }
    return h('button', {
      type: 'button',
      className: cls,
      style,
      title: fullTitle,
      'data-current': isCurrent ? 'true' : undefined,
      'aria-current': isCurrent ? 'page' : undefined,
      'aria-label': '打开 ' + node.name + ' 的会话（' + statusText + (node.model ? '，模型 ' + node.model : '') + '）',
      onMouseEnter: () => { if (onHover) onHover(node.id) },
      onMouseLeave: () => { if (onHover) onHover(null) },
      onFocus: () => { if (onHover) onHover(node.id) },
      onBlur: () => { if (onHover) onHover(null) },
      onKeyDown: (ev) => {
        if (ev && ev.key === 'Escape') {
          if (onHover) onHover(null)
          if (ev.currentTarget && typeof ev.currentTarget.blur === 'function') ev.currentTarget.blur()
        }
      },
      onClick: (ev) => {
        if (onHover) onHover(null)
        if (ev && ev.currentTarget && typeof ev.currentTarget.blur === 'function') ev.currentTarget.blur()
        if (onOpenSession && !node.isUser) {
          onOpenSession({
            kind: 'bot',
            botId: node.id,
            sessionId: node.sessionId || node.id,
            key: node.key,
            name: node.name,
          })
        }
      },
    },
    !useGl ? h('div', { className: 'dsb-pod__glow' }) : null,
    !useGl && (status === 'waiting' || status === 'approval') ? h('div', { className: 'dsb-pod__pulse' }) : null,
    body,
    label)
  })

  // ── 悬停/聚焦详情浮卡 ──
  function HiveInspector({ node, p, W, H, edges, nodeById, telemetryStat, isCurrent }) {
    if (!node || !p || node.isUser || W < 180 || H < 120) return null
    const status = node.failed ? 'failed' : (node.activeStatus || 'idle')
    const statusText = HIVE_STATUS_TEXT[status] || '待命'
    const tipW = Math.min(218, Math.max(156, W - 16))
    const estH = 158
    const rightX = p.x + p.pod / 2 + 16
    const leftX = p.x - p.pod / 2 - 16 - tipW
    const rightFits = rightX + tipW <= W - 8
    const leftFits = leftX >= 8
    let left
    let top
    if (rightFits && (!leftFits || p.x <= W * 0.54)) {
      left = rightX
      top = Math.max(8, Math.min(H - estH - 8, p.y - estH * 0.52))
    } else if (leftFits) {
      left = leftX
      top = Math.max(8, Math.min(H - estH - 8, p.y - estH * 0.52))
    } else {
      // 水平居中的节点（如顶/中/底节点）：自动放到舱体正下方或正上方，彻底避免回弹盖住被悬停节点
      left = Math.max(8, Math.min(W - tipW - 8, p.x - tipW / 2))
      const belowTop = p.y + p.pod / 2 + (p.labelUp ? 14 : 58)
      const aboveTop = p.y - p.pod / 2 - (p.labelUp ? 58 : 14) - estH
      if (p.y < H * 0.52 && belowTop + estH <= H - 8) top = belowTop
      else if (aboveTop >= 8) top = aboveTop
      else top = Math.max(8, Math.min(H - estH - 8, p.y < H * 0.5 ? belowTop : aboveTop))
    }

    const outgoing = []
    const incoming = []
    for (const e of edges) {
      if (e.from === node.id) {
        const target = nodeById[e.to]
        if (target) outgoing.push((e.kind === 'wait' ? '等 ' : '→ ') + target.name)
      } else if (e.to === node.id) {
        const src = nodeById[e.from]
        if (src) incoming.push((e.kind === 'wait' ? '被等 ← ' : '← ') + src.name)
      }
    }
    const relLine = outgoing.concat(incoming).slice(0, 3).join(' · ')
    const elapsed = node.since != null ? formatElapsed(node.since) : ''
    const hasTok = telemetryStat && telemetryStat.tokens > 0
    const modelLine = node.model || node.modelShort || ''
    const providerSuffix = node.providerName && !modelLine.includes(node.providerName) ? ' · ' + node.providerName : ''

    return h('div', {
      className: 'dsb-inspector',
      'data-dsbot-board-inspector': node.id,
      style: { left: Math.round(left) + 'px', top: Math.round(top) + 'px', width: Math.round(tipW) + 'px' },
      'aria-hidden': 'true',
    },
    h('div', { className: 'dsb-inspector__head' },
      h('span', { className: 'dsb-inspector__name' }, node.name),
      h('span', { className: 'dsb-inspector__badge', 'data-status': status }, statusText)),
    modelLine
      ? h('div', { className: 'dsb-inspector__row' },
        h('span', { className: 'dsb-inspector__k' }, '模型'),
        h('span', { className: 'dsb-inspector__v' }, modelLine + providerSuffix))
      : null,
    hasTok
      ? h('div', { className: 'dsb-inspector__row' },
        h('span', { className: 'dsb-inspector__k' }, '今日 Token'),
        h('span', { className: 'dsb-inspector__v dsb-inspector__v--tok' },
          formatTokensShort(telemetryStat.tokens)
          + (telemetryStat.cacheHitPct > 0 ? ' · 缓存 ' + telemetryStat.cacheHitPct + '%' : '')))
      : null,
    hasTok && (telemetryStat.input > 0 || telemetryStat.output > 0)
      ? h('div', { className: 'dsb-inspector__row' },
        h('span', { className: 'dsb-inspector__k' }, '入 / 出'),
        h('span', { className: 'dsb-inspector__v' },
          formatTokensShort(telemetryStat.input + telemetryStat.cacheRead) + ' / ' + formatTokensShort(telemetryStat.output)
          + (telemetryStat.contextPct != null ? ' · 上下文 ' + telemetryStat.contextPct + '%' : '')))
      : null,
    node.approval
      ? h('div', { className: 'dsb-inspector__row' },
        h('span', { className: 'dsb-inspector__k' }, '待确认'),
        h('span', { className: 'dsb-inspector__v' },
          (node.approval.tool ? node.approval.tool + (node.approval.text ? ' · ' : '') : '') + (node.approval.text || '需要用户批准')))
      : (node.tool || node.note
        ? h('div', { className: 'dsb-inspector__row' },
          h('span', { className: 'dsb-inspector__k' }, node.tool ? '工具' : '当前'),
          h('span', { className: 'dsb-inspector__v' }, node.tool || node.note))
        : null),
    relLine ? h('div', { className: 'dsb-inspector__rel' }, relLine) : null,
    h('div', { className: 'dsb-inspector__hint' },
      h('span', null, elapsed ? '已运行 ' + elapsed : (node.engine ? '引擎 ' + node.engine : '活跃节点')),
      h('span', null, status === 'approval'
        ? (isCurrent ? '当前会话 · 请确认' : '点击前往确认 ↗')
        : (isCurrent ? '当前会话' : '点击进会话 ↗'))))
  }

  // ── 组件：任务卡（布局与光束全 memo，悬停只刷新轻量焦点状态） ──
  function HiveCard({
    group, index, stageW, availH, budget, fill, modeKey, density, motion,
    themeName, telemetryOn, telemetryLoaded, telemetryByBot, currentSessionId, onOpenSession, instanceId, naturalFromParent,
  }) {
    const layoutOpts = useMemo(
      () => (telemetryOn ? { showTelemetry: true, telemetryByBot } : null),
      [telemetryOn, telemetryByBot],
    )
    const natural = useMemo(
      () => (naturalFromParent != null
        ? naturalFromParent
        : (stageW ? layoutHive(group.nodes, stageW, availH, modeKey, 0, density, layoutOpts).height : 0)),
      [naturalFromParent, group, stageW, availH, modeKey, density, layoutOpts],
    )
    const strip = !fill && budget != null && budget < natural + HIVE_HEAD_H
    const probe = useMemo(
      () => (strip && stageW ? layoutStrip(group.nodes, stageW, 0, modeKey, density, layoutOpts).height : natural),
      [strip, group, stageW, modeKey, natural, density, layoutOpts],
    )
    const stageH = fill ? null : (strip ? Math.max(probe, budget - HIVE_HEAD_H) : natural)

    const [box, setBox] = useState(null)
    const [hoveredId, setHoveredId] = useState(null)
    const ref = useRef(null)

    // 用 ResizeObserver 替代无依赖 useLayoutEffect，彻底消灭每次渲染的同步回流
    useLayoutEffect(() => {
      const el = ref.current
      if (!el) return undefined
      const measure = () => {
        const w = Math.round(el.clientWidth)
        const hgt = Math.round(el.clientHeight)
        if (hgt <= 0) return
        setBox((prev) => (prev && Math.abs(prev.w - w) <= 1 && Math.abs(prev.h - hgt) <= 1 ? prev : { w, h: hgt }))
      }
      measure()
      if (typeof ResizeObserver === 'undefined') return undefined
      const ro = new ResizeObserver(measure)
      ro.observe(el)
      return () => ro.disconnect()
    }, [])

    const W = box ? box.w : stageW
    const H = box ? box.h : (stageH || availH)

    const L = useMemo(
      () => (W
        ? (strip
          ? layoutStrip(group.nodes, W, H, modeKey, density, layoutOpts)
          : layoutHive(group.nodes, W, availH, modeKey, H, density, layoutOpts))
        : null),
      [group, W, H, availH, modeKey, strip, density, layoutOpts],
    )

    const edges = useMemo(() => edgesOf(group), [group])

    const effMode = L ? (L.strip ? 'strip' : (L.hideMeta ? 'crowd' : modeKey)) : modeKey

    const routes = useMemo(() => {
      if (!L || !W || !H) return []
      const compact = effMode !== modeKey || modeKey === 'crowd'
      const baseLabelH = compact ? 16 : 28
      const gap = compact ? 5 : 7
      const pods = []
      for (const node of group.nodes) {
        const p = L.pos[node.id]
        if (!p) continue
        const sh = p.nameShift || 0
        const hasTel = telemetryOn && !node.isUser && !!telemetryTextOf(node, telemetryByBot)
        const labelH = baseLabelH + (hasTel ? TELEMETRY_PILL_H : 0)
        const half = Math.min(estimateLabelWidth(node, 1, telemetryOn, telemetryByBot), p.labelMax || 999) / 2
        const pad = 5
        const rect = L.hideLabels && !node.coord && !hasTel
          ? null
          : (p.labelUp
            ? { x0: p.x - half - pad + sh, x1: p.x + half + pad + sh, y0: p.y - p.pod / 2 - gap - labelH - 2, y1: p.y - p.pod / 2 - 3 }
            : { x0: p.x - half - pad + sh, x1: p.x + half + pad + sh, y0: p.y + p.pod / 2 + 3, y1: p.y + p.pod / 2 + gap + labelH + 2 })
        pods.push({ id: node.id, x: p.x, y: p.y, pod: p.pod, rect })
      }
      const out = []
      edges.forEach((edge) => {
        const a = L.pos[edge.from]
        const b = L.pos[edge.to]
        if (!a || !b) return
        const route = routeBeam(
          { id: edge.from, x: a.x, y: a.y, pod: a.pod, isCenter: a.isCenter },
          { id: edge.to, x: b.x, y: b.y, pod: b.pod, isCenter: b.isCenter },
          L, pods, W, H,
        )
        out.push({ from: edge.from, to: edge.to, kind: edge.kind, route })
      })
      return out
    }, [group, L, W, H, effMode, modeKey, edges, telemetryOn, telemetryByBot])

    const nodeById = useMemo(() => {
      const map = {}
      for (const n of group.nodes) map[n.id] = n
      return map
    }, [group])

    const activeHoverId = hoveredId && nodeById[hoveredId] ? hoveredId : null

    const connectedSet = useMemo(() => {
      if (!activeHoverId) return null
      const set = { [activeHoverId]: 1 }
      for (const e of edges) {
        if (e.from === activeHoverId) set[e.to] = 1
        if (e.to === activeHoverId) set[e.from] = 1
      }
      return set
    }, [activeHoverId, edges])

    const coord = group.nodes.find((n) => n.coord) || group.nodes[0]
    const cardTint = tintOf(coord && coord.color)
    const dark = themeName !== 'light'

    const glScene = useMemo(() => {
      if (!L || !W || !H) return null
      const showOrbit = !L.strip && (L.ringCount > 2 || (modeKey === 'solo' && L.ringCount > 0))
      return {
        width: W,
        height: H,
        dark,
        motion,
        cardTint,
        orbit: showOrbit ? { cx: L.center.x, cy: L.center.y, rx: L.rx, ry: L.ry } : null,
        corridor: L.strip && L.corridor != null ? L.corridor : null,
        pods: group.nodes.map((node) => {
          const p = L.pos[node.id]
          if (!p) return null
          const status = node.isUser ? 'user' : (node.failed ? 'failed' : (node.activeStatus || 'idle'))
          return {
            id: node.id,
            x: p.x,
            y: p.y,
            pod: p.pod,
            tint: tintOf(node.color),
            status,
            coord: !!node.coord,
            focused: activeHoverId === node.id,
            dimmed: !!(connectedSet && !connectedSet[node.id]),
          }
        }).filter(Boolean),
        beams: routes.map((item) => {
          const rel = !!(activeHoverId && (item.from === activeHoverId || item.to === activeHoverId))
          return {
            from: item.from,
            to: item.to,
            kind: item.kind,
            route: item.route,
            focused: rel,
            dimmed: !!(activeHoverId && !rel),
          }
        }),
      }
    }, [L, W, H, dark, motion, cardTint, modeKey, group, routes, activeHoverId, connectedSet])

    if (!L) return null
    const botCount = group.nodes.filter((n) => !n.isUser).length
    const waitCount = group.nodes.filter((n) => n.activeStatus === 'waiting').length
    const approvalCount = group.nodes.filter((n) => n.activeStatus === 'approval').length
    const hasCurEdge = edges.some((e) => e.kind === 'cur')
    const hasWaitEdge = edges.some((e) => e.kind === 'wait')
    const showLegend = W >= 320 && (hasCurEdge || hasWaitEdge)
    const hoveredNode = activeHoverId ? nodeById[activeHoverId] : null
    const uid = instanceId + 'dsb' + index
    const useGl = hasStageCanvas()
    const canOpenRoom = !!(onOpenSession && group.roomId)

    const denseCard = botCount >= 6 || strip || modeKey === 'crowd' || !!L.hideMeta

    return h('section', {
      className: 'dsb-task',
      'data-mode': strip ? 'strip' : (L.hideMeta ? 'crowd' : modeKey),
      'data-dense': denseCard ? 'true' : undefined,
      'data-active-group': group.id,
      style: { '--dsb-card-tint': cardTint },
    },
    h('div', { className: 'dsb-task__head' },
      h('span', { className: 'dsb-task__dot' }),
      canOpenRoom
        ? h('button', {
          type: 'button',
          className: 'dsb-task__name dsb-task__name--link',
          'data-dsbot-board-open-room': group.roomId,
          title: '打开群聊 · ' + group.label,
          'aria-label': '打开群聊 ' + group.label,
          onClick: () => onOpenSession({
            kind: 'room',
            roomId: group.roomId,
            sessionId: group.roomSessionId || group.roomId,
            key: group.roomId,
            name: group.label,
          }),
        },
        h('span', { className: 'dsb-task__name-text' }, group.label),
        h('span', { className: 'dsb-task__jump', 'aria-hidden': 'true' }, '↗'))
        : h('span', { className: 'dsb-task__name', title: group.label }, group.label),
      showLegend
        ? h('span', { className: 'dsb-task__legend', 'aria-hidden': 'true' },
          hasCurEdge ? h('span', null, h('i', { className: 'dsb-leg-cur' }), '派活') : null,
          hasWaitEdge ? h('span', null, h('i', { className: 'dsb-leg-wait' }), '等回执') : null)
        : null,
      h('span', { className: 'dsb-task__stats' },
        h('b', null, String(botCount)), 'Bot',
        waitCount ? h(Fragment, null, ' · ', h('b', { className: 'dsb-amber' }, String(waitCount)), '等待') : null,
        approvalCount ? h(Fragment, null, ' · ', h('b', { className: 'dsb-amber' }, String(approvalCount)), '待确认') : null)),
    h('div', {
      className: 'dsb-stage',
      ref,
      style: Object.assign({ '--dsb-pk': String(density) }, stageH != null ? { height: stageH } : null),
    },
      useGl
        ? h(HiveGlStage, { scene: glScene })
        : svgFallbackBeams(routes, L, W, H, strip ? 'strip' : modeKey, uid, motion),
      group.nodes.map((node) => {
        const p = L.pos[node.id]
        if (!p) return null
        return h(HivePod, {
          key: node.id,
          node,
          p,
          modeKey: effMode,
          uid,
          motion,
          hideLabels: !!L.hideLabels,
          telemetryOn,
          telemetryLoaded,
          telemetryStat: telemetryByBot ? telemetryByBot[node.id] : null,
          useGl,
          focused: activeHoverId === node.id,
          dimmed: !!(connectedSet && !connectedSet[node.id]),
          isCurrent: matchesSessionId(currentSessionId, node.id, node.sessionId),
          onHover: setHoveredId,
          onOpenSession,
        })
      }),
      hoveredNode
        ? h(HiveInspector, {
          node: hoveredNode,
          p: L.pos[hoveredNode.id],
          W,
          H,
          edges,
          nodeById,
          telemetryStat: telemetryByBot ? telemetryByBot[hoveredNode.id] : null,
          isCurrent: matchesSessionId(currentSessionId, hoveredNode.id, hoveredNode.sessionId),
        })
        : null))
  }

  // ── 组件：画布（量宽高 → 算一次自然高度并透传给子卡，不再重复计算） ──
  function HiveCanvas({ groups, modeKey, motion, themeName, telemetryOn, telemetryLoaded, telemetryByBot, currentSessionId, onOpenSession }) {
    const ref = useRef(null)
    const instanceId = useInstanceId()
    const [size, setSize] = useState({ w: 0, h: 0 })
    useLayoutEffect(() => {
      const el = ref.current
      if (!el) return undefined
      const measure = () => {
        const w = Math.round(el.clientWidth)
        const hgt = Math.round(el.clientHeight)
        setSize((prev) => (prev.w === w && prev.h === hgt ? prev : { w, h: hgt }))
      }
      measure()
      if (typeof ResizeObserver === 'undefined') return undefined
      const ro = new ResizeObserver(measure)
      ro.observe(el)
      return () => ro.disconnect()
    }, [])

    const cols = size.w >= 760 && groups.length > 1 ? 2 : 1
    const rows = Math.max(1, Math.ceil(groups.length / cols))
    const stageW = size.w ? Math.max(140, Math.floor((size.w - HIVE_PAD_X * 2 - HIVE_GAP * (cols - 1)) / cols) - 2) : 0
    const availH = size.h ? Math.max(120, Math.floor((size.h - HIVE_PAD_Y - HIVE_GAP * (rows - 1)) / rows) - HIVE_HEAD_H) : 0
    const density = stageW ? densityOf(modeKey, stageW) : 1
    const layoutOpts = useMemo(
      () => (telemetryOn ? { showTelemetry: true, telemetryByBot } : null),
      [telemetryOn, telemetryByBot],
    )
    const naturalHeights = useMemo(
      () => (stageW ? groups.map((g) => layoutHive(g.nodes, stageW, availH, modeKey, 0, density, layoutOpts).height) : []),
      [groups, stageW, availH, modeKey, density, layoutOpts],
    )
    const naturals = useMemo(
      () => naturalHeights.map((hgt) => hgt + HIVE_HEAD_H),
      [naturalHeights],
    )
    const compact = groups.length === 1 && density < 0.999 && !!size.h && naturals.length === 1 && naturals[0] < (size.h - HIVE_PAD_Y) * 0.62
    const fill = groups.length === 1 && !compact && singleTaskFills(naturals[0], size.h)
    const cardAvailH = compact ? Math.max(120, naturals[0] - HIVE_HEAD_H) : availH
    const budget = useMemo(() => {
      if (fill || !size.h || groups.length < 2 || !naturals.length) return null
      const rowNeed = []
      for (let r = 0; r < rows; r++) {
        let m = 0
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c
          if (i < groups.length) m = Math.max(m, naturals[i])
        }
        rowNeed.push(m)
      }
      const need = rowNeed.reduce((a, b) => a + b, 0) + (rows - 1) * HIVE_GAP
      if (need <= size.h - HIVE_PAD_Y + 1) return null
      const free = size.h - HIVE_PAD_Y - (rows - 1) * HIVE_GAP
      if (cols === 1) {
        const weights = groups.map((g) => Math.pow(g.nodes.length, 0.7))
        const total = weights.reduce((a, b) => a + b, 0)
        return weights.map((w) => Math.floor((free * w) / total))
      }
      return groups.map(() => Math.floor(free / rows))
    }, [fill, size.h, groups, naturals, rows, cols])

    return h('div', {
      className: 'dsb-canvas',
      ref,
      'data-cols': String(cols),
      'data-fill': fill ? 'true' : 'false',
      'data-center': compact ? 'true' : 'false',
      'data-empty': groups.length ? 'false' : 'true',
    },
    groups.length
      ? groups.map((group, i) => h(HiveCard, {
        key: group.id,
        group,
        index: i,
        stageW,
        availH: cardAvailH,
        budget: budget ? budget[i] : null,
        fill,
        modeKey,
        density,
        motion,
        themeName,
        telemetryOn,
        telemetryLoaded,
        telemetryByBot,
        currentSessionId,
        onOpenSession,
        instanceId,
        naturalFromParent: compact ? null : naturalHeights[i],
      }))
      : h(HiveEmpty))
  }

  function HiveEmpty() {
    return h('div', { className: 'dsb-empty' },
      h('div', { className: 'dsb-empty__orbit' }),
      h('div', null,
        h('div', { className: 'dsb-empty__core' }, h(BrandGlyph, { size: 22, stroke: 1.6 })),
        h('div', { className: 'dsb-empty__title' }, '全员待命'),
        h('div', { className: 'dsb-empty__sub' }, '在会话里 @ 一个 Bot，星轨就会亮起来')))
  }

  // ── 组件：HUD / 页签 / 待机坞 ──
  const HiveHud = memo(function HiveHud({
    groups, botTotal, waiting, approvalCount, idleCount, stale, themeName, motionOn,
    telemetryOn, teamTokens, onToggleTelemetry, onToggleTheme, onToggleMotion,
  }) {
    const waitAndApprove = waiting + (approvalCount || 0)
    const working = Math.max(0, botTotal - waitAndApprove)
    return h('div', { className: 'dsb-hud' },
      h('div', { className: 'dsb-hud__brand' }, h(BrandGlyph, { size: 18 })),
      h('div', { style: { minWidth: 0 } },
        h('div', { className: 'dsb-hud__title' },
          'Starboard',
          h('span', {
            className: 'dsb-hud__live',
            'data-stale': stale ? 'true' : 'false',
            title: stale ? '数据已陈旧，下一轮自动重试' : '数据已同步',
          })),
        h('div', { className: 'dsb-hud__sub', 'aria-live': 'polite', 'aria-atomic': 'true' },
          h('span', null, h('b', null, String(groups)), ' 个任务'),
          h('span', null, '· ', h('b', null, String(botTotal)), ' Bot 在岗'),
          waiting ? h('span', null, '· ', h('b', { className: 'dsb-amber' }, String(waiting)), ' 等待') : null,
          approvalCount ? h('span', null, '· ', h('b', { className: 'dsb-amber' }, String(approvalCount)), ' 待确认') : null,
          telemetryOn && teamTokens > 0
            ? h('span', { className: 'dsb-hud__tok' }, '今日 ', h('b', { className: 'dsb-tok-sum' }, formatTokensShort(teamTokens)), ' tok')
            : null)),
      h('div', { className: 'dsb-hud__actions' },
        // Issue #4：放在日/夜切换前面，一键开启/关闭头像下方的 AI 模型与 Token 消耗显示
        onToggleTelemetry
          ? h('button', {
            type: 'button',
            className: 'dsb-hud__btn',
            'data-dsbot-board-telemetry-btn': '1',
            onClick: onToggleTelemetry,
            title: telemetryOn ? '隐藏模型与 Token' : '显示模型与 Token',
            'aria-label': telemetryOn ? '隐藏模型与 Token' : '显示模型与 Token',
            'aria-pressed': telemetryOn ? 'true' : 'false',
            'data-active': telemetryOn ? 'true' : 'false',
          }, h(HudIcon, { name: 'telemetry', size: 15 }))
          : null,
        h('button', {
          type: 'button', className: 'dsb-hud__btn', onClick: onToggleTheme,
          title: themeName === 'dark' ? '切换浅色' : '切换深色',
          'aria-label': themeName === 'dark' ? '切换浅色' : '切换深色',
        }, h(HudIcon, { name: themeName === 'dark' ? 'sun' : 'moon', size: 15 })),
        h('button', {
          type: 'button', className: 'dsb-hud__btn', onClick: onToggleMotion,
          title: motionOn ? '暂停动效' : '开启动效',
          'aria-label': motionOn ? '暂停动效' : '开启动效',
          'aria-pressed': motionOn ? 'true' : 'false',
          'data-active': motionOn ? 'true' : 'false',
        }, h(HudIcon, { name: motionOn ? 'motion' : 'still', size: 15 }))),
      h('div', { className: 'dsb-hud__meter', 'aria-hidden': 'true' },
        working ? h('i', { className: 'dsb-m-work', style: { flex: working } }) : null,
        waitAndApprove ? h('i', { className: 'dsb-m-wait', style: { flex: waitAndApprove } }) : null,
        h('i', { className: 'dsb-m-idle', style: { flex: Math.max(1, idleCount) } })))
  })

  const HiveTabs = memo(function HiveTabs({ options, scope, onSelect }) {
    return h('div', { className: 'dsb-tabs', role: 'group', 'aria-label': '按活跃任务筛选' },
      h('button', {
        type: 'button', className: 'dsb-tab', onClick: () => onSelect('all'),
        'aria-pressed': scope === 'all' ? 'true' : 'false',
        style: { '--dsb-tint': '124,141,255' },
      }, h('i'), '全部'),
      options.map((item) => h('button', {
        key: item.id, type: 'button', className: 'dsb-tab', onClick: () => onSelect(item.id),
        'aria-pressed': scope === item.id ? 'true' : 'false',
        title: item.label,
        style: { '--dsb-tint': item.tint || '124,141,255' },
      }, h('i'), item.label)))
  })

  const HiveDock = memo(function HiveDock({ bots, motion, density, telemetryOn, telemetryByBot, currentSessionId, onOpenSession }) {
    const [hoveredBotId, setHoveredBotId] = useState(null)
    const d = density == null ? 1 : density
    const glyphSize = Math.round(18 * d)
    const boxSize = Math.round(20 * d)
    const hoveredBot = hoveredBotId ? bots.find((b) => b.id === hoveredBotId) : null
    const hoveredStat = hoveredBot && telemetryByBot ? telemetryByBot[hoveredBot.id] : null

    return h('div', { className: 'dsb-dock', 'data-dsbot-board-dock': '' },
      h('div', { className: 'dsb-dock__head' },
        h('span', null, '待命 ', h('b', null, String(bots.length)), hoveredBot ? '' : ' · 随时可派活'),
        hoveredBot
          ? h('span', { className: 'dsb-dock__probe' },
            hoveredBot.name,
            hoveredBot.modelShort ? ' · ' + hoveredBot.modelShort : '',
            hoveredStat && hoveredStat.tokens > 0
              ? h(Fragment, null, ' · ', h('span', { className: 'dsb-tok-sum' }, formatTokensShort(hoveredStat.tokens) + ' tok'))
              : '')
          : null),
      h('div', { className: 'dsb-dock__row' }, bots.map((bot, i) => {
        const avatar = bot.avatar || {}
        const mark = avatar.shape ? characterMarkupOf(avatar.shape, glyphSize) : null
        const glyph = mark
          ? h('svg', {
            width: glyphSize, height: glyphSize, viewBox: '-50 -50 100 100', 'aria-hidden': 'true', focusable: 'false',
            style: { width: glyphSize, height: glyphSize, display: 'block', flex: '0 0 auto' },
          },
            renderCharacter(h, {
              def: mark.def, id: mark.id, r: 50, color: bot.color,
              uid: 'dsbdock' + i, status: 'idle', reducedMotion: true, active: false,
              seed: bot.name, nodeKey: bot.id,
              simple: true,
            }))
          : h('span', { className: 'dsb-dock__letter' }, String(bot.name || '?').slice(0, 1))
        const inner = avatar.image
          ? h(AvatarImg, {
            src: avatar.image,
            alt: '',
            style: { width: boxSize, height: boxSize, borderRadius: '50%', objectFit: 'cover', display: 'block' },
            fallback: glyph,
          })
          : glyph
        const stat = telemetryByBot ? telemetryByBot[bot.id] : null
        const isCurrent = matchesSessionId(currentSessionId, bot.id, bot.sessionId)
        const titleParts = [bot.name, '待命']
        if (bot.model) titleParts.push(bot.model)
        if (telemetryOn && stat && stat.tokens > 0) titleParts.push('今日 ' + formatTokensShort(stat.tokens) + ' tok')
        return h('button', {
          key: bot.id,
          type: 'button',
          className: 'dsb-dock__item' + (isCurrent ? ' dsb-dock__item--current' : ''),
          'aria-current': isCurrent ? 'page' : undefined,
          title: titleParts.join(' · '),
          'aria-label': '打开 ' + bot.name + ' 的会话',
          onMouseEnter: () => setHoveredBotId(bot.id),
          onMouseLeave: () => setHoveredBotId((prev) => (prev === bot.id ? null : prev)),
          onFocus: () => setHoveredBotId(bot.id),
          onBlur: () => setHoveredBotId((prev) => (prev === bot.id ? null : prev)),
          onClick: () => {
            if (onOpenSession) {
              onOpenSession({
                kind: 'bot',
                botId: bot.id,
                sessionId: bot.sessionId || bot.id,
                key: bot.id,
                name: bot.name,
              })
            }
          },
        }, h('span', { className: 'dsb-dock__glyph' }, inner))
      })))
  })

  function HiveSkeleton() {
    return h('div', { className: 'dsb-skeleton', 'data-dsbot-board-skeleton': '' },
      h('div', { className: 'dsb-skeleton__row', style: { width: '42%', height: 14 } }),
      h('div', { className: 'dsb-skeleton__row', style: { width: '100%', height: 1, opacity: 0.5 } }),
      h('div', { className: 'dsb-skeleton__stage' },
        h('div', { className: 'dsb-skeleton__dot', style: { left: '18%', top: '22%', width: 72, height: 72 } }),
        h('div', { className: 'dsb-skeleton__dot', style: { right: '16%', top: '48%', width: 88, height: 88 } }),
        h('div', { className: 'dsb-skeleton__dot', style: { left: '46%', top: '68%', width: 64, height: 64 } })),
      h('div', { className: 'dsb-skeleton__row', style: { width: '100%', height: 44 } }))
  }

  function HiveError({ message, onRetry }) {
    return h('div', { className: 'dsb-error' },
      h('div', { className: 'dsb-error__box' },
        h('div', { className: 'dsb-error__icon' }, h(HudIcon, { name: 'alert', size: 24 })),
        h('div', { className: 'dsb-error__title' }, '数据通道没通'),
        h('div', { className: 'dsb-error__msg' }, message),
        h('button', { type: 'button', className: 'dsb-retry', onClick: onRetry },
          h(HudIcon, { name: 'refresh', size: 14 }), '重试')))
  }

  function isDomNodeHidden(el) {
    if (!el || typeof window === 'undefined' || typeof window.getComputedStyle !== 'function') return false
    if (typeof el.getBoundingClientRect === 'function') {
      const r = el.getBoundingClientRect()
      if (r.width > 0 || r.height > 0) return false
    }
    let cur = el
    while (cur && cur.nodeType === 1) {
      if (cur.hidden) return true
      const cs = window.getComputedStyle(cur)
      if (cs && (cs.display === 'none' || cs.visibility === 'hidden')) return true
      cur = cur.parentElement
    }
    return false
  }

  // ── 根组件 ──
  function BoardView(props) {
    const {
      active, phase, message, board, bots, models, defaultModel, failed, privateUnavailable, lastChecked, lastUpdated, getLastChecked,
      themeName, themeVars, onToggleTheme, motionOn, onToggleMotion,
      telemetryOn, onToggleTelemetry, telemetry, currentSessionId,
      scope, onSelectScope, onRetry, onOpenSession, onDomVisibleChange,
    } = props
    const vars = Object.assign({}, HIVE_VARS[themeName] || HIVE_VARS.dark, themeVars || {})
    const rootRef = useRef(null)
    const [panelW, setPanelW] = useState(0)
    useLayoutEffect(() => {
      const el = rootRef.current
      if (!el) return undefined
      let lastVisible = null
      const reportVis = () => {
        if (typeof onDomVisibleChange !== 'function') return
        const vis = !isDomNodeHidden(el)
        if (vis !== lastVisible) {
          lastVisible = vis
          onDomVisibleChange(vis)
        }
      }
      const measure = () => {
        const w = Math.round(el.clientWidth)
        setPanelW((prev) => (prev === w ? prev : w))
        reportVis()
      }
      measure()
      const cleanups = []
      if (typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(measure)
        ro.observe(el)
        cleanups.push(() => ro.disconnect())
      }
      if (typeof IntersectionObserver !== 'undefined') {
        const io = new IntersectionObserver(() => reportVis(), { threshold: 0 })
        io.observe(el)
        cleanups.push(() => io.disconnect())
      }
      return () => { for (const fn of cleanups) fn() }
    }, [onDomVisibleChange])

    const chromeK = chromeDensityOf(panelW)
    const reduced = useMemo(() => {
      try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) } catch (error) { return false }
    }, [])
    // 当面板切到其他标签页或隐藏时（keepMounted），同步暂停 WebGL 渲染与 CSS 动效，确保后台 0% CPU/GPU
    const motion = motionOn !== false && !reduced && active !== false
    const showTelemetry = telemetryOn === true
    const telemetryLoaded = !!(telemetry && telemetry.loaded === true)
    const telemetryByBot = telemetry && telemetry.byBot ? telemetry.byBot : null
    const teamTokens = telemetry && typeof telemetry.teamTotal === 'number' ? telemetry.teamTotal : 0
    const groups = (board && board.groups) || []
    const visible = scope === 'all' ? groups : groups.filter((g) => g.id === scope)
    const modeKey = visible.length >= 3 ? 'crowd' : visible.length === 2 ? 'duo' : 'solo'

    const catalogMap = useMemo(() => {
      const map = new Map()
      for (const entry of (Array.isArray(models) ? models : [])) {
        if (!entry || typeof entry !== 'object') continue
        if (entry.ref) map.set(String(entry.ref), entry)
        if (entry.id && !map.has(String(entry.id))) map.set(String(entry.id), entry)
      }
      return map
    }, [models])

    const activeIds = useMemo(() => {
      const set = {}
      for (const g of groups) for (const n of g.nodes) if (!n.isUser) set[n.id] = 1
      return set
    }, [groups])

    const idle = useMemo(() => {
      const list = (bots || []).filter((b) => !activeIds[b.id])
      return list.map((b) => {
        let look = null
        try { look = hostLookOf(b) } catch (e) {}
        const m = localModelInfo(b, catalogMap, defaultModel)
        return {
          ...b,
          ...(look ? { color: look.color, avatar: { ...(b.avatar || {}), shape: look.shape } } : {}),
          ...(m.name ? { model: m.name, modelShort: m.short, modelRef: m.ref, providerName: m.provider } : {}),
        }
      })
    }, [bots, activeIds, catalogMap, defaultModel])

    const botTotal = board ? board.activeCount : 0
    const waiting = board ? board.waitingCount : 0
    const approvalCount = board && typeof board.approvalCount === 'number'
      ? board.approvalCount
      : groups.reduce((acc, g) => acc + g.nodes.filter((n) => n.activeStatus === 'approval').length, 0)
    const liveChecked = typeof getLastChecked === 'function' ? getLastChecked() : 0
    const freshAt = Math.max(lastChecked || 0, lastUpdated || 0, liveChecked || 0)
    const stale = phase === 'ok' && (failed > 0 || (freshAt > 0 && Date.now() - freshAt > 15000))
    const tabOptions = useMemo(() => groups.map((g) => {
      const coord = g.nodes.find((n) => n.coord) || g.nodes[0]
      return { id: g.id, label: g.label, tint: tintOf(coord && coord.color) }
    }), [groups])

    let content
    if (phase === 'loading') {
      content = h(HiveSkeleton)
    } else if (phase === 'error') {
      content = h(HiveError, { message, onRetry })
    } else {
      content = h(HiveCanvas, {
        groups: visible,
        modeKey,
        motion,
        themeName,
        telemetryOn: showTelemetry,
        telemetryLoaded,
        telemetryByBot,
        currentSessionId,
        onOpenSession,
      })
    }

    return h('div', {
      className: 'dsb-root' + (motion ? '' : ' dsb-motion-off'),
      ref: rootRef,
      style: Object.assign({}, vars, { '--dsb-k': String(chromeK) }),
      'data-dsbot-board-shell': '',
      'data-telemetry': showTelemetry ? 'on' : 'off',
    },
    phase === 'ok'
      ? h(HiveHud, {
        groups: groups.length,
        botTotal,
        waiting,
        approvalCount,
        idleCount: idle.length,
        stale,
        themeName,
        motionOn: motionOn !== false,
        telemetryOn: showTelemetry,
        teamTokens,
        onToggleTelemetry,
        onToggleTheme,
        onToggleMotion,
      })
      : null,
    phase === 'ok' && groups.length > 1
      ? h(HiveTabs, { options: tabOptions, scope, onSelect: onSelectScope })
      : null,
    phase === 'ok' && failed
      ? h('div', { className: 'dsb-banner', role: 'status' },
        h(HudIcon, { name: 'alert', size: 13 }), '部分空间读取失败，正在自动重试')
      : null,
    phase === 'ok' && !failed && privateUnavailable && groups.some((g) => !g.roomId)
      ? h('div', { className: 'dsb-banner', role: 'status', 'data-dsbot-board-private-warn': '1' },
        h(HudIcon, { name: 'alert', size: 13 }), '私聊委派通道未启用（404）：请在 DS Bot 插件管理中确认 Starboard 数据插件已授权')
      : null,
    content,
    phase === 'ok' && idle.length
      ? h(HiveDock, { bots: idle, motion, density: chromeK, telemetryOn: showTelemetry, telemetryByBot, currentSessionId, onOpenSession })
      : null)
  }

  // 供回归测试直接驱动纯布局/布线/状态与几何函数（不依赖 DOM）
  BoardView.__hive = {
    HIVE_MODES, HIVE_STATUS_TEXT, naturalWidthOf, densityOf, chromeDensityOf,
    edgesOf, anglesFor, evenAngles, minSpacing, estimateLabelWidth, telemetryTextOf, formatTokensShort,
    resolveLabels, layoutHive, layoutStrip, routeBeam, curveLength, pointAt, collides, singleTaskFills,
    tessellateBezier: typeof tessellateBezier === 'function' ? tessellateBezier : null,
    buildStageGeometry: typeof buildStageGeometry === 'function' ? buildStageGeometry : null,
  }
  return BoardView
}

      return { createBoardView, hiveStyleText, hostLookOf }
    })()
    // hostLookOf 要给数据层用：节点和待机坞的头像必须跟宿主 ds-bot 的 lookOf() 同一套派生
    const { createBoardView, hiveStyleText, hostLookOf } = boardViewModule

    // 全局聚合（群 + 私聊）
    const listOf = (v) => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : [])
    const pick = (obj, keys, fallback) => {
      for (const key of keys) {
        const value = obj ? obj[key] : undefined
        if (value !== undefined && value !== null && value !== '') return value
      }
      return fallback
    }
// 全局聚合：把「所有群」+「所有 Bot 私聊」的协作拼成一条统一事件流。
// 由 .build-client.cjs 内联；不能有 import/export。

// 一个会话的一条消息 → 统一事件。
// source 字段来自 room-chat / chat 的行：{ id, kind, botId, name, text, time, sessionId, turn, messageId }
function toBoardEvent(row, ctx) {
  const kind = String(pick(row, ['kind'], 'message'))
  const text = String(pick(row, ['text', 'body'], ''))
  const botId = String(pick(row, ['botId', 'bot', 'fromId'], '') || '')
  const name = pick(row, ['name', 'who'], '') || ''
  const seq = pick(row, ['seq'], null)
  const mid = pick(row, ['messageId', 'id'], null)
  const isUser = kind === 'user' || (!botId && /^user$/i.test(name))
  return {
    key: ctx.scope + '|' + (mid == null ? ctx.i : mid),
    scope: ctx.scope,          // 'room:<id>' 或 'bot:<id>'
    scopeLabel: ctx.scopeLabel,
    kind,
    botId,
    name: isUser ? 'User' : name,
    isUser,
    text,
    time: pick(row, ['time', 'at'], null),
    turn: pick(row, ['turn'], null),
    messageId: mid,
    seq: seq == null ? ctx.i : seq,
    order: ctx.order + ctx.i,  // 跨会话的稳定排序：先群后私聊，各自按行序
  }
}

// @ 提及：从文本里解析出被叫到的名字，供画边使用。
// 关键：名字允许含空格（Lead Bot、Software Engineer），所以不能按空白切词。
// 做法是「长名字优先」在原文里直接找 @名字，找到多长的就吃多长，剩下才按短名匹配。
function mentionsOf(text, names) {
  const out = []
  const source = String(text || '')
  const list = (names || []).filter(Boolean)
  if (!list.length) return out
  // 长的排前面：@Software Engineer 必须先于 @Software 被吃掉。
  const ordered = list.slice().sort((a, b) => b.length - a.length)
  let rest = source
  for (const name of ordered) {
    const token = '@' + name
    if (!rest.includes(token)) continue
    // 还要求后面不是紧跟一个会把它变成更长名字的字符。
    let idx = rest.indexOf(token)
    let taken = 0
    while (idx >= 0) {
      const after = rest.charAt(idx + token.length)
      const isBoundary = !after || /[\s@，,。:：;；!！?？、.]/.test(after)
      if (isBoundary) {
        out.push(name)
        taken++
        rest = rest.slice(0, idx) + rest.slice(idx + token.length)
      }
      idx = rest.indexOf(token, idx + 1)
      if (idx < 0) break
    }
    if (taken) continue
  }
  return out
}

// 头像派生统一走 characters-view.js 的 hostLookOf()（与宿主 ds-bot 的 lookOf() 同一套 id 哈希），
// 以前那套"按名字派生 + localStorage 注册表避让"会让同一个 bot 在看板和宿主列表里长成两只，已整体废弃。

// 全局快照 → 组件输入（nodes + messages）。
// snapshot: { bots, rooms, roomItems: {roomId: rows}, botItems: {botId: rows} }
function buildGlobalBoard(snapshot, opts) {
  const options = opts || {}
  const includePrivate = options.includePrivate !== false
  const bots = listOf(snapshot.bots)
  const rooms = listOf(snapshot.rooms)
  const roomItems = snapshot.roomItems || {}
  const botItems = snapshot.botItems || {}

  const botById = new Map(bots.map((b) => [b.id, b]))
  const events = []
  let order = 0

  for (const room of rooms) {
    const rows = listOf(roomItems[room.id])
    const label = room.name || room.id
    rows.forEach((row, i) => {
      events.push(toBoardEvent(row, { scope: 'room:' + room.id, scopeLabel: label, order, i }))
    })
    order += rows.length
  }
  if (includePrivate) {
    for (const bot of bots) {
      const rows = listOf(botItems[bot.id])
      if (!rows.length) continue
      const label = (bot.name || bot.id) + ' · 私聊'
      rows.forEach((row, i) => {
        events.push(toBoardEvent(row, { scope: 'bot:' + bot.id, scopeLabel: label, order, i }))
      })
      order += rows.length
    }
  }
  // 排序必须按消息时间，不能按「先群后私聊」的遍历顺序：
  // 否则一条更旧的私聊会拿到更大的下标，被当成当前消息，回放和状态全错。
  // 没有时间戳的（或时间相同）才用遍历顺序兜底。
  const timeOf = (e) => {
    const t = e.time
    if (typeof t === 'number' && Number.isFinite(t)) return t
    if (typeof t === 'string') {
      const parsed = Date.parse(t)
      if (Number.isFinite(parsed)) return parsed
    }
    return null
  }
  events.sort((a, b) => {
    const ta = timeOf(a), tb = timeOf(b)
    if (ta != null && tb != null && ta !== tb) return ta - tb
    // 一方没有时间：保持遍历顺序（不能把未知时间当成最早）。
    if (ta == null && tb != null) return a.order - b.order
    if (tb == null && ta != null) return a.order - b.order
    return a.order - b.order
  })

  // 节点：所有发过言或只被提及的 Bot + User。空会话且未被提及的 Bot 不占版面。
  const seen = new Set()
  for (const event of events) if (event.botId) seen.add(event.botId)
  const hasUser = events.some((event) => event.isUser)
  // 提及候选必须包含 User：Bot 回 @User 也是一条协作边，漏了它这条边就消失了。
  const names = bots.map((bot) => bot.name).filter(Boolean)
  if (hasUser) names.push('User')
  const mentionedNames = new Set()
  for (const event of events) {
    for (const target of mentionsOf(event.text, names)) mentionedNames.add(target)
  }
  for (const bot of bots) {
    if (bot.name && mentionedNames.has(bot.name)) seen.add(bot.id)
  }

  const nodes = []
  for (const id of seen) {
    const bot = botById.get(id)
    if (!bot) continue
    // 头像三件套一律走 hostLookOf：跟宿主 ds-bot 的 lookOf() 同一套派生。
    const look = hostLookOf(bot)
    const botName = bot.name || String(id).slice(0, 8)
    nodes.push({
      id, key: id,
      name: botName,
      color: look.color,
      shape: look.shape,
      failed: bot.blocked !== undefined || bot.failed === true,
      ...(look.image ? { avatar: { image: look.image } } : {}),
      coord: false,
    })
  }
  if (hasUser) nodes.push({ id: '__user__', key: '__user__', name: 'User', isUser: true })

  // 主控：发出最多跨 Bot 指令的那个，标 coord。
  const askCount = new Map()
  for (const e of events) {
    if (!e.botId) continue
    const targets = mentionsOf(e.text, names)
    if (targets.length) askCount.set(e.botId, (askCount.get(e.botId) || 0) + targets.length)
  }
  let topId = null, topCount = 0
  for (const [id, count] of askCount) if (count > topCount) { topId = id; topCount = count }
  for (const node of nodes) node.coord = node.id === topId

  // 消息：seq 必须是全局顺序，不能沿用会话内序号——否则新私聊的 seq=0 会排到老群 seq=100 前面，
  // 回放和当前边都会错。原始序号另存 sourceSeq。
  const messages = events.map((e, i) => ({
    seq: i,
    sourceSeq: e.seq,
    who: e.name,
    botId: e.botId,
    text: e.text,
    // @ 解析对所有人一视同仁：User 也在候选里，Bot 回 @User 才不会丢边。
    to: mentionsOf(e.text, names),
    scope: e.scope,
    scopeLabel: e.scopeLabel,
    time: e.time,
  }))

  const scopeOptions = []
  const scopeIds = new Set()
  for (const event of events) {
    if (scopeIds.has(event.scope)) continue
    scopeIds.add(event.scope)
    scopeOptions.push({ id: event.scope, label: event.scopeLabel })
  }

  return {
    nodes,
    messages,
    scopes: [...new Set(events.map((event) => event.scopeLabel))],
    scopeOptions,
  }
}


// 活跃任务聚合：只把正在工作或等待协作的 Bot 放进看板，并按任务连成独立图簇。
// 数据来自 state.work / state.activity；聊天记录只取活跃空间最近的上下文。

function activeBoardTime(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string') {
    const parsed = Date.parse(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return null
}

function activeRoomIdsOf(work) {
  const ids = new Set(Object.keys(work.rooms || {}))
  for (const info of Object.values(work.bots || {})) if (info.roomId) ids.add(info.roomId)
  for (const roomId of listOf(work.activeRooms)) ids.add(roomId)
  for (const info of Object.values(work.waiting || {})) {
    for (const item of listOf(info.waits)) if (item.room) ids.add(item.room)
  }
  return [...ids]
}

function activeBotIdsOf(work, activity) {
  const ids = new Set(Object.keys(work.bots || {}))
  for (const items of Object.values(work.rooms || {})) {
    for (const item of listOf(items)) if (item.botId) ids.add(item.botId)
  }
  for (const item of listOf(work.approvals)) {
    if (item && item.answerable !== false && item.botId) ids.add(item.botId)
  }
  for (const item of listOf(work.paused)) {
    if (item && item.botId) ids.add(item.botId)
  }
  for (const [botId, status] of Object.entries(activity || {})) {
    if (status === 'working' || status === 'thinking' || status === 'waiting' || status === 'alert') ids.add(botId)
  }
  for (const call of listOf(work.privateDelegations)) {
    if (call.callerBotId) ids.add(call.callerBotId)
    if (call.calleeBotId) ids.add(call.calleeBotId)
  }
  for (const [ownerId, info] of Object.entries(work.waiting || {})) {
    ids.add(ownerId)
    for (const targetId of listOf(info.bots)) ids.add(targetId)
    for (const callerId of listOf(info.for)) ids.add(callerId)
  }
  return [...ids]
}

function boardBotIdAliases(bots) {
  const aliases = new Map()
  for (const bot of listOf(bots)) {
    const id = String(bot.id || '')
    if (!id) continue
    aliases.set(id, id)
    aliases.set(id.replace(/^session-/, ''), id)
  }
  return aliases
}

function resolveBoardBotId(id, aliases) {
  if (id == null) return null
  return aliases.get(String(id)) || null
}

// `state` 的 unchanged 回答只带实时 work/activity，不再重复 bots/rooms/models。
// 看板必须沿用上一次完整回答的清单，否则活跃 ID 会被误判为未知 Bot，模型目录也会丢失。
function boardBaseFromState(state, cached) {
  if (state && state.unchanged === true && cached) return cached
  const models = listOf(state && state.models)
  const defaultModel = (state && state.prefs && state.prefs.defaultBotModel)
    || (state && state.defaultModel)
    || (state && state.profileDefaultModel)
    || (cached && cached.defaultModel)
    || ''
  return {
    bots: listOf(state && state.bots),
    rooms: listOf(state && state.rooms),
    models: models.length > 0 ? models : listOf(cached && cached.models),
    defaultModel,
  }
}

function modelCatalogIndex(models) {
  const index = new Map()
  for (const entry of listOf(models)) {
    if (!entry || typeof entry !== 'object') continue
    if (entry.ref) index.set(String(entry.ref), entry)
    if (entry.id && !index.has(String(entry.id))) index.set(String(entry.id), entry)
  }
  return index
}

function stripModelProvider(ref) {
  const text = String(ref || '').trim()
  if (!text) return ''
  const slash = text.indexOf('/')
  return slash >= 0 ? text.slice(slash + 1) : text
}

function providerPrefixOf(ref) {
  const text = String(ref || '').trim()
  const slash = text.indexOf('/')
  return slash > 0 ? text.slice(0, slash) : ''
}

function compactModelLabel(name) {
  let text = stripModelProvider(name)
  if (!text) return ''
  // 去掉 "Step 5 · StepFun (China)" / "DeepSeek V4.1 Flash · Open Design" 中的中间点供应商后缀
  const dotIdx = text.indexOf(' · ')
  if (dotIdx >= 3) text = text.slice(0, dotIdx).trim()
  // 去掉冗长尾随括号里的供应商后缀，例如 "DeepSeek V4.1 Flash Eco (OpenDesign)" → "DeepSeek V4.1 Flash Eco"
  const trimmed = text.replace(/\s*\([^)]{2,36}\)\s*$/, '').trim()
  if (trimmed.length >= 4) text = trimmed
  return text
}

function resolveBotModel(bot, catalogIndex, defaultModel) {
  const rawRef = String(
    (bot && (bot.model || bot.appliedModel))
    || defaultModel
    || '',
  ).trim()
  const idx = catalogIndex instanceof Map ? catalogIndex : modelCatalogIndex(catalogIndex)
  const entry = rawRef ? (idx.get(rawRef) || idx.get(stripModelProvider(rawRef))) : null
  const engine = bot && typeof bot.engine === 'string' ? bot.engine.trim() : ''
  const fullName = String((entry && entry.name) || stripModelProvider(rawRef) || engine || '').trim()
  const provider = String((entry && entry.providerName) || providerPrefixOf(rawRef) || '').trim()
  return {
    ref: rawRef,
    name: fullName,
    short: compactModelLabel(fullName),
    provider,
    engine,
  }
}

function formatCompactTokens(count) {
  if (typeof count !== 'number' || !Number.isFinite(count) || count < 0) return ''
  if (count === 0) return '0'
  const trim = (value) => {
    const text = value >= 100 ? value.toFixed(0) : value >= 10 ? value.toFixed(1) : value.toFixed(2)
    return text.includes('.') ? text.replace(/\.?0+$/, '') : text
  }
  const units = [[1e9, 'B'], [1e6, 'M'], [1e3, 'K']]
  for (const [size, unit] of units) {
    if (count >= size * 0.9995) return trim(count / size) + unit
  }
  return String(Math.round(count))
}

function summarizeUsageByBot(usageView, bots) {
  const byBot = {}
  let teamTotal = 0
  if (!usageView || typeof usageView !== 'object') return { byBot, teamTotal }
  const owners = listOf(usageView.owners)
  const rows = listOf(usageView.rows)
  const aliases = boardBotIdAliases(bots)

  const ownerToBotId = new Map()
  owners.forEach((owner, index) => {
    if (!owner || owner.kind !== 'bot') return
    const rawId = owner.id || owner.key
    if (!rawId) return
    const canonical = resolveBoardBotId(rawId, aliases) || String(rawId)
    ownerToBotId.set(index, canonical)
  })

  for (const row of rows) {
    if (!Array.isArray(row) || row.length < 8) continue
    const botId = ownerToBotId.get(row[1])
    if (!botId) continue
    const rawIn = Number(row[4]) || 0
    const cacheRead = Number(row[5]) || 0
    const cacheWrite = Number(row[6]) || 0
    const output = Number(row[7]) || 0
    const calls = Number(row[8]) || 0
    const input = rawIn + cacheWrite
    const total = input + cacheRead + output
    if (total <= 0 && calls <= 0) continue
    let acc = byBot[botId]
    if (!acc) {
      acc = { total: 0, input: 0, cacheRead: 0, output: 0, calls: 0, cacheHitPct: 0 }
      byBot[botId] = acc
    }
    acc.total += total
    acc.input += input
    acc.cacheRead += cacheRead
    acc.output += output
    acc.calls += calls
    teamTotal += total
  }
  for (const acc of Object.values(byBot)) {
    const prompt = acc.input + acc.cacheRead
    acc.cacheHitPct = prompt > 0 ? Math.round((acc.cacheRead / prompt) * 100) : 0
  }
  return { byBot, teamTotal }
}

function summarizeRunStats(values) {
  if (!values || typeof values !== 'object') return null
  const usage = values.tokenUsage
  const pressure = values.contextPressure
  const stats = values.sessionStats
  const rawIn = Number(usage && usage.uncachedInputTokens) || 0
  const cacheRead = Number(usage && usage.cacheReadTokens) || 0
  const cacheWrite = Number(usage && usage.cacheWriteTokens) || 0
  const output = Number(usage && usage.outputTokens) || 0
  const input = rawIn + cacheWrite
  const sessionTokens = input + cacheRead + output
  const prompt = input + cacheRead
  const cacheHitPct = prompt > 0 ? Math.round((cacheRead / prompt) * 100) : 0

  let contextPct = null
  let contextUsed = null
  let contextWindow = null
  const used = pressure && (pressure.projectedTokens != null ? pressure.projectedTokens : pressure.pressureTokens)
  if (typeof used === 'number' && Number.isFinite(used) && pressure && pressure.contextWindow > 0) {
    contextUsed = used
    contextWindow = pressure.contextWindow
    contextPct = Math.min(100, Math.round((used / pressure.contextWindow) * 100))
  }
  let tokPerSec = null
  if (stats && stats.decodeMs > 0 && stats.decodeTokens > 0) {
    const speed = stats.decodeTokens / (stats.decodeMs / 1000)
    tokPerSec = speed >= 10 ? Math.round(speed) : Math.round(speed * 10) / 10
  }
  if (sessionTokens <= 0 && contextPct == null && tokPerSec == null) return null
  return { sessionTokens, input, cacheRead, output, cacheHitPct, contextPct, contextUsed, contextWindow, tokPerSec }
}

function mergeBotTelemetry(usageEntry, runEntry) {
  if (!usageEntry && !runEntry) return null
  const todayTokens = usageEntry ? usageEntry.total : 0
  const sessionTokens = runEntry ? runEntry.sessionTokens : 0
  const tokens = Math.max(todayTokens, sessionTokens)
  const useSessionBreakdown = sessionTokens > todayTokens && runEntry
  const input = useSessionBreakdown ? runEntry.input : (usageEntry ? usageEntry.input : (runEntry ? runEntry.input : 0))
  const cacheRead = useSessionBreakdown ? runEntry.cacheRead : (usageEntry ? usageEntry.cacheRead : (runEntry ? runEntry.cacheRead : 0))
  const output = useSessionBreakdown ? runEntry.output : (usageEntry ? usageEntry.output : (runEntry ? runEntry.output : 0))
  const prompt = input + cacheRead
  return {
    tokens,
    todayTokens,
    sessionTokens,
    input,
    cacheRead,
    output,
    calls: usageEntry ? usageEntry.calls : 0,
    cacheHitPct: prompt > 0 ? Math.round((cacheRead / prompt) * 100) : 0,
    contextPct: runEntry ? runEntry.contextPct : null,
    contextUsed: runEntry ? runEntry.contextUsed : null,
    contextWindow: runEntry ? runEntry.contextWindow : null,
    tokPerSec: runEntry ? runEntry.tokPerSec : null,
  }
}

function buildActiveBoard(snapshot, opts) {
  const options = opts || {}
  const bots = listOf(snapshot.bots)
  const rooms = listOf(snapshot.rooms)
  const roomItems = snapshot.roomItems || {}
  const botItems = snapshot.botItems || {}
  const work = snapshot.work || {}
  const activity = snapshot.activity || {}
  const waiting = work.waiting || {}
  const privateDelegations = listOf(work.privateDelegations)
  const botById = new Map(bots.map((bot) => [bot.id, bot]))
  const botAliases = boardBotIdAliases(bots)
  const roomById = new Map(rooms.map((room) => [room.id, room]))
  const catalogIndex = modelCatalogIndex(snapshot.models)
  const defaultModel = snapshot.defaultModel || ''
  const active = new Map()

  function markActive(botId, info, preserveStatus = false, authoritative = false) {
    const canonicalId = resolveBoardBotId(botId, botAliases)
    if (!canonicalId || !botById.has(canonicalId)) return
    const previous = active.get(canonicalId)
    const previousAuthoritative = previous && previous.authoritative === true
    const next = { ...(previous || {}) }
    for (const [key, value] of Object.entries(info)) {
      if (value !== undefined) next[key] = value
    }
    if (preserveStatus && previousAuthoritative) next.status = previous.status
    else if (info.status !== undefined) next.status = info.status
    else if (!next.status) next.status = 'working'
    next.authoritative = authoritative || previousAuthoritative
    active.set(canonicalId, next)
  }

  for (const [botId, info] of Object.entries(work.bots || {})) {
    markActive(botId, {
      status: 'working',
      roomId: info.roomId,
      since: info.since,
      tool: info.tool,
      note: info.note,
    })
  }
  for (const [roomId, items] of Object.entries(work.rooms || {})) {
    for (const item of listOf(items)) {
      markActive(item.botId, {
        status: 'working',
        roomId,
        since: item.since,
        tool: item.tool,
        note: item.note,
      })
    }
  }
  const approvalByBot = new Map()
  for (const item of listOf(work.approvals)) {
    if (!item || item.answerable === false || !item.botId) continue
    const canonicalId = resolveBoardBotId(item.botId, botAliases)
    if (!canonicalId || !botById.has(canonicalId)) continue
    const reasonText = (item.detail && item.detail.text)
      || (item.displayReason && (item.displayReason.zh || item.displayReason.en))
      || item.reason
      || ''
    approvalByBot.set(canonicalId, {
      id: item.id || '',
      tool: item.tool ? String(item.tool) : '',
      text: String(reasonText).trim(),
      ...(item.roomId ? { roomId: item.roomId } : {}),
    })
    markActive(canonicalId, {
      status: 'approval',
      ...(item.roomId ? { roomId: item.roomId } : {}),
      ...(item.tool ? { tool: item.tool } : {}),
      ...(reasonText ? { note: String(reasonText).trim() } : {}),
    }, false, true)
  }
  for (const item of listOf(work.paused)) {
    if (!item || !item.botId) continue
    const canonicalId = resolveBoardBotId(item.botId, botAliases)
    if (!canonicalId || !botById.has(canonicalId)) continue
    if (!approvalByBot.has(canonicalId)) {
      approvalByBot.set(canonicalId, {
        id: item.id || '',
        tool: '',
        text: item.status === 'needs_verification' ? '暂停待核验' : '任务已暂停',
      })
    }
    markActive(canonicalId, { status: 'approval' }, true)
  }
  for (const [botId, status] of Object.entries(activity)) {
    if (status !== 'working' && status !== 'thinking' && status !== 'waiting' && status !== 'alert') continue
    // DS Bot 宿主用 activity='alert' 表示等待用户确认/批准（turns.js approvalsView），不是失败出错；
    // 真实故障由 bot.blocked / bot.failed 表达。
    const mapped = status === 'alert' ? 'approval' : status
    markActive(botId, { status: mapped }, false, true)
  }
  for (const call of privateDelegations) {
    const callerStatus = call.parentStatus === 'waiting' ? 'waiting' : 'working'
    const calleeHeld = call.status === 'needs_verification' || call.status === 'paused'
    const calleeStatus = calleeHeld ? 'approval' : (call.status === 'waiting' ? 'waiting' : 'working')
    if (calleeHeld) {
      const calleeCanonical = resolveBoardBotId(call.calleeBotId, botAliases)
      if (calleeCanonical && !approvalByBot.has(calleeCanonical)) {
        approvalByBot.set(calleeCanonical, {
          id: call.id || '',
          tool: '',
          text: call.status === 'needs_verification' ? '暂停待核验' : '任务已暂停',
        })
      }
    }
    markActive(call.callerBotId, { status: callerStatus }, true)
    markActive(call.calleeBotId, { status: calleeStatus }, true)
  }
  for (const [ownerId, info] of Object.entries(waiting)) {
    markActive(ownerId, { status: 'waiting' }, false, true)
    for (const targetId of listOf(info.bots)) markActive(targetId, { status: 'working' }, true)
    for (const callerId of listOf(info.for)) markActive(callerId, { status: 'working' }, true)
  }

  if (active.size === 0) {
    return {
      groups: [], nodes: [], messages: [], scopeOptions: [], activeCount: 0, waitingCount: 0, approvalCount: 0,
    }
  }

  const parent = new Map([...active.keys()].map((id) => [id, id]))
  function find(id) {
    let current = id
    while (parent.get(current) !== current) current = parent.get(current)
    return current
  }
  function union(a, b) {
    if (!active.has(a) || !active.has(b) || a === b) return
    const rootA = find(a)
    const rootB = find(b)
    if (rootA !== rootB) parent.set(rootB, rootA)
  }

  const roomGroups = new Map()
  for (const [roomId, items] of Object.entries(work.rooms || {})) {
    const ids = listOf(items)
      .map((item) => resolveBoardBotId(item.botId, botAliases))
      .filter((id) => id && active.has(id))
    if (!ids.length) continue
    roomGroups.set(roomId, ids)
    for (const id of ids) union(ids[0], id)
  }
  for (const [botId, info] of active) {
    if (!info.roomId) continue
    const ids = roomGroups.get(info.roomId) || []
    if (!ids.includes(botId)) ids.push(botId)
    roomGroups.set(info.roomId, ids)
    for (const id of ids) union(ids[0], id)
  }

  const waitLinks = []
  for (const [rawOwnerId, info] of Object.entries(waiting)) {
    const ownerId = resolveBoardBotId(rawOwnerId, botAliases)
    if (!ownerId) continue
    for (const rawTargetId of listOf(info.bots)) {
      const targetId = resolveBoardBotId(rawTargetId, botAliases)
      if (!targetId || !active.has(targetId)) continue
      union(ownerId, targetId)
      waitLinks.push({ from: ownerId, to: targetId, scope: active.get(ownerId).roomId || 'bot:' + ownerId })
    }
    for (const rawCallerId of listOf(info.for)) {
      const callerId = resolveBoardBotId(rawCallerId, botAliases)
      if (!callerId || !active.has(callerId)) continue
      union(callerId, ownerId)
      waitLinks.push({ from: callerId, to: ownerId, scope: active.get(ownerId).roomId || 'bot:' + ownerId })
    }
    for (const item of listOf(info.waits)) {
      if (!item.room) continue
      for (const targetId of roomGroups.get(item.room) || []) {
        union(ownerId, targetId)
        waitLinks.push({ from: ownerId, to: targetId, scope: 'room:' + item.room })
      }
    }
  }

  const privateLinks = []
  for (const call of privateDelegations) {
    const callerId = resolveBoardBotId(call.callerBotId, botAliases)
    const calleeId = resolveBoardBotId(call.calleeBotId, botAliases)
    if (!callerId || !calleeId || !active.has(callerId) || !active.has(calleeId)) continue
    union(callerId, calleeId)
    privateLinks.push({
      from: callerId,
      to: calleeId,
      parentWorkId: call.parentWorkId || '',
      parentTitle: call.parentTitle || '',
      title: call.title || '',
      createdAt: call.createdAt,
    })
  }

  const events = []
  const activeRoomIds = new Set([...roomGroups.keys(), ...listOf(work.activeRooms)])
  for (const roomId of activeRoomIds) {
    const label = roomById.get(roomId)?.name || roomId
    listOf(roomItems[roomId]).slice(-60).forEach((row, index) => {
      events.push(toBoardEvent(row, { scope: 'room:' + roomId, scopeLabel: label, order: events.length, i: index }))
    })
  }
  for (const botId of active.keys()) {
    if (active.get(botId).roomId) continue
    const bot = botById.get(botId)
    const label = (bot?.name || botId) + ' · 私聊'
    listOf(botItems[botId]).slice(-60).forEach((row, index) => {
      events.push(toBoardEvent(row, { scope: 'bot:' + botId, scopeLabel: label, order: events.length, i: index }))
    })
  }

  for (const event of events) {
    if (event.botId) event.botId = resolveBoardBotId(event.botId, botAliases) || event.botId
  }

  const botNames = bots.map((bot) => bot.name).filter(Boolean)
  const activeNameToId = new Map()
  for (const botId of active.keys()) {
    const name = botById.get(botId)?.name
    if (name) activeNameToId.set(name, botId)
  }

  function eventBelongsToCurrentWork(event) {
    const time = activeBoardTime(event.time)
    if (time == null) return true
    const senderStart = event.botId ? activeBoardTime(active.get(event.botId)?.since) : null
    if (senderStart != null) return time >= senderStart
    const participantIds = [event.botId]
    for (const name of mentionsOf(event.text, botNames)) {
      const botId = activeNameToId.get(name)
      if (botId) participantIds.push(botId)
    }
    const startTimes = participantIds
      .map((botId) => activeBoardTime(active.get(botId)?.since))
      .filter((value) => value != null)
    if (!startTimes.length) return true
    return startTimes.some((start) => time >= start)
  }

  const relevantEvents = events.filter((event) => {
    if (!eventBelongsToCurrentWork(event)) return false
    if (event.isUser) return true
    if (active.has(event.botId)) return true
    return mentionsOf(event.text, botNames).some((name) => activeNameToId.has(name))
  })
  for (const event of relevantEvents) {
    if (!active.has(event.botId)) continue
    for (const name of mentionsOf(event.text, botNames)) {
      const targetId = activeNameToId.get(name)
      if (targetId) union(event.botId, targetId)
    }
  }

  const components = new Map()
  for (const botId of active.keys()) {
    const root = find(botId)
    if (!components.has(root)) components.set(root, [])
    components.get(root).push(botId)
  }

  function makeNode(botId) {
    const bot = botById.get(botId)
    // 头像三件套一律走 hostLookOf：跟宿主 ds-bot 的 lookOf() 同一套派生，看板和宿主列表必须是同一只。
    const look = hostLookOf(bot)
    const info = active.get(botId)
    const approval = approvalByBot.get(botId) || null
    const model = resolveBotModel(bot, catalogIndex, defaultModel)
    const name = bot?.name || botId
    return {
      id: botId,
      key: botId,
      ...(bot && bot.sessionId ? { sessionId: String(bot.sessionId) } : {}),
      name,
      color: look.color,
      shape: look.shape,
      failed: bot?.blocked !== undefined || bot?.failed === true || info.status === 'failed',
      activeStatus: info.status,
      ...(approval ? { approval } : {}),
      ...(info.since != null ? { since: info.since } : {}),
      ...(info.tool ? { tool: String(info.tool) } : {}),
      ...(info.note ? { note: String(info.note) } : {}),
      ...(model.name ? { model: model.name, modelShort: model.short, modelRef: model.ref } : {}),
      ...(model.provider ? { providerName: model.provider } : {}),
      ...(model.engine ? { engine: model.engine } : {}),
      ...(look.image ? { avatar: { image: look.image } } : {}),
      coord: false,
    }
  }

  const groups = []
  for (const component of components.values()) {
    const memberIds = new Set(component)
    const memberNames = new Set(component.map((id) => botById.get(id)?.name).filter(Boolean))
    const componentPrivateLinks = privateLinks.filter((link) => memberIds.has(link.from) && memberIds.has(link.to))
    const privateCalleeIds = new Set(componentPrivateLinks.map((link) => link.to))
    // 多跳私聊链（如 Chief → Q6 → Q7）优先取真正 DAG 根发起人作为主控与标题归属
    const rootPrivateLink = componentPrivateLinks.find((link) => !privateCalleeIds.has(link.from)) || componentPrivateLinks[0] || null
    const roomIds = [...roomGroups.entries()]
      .filter(([, ids]) => ids.some((id) => memberIds.has(id)))
      .map(([roomId]) => roomId)
    let label = ''
    if (roomIds.length === 1) label = roomById.get(roomIds[0])?.name || roomIds[0]
    else if (roomIds.length > 1) label = (roomById.get(roomIds[0])?.name || roomIds[0]) + ' +' + (roomIds.length - 1)
    else if (rootPrivateLink?.parentTitle) label = rootPrivateLink.parentTitle
    else if (componentPrivateLinks.length === 1 && rootPrivateLink?.title) {
      const rawTitle = String(rootPrivateLink.title).trim()
      label = rawTitle.length > 28 ? rawTitle.slice(0, 27) + '…' : rawTitle
    } else if (componentPrivateLinks.length > 1 && rootPrivateLink) {
      const caller = botById.get(rootPrivateLink.from)
      label = (caller?.name || rootPrivateLink.from) + ' · 派活协作'
    } else {
      const primary = component.map((id) => botById.get(id)).filter(Boolean)
        .sort((a, b) => a.name.localeCompare(b.name))[0]
      label = (primary?.name || component[0]) + ' · 协作'
    }
    const privateTaskId = rootPrivateLink?.parentWorkId
    const groupId = roomIds.length === 1 ? 'room:' + roomIds[0] : 'task:' + (privateTaskId || component.slice().sort()[0])

    const groupEvents = relevantEvents.filter((event) => {
      if (event.isUser) return mentionsOf(event.text, [...memberNames]).some((name) => memberNames.has(name))
      if (memberIds.has(event.botId)) return true
      return mentionsOf(event.text, [...memberNames]).some((name) => memberNames.has(name))
    })
    const syntheticWaits = waitLinks
      .filter((link) => memberIds.has(link.from) && memberIds.has(link.to))
      .map((link, index) => ({
        seq: index,
        who: botById.get(link.from)?.name || link.from,
        botId: link.from,
        text: '',
        to: [botById.get(link.to)?.name || link.to],
        scope: groupId,
        scopeLabel: label,
        time: Date.now(),
        synthetic: true,
        relation: 'wait',
      }))
    const syntheticDelegations = componentPrivateLinks.map((link, index) => ({
      seq: syntheticWaits.length + index,
      who: botById.get(link.from)?.name || link.from,
      botId: link.from,
      text: '',
      to: [botById.get(link.to)?.name || link.to],
      scope: groupId,
      scopeLabel: label,
      time: link.createdAt || Date.now(),
      synthetic: true,
      relation: 'delegation',
      parentWorkId: link.parentWorkId,
    }))
    const allEvents = groupEvents.concat(syntheticWaits, syntheticDelegations).sort((a, b) => {
      const timeA = activeBoardTime(a.time)
      const timeB = activeBoardTime(b.time)
      if (timeA != null && timeB != null && timeA !== timeB) return timeA - timeB
      return a.seq - b.seq
    })

    const nodes = component.map(makeNode)
    if (groupEvents.some((event) => event.isUser)) {
      nodes.push({ id: '__user__', key: '__user__', name: 'User', isUser: true, activeStatus: 'user' })
    }
    const rawAdminId = roomIds.length === 1 ? roomById.get(roomIds[0])?.admin : null
    const roomAdminId = resolveBoardBotId(rawAdminId, botAliases)
    const coordId = roomAdminId && memberIds.has(roomAdminId)
      ? roomAdminId
      : rootPrivateLink?.from || component.find((id) => waitLinks.some((link) => link.from === id)) || component[0]
    for (const node of nodes) node.coord = node.id === coordId

    const messages = allEvents.map((event, index) => ({
      seq: index,
      sourceSeq: event.seq,
      who: event.name,
      botId: event.botId,
      text: event.text,
      to: event.synthetic ? event.to : mentionsOf(event.text, [...memberNames, 'User']),
      scope: groupId,
      scopeLabel: label,
      time: event.time,
      synthetic: event.synthetic === true,
      ...(event.relation ? { relation: event.relation } : {}),
      ...(event.parentWorkId ? { parentWorkId: event.parentWorkId } : {}),
    }))
    const primaryRoomId = roomIds.length === 1 ? roomIds[0] : null
    const primaryRoom = primaryRoomId ? roomById.get(primaryRoomId) : null
    const roomSessionId = primaryRoom ? (primaryRoom.sessionId || primaryRoom.id) : null
    groups.push({
      id: groupId,
      label,
      nodes,
      messages,
      coordId,
      ...(primaryRoomId ? { roomId: primaryRoomId, roomSessionId: roomSessionId || primaryRoomId } : {}),
    })
  }

  groups.sort((a, b) => a.label.localeCompare(b.label))
  const scopeOptions = groups.map((group) => ({ id: group.id, label: group.label }))
  const nodes = groups.flatMap((group) => group.nodes)
  const messages = groups.flatMap((group) => group.messages)
  const waitingCount = nodes.filter((node) => node.activeStatus === 'waiting').length
  const approvalCount = nodes.filter((node) => node.activeStatus === 'approval').length
  return {
    groups, nodes, messages, scopeOptions, activeCount: active.size, waitingCount, approvalCount,
  }
}


// Starboard 外壳与数据接线。由 .build-client.cjs 内联进宿主模块工厂。
// 这里不能用 import/export：整段会原样内联。

const mark = (text) => {
  try { window.localStorage.setItem('__dsbotBoardProbe', String(text)) } catch {}
}

const REQUEST_TIMEOUT_MS = 8000

async function askApi(endpoint, payload) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    const res = await fetch('/api/bot', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ endpoint, payload: payload || {} }),
      signal: controller.signal,
    })
    const body = await res.json()
    if (!body || body.ok !== true) {
      const err = body && body.error ? body.error.code + ': ' + body.error.message : 'HTTP ' + res.status
      throw new Error(err)
    }
    return body.value || {}
  } catch (error) {
    if (error && error.name === 'AbortError') throw new Error('请求超时（' + REQUEST_TIMEOUT_MS / 1000 + 's）')
    throw error
  } finally {
    clearTimeout(timer)
  }
}

let BoardView = null
function ensureBoardView() {
  if (!BoardView) BoardView = createBoardView(React)
  return BoardView
}

function BrandMark({ size = 18 }) {
  return React.createElement('svg', {
    viewBox: '0 0 64 64', width: size, height: size,
    'aria-hidden': 'true', focusable: 'false', fill: 'none',
    stroke: 'currentColor', strokeWidth: 5.5, strokeLinecap: 'round',
    style: { display: 'block' },
  },
  React.createElement('path', { d: 'M32 17v13M32 30l-13 10M32 30l13 10' }),
  React.createElement('circle', { cx: 32, cy: 13, r: 7, fill: 'currentColor', stroke: 'none' }),
  React.createElement('circle', { cx: 18, cy: 50, r: 6, fill: 'currentColor', stroke: 'none' }),
  React.createElement('circle', { cx: 46, cy: 50, r: 6, fill: 'currentColor', stroke: 'none' }))
}

// 入口按钮与页签标题跟随宿主变量；面板样式全部来自 board-view.js 的 hiveStyleText()。
// 热升级（如 0.2.4 → 0.3.x 不重启 DSH）时，旧版本遗留的 <style id="dsbot-board-chrome-style">
// 仍挂在 document.head 中，必须复用并覆盖其 textContent，绝不能因节点已存在而跳过更新。
function ensureBoardChromeStyle() {
  if (typeof document === 'undefined') return
  const nextCss = [
    hiveStyleText(),
    '.dsb-entry { background: transparent; color: var(--dsw-alias-text-secondary, rgba(20,20,20,.70)); transition: background-color .15s ease, color .15s ease, border-color .15s ease, transform .15s ease; }',
    '.dsb-entry:hover { background: var(--dsw-alias-surface-hover, rgba(119,119,119,.09)); color: var(--dsw-alias-text-primary, #141414); }',
    '.dsb-entry:active { transform: translateY(1px); }',
    '.dsb-entry:focus-visible { outline: 2px solid #4d6bfe; outline-offset: 2px; }',
    'html.dsbot-board-motion-off .dsb-entry { transition: none !important; }',
    '@media (prefers-reduced-motion: reduce) { .dsb-entry { transition: none !important; } }',
  ].join('\n')
  let style = typeof document.getElementById === 'function' ? document.getElementById('dsbot-board-chrome-style') : null
  if (!style) {
    style = document.createElement('style')
    style.id = 'dsbot-board-chrome-style'
    const host = document.head || document.documentElement
    if (host && typeof host.appendChild === 'function') host.appendChild(style)
  }
  if (style.textContent !== nextCss) style.textContent = nextCss
}

async function askState(args) {
  try {
    return await askApi('state', args)
  } catch (error) {
    if (args && args.since != null) {
      mark('state since fallback')
      return askApi('state', {})
    }
    throw error
  }
}

async function askPrivateDelegations() {
  try {
    const response = await fetch('/api/dsbot-starboard/private-delegations', {
      credentials: 'same-origin',
      headers: { accept: 'application/json' },
    })
    if (!response.ok) throw new Error('HTTP ' + response.status)
    const body = await response.json()
    if (!body || body.ok !== true) throw new Error('HTTP ' + response.status)
    return { items: listOf(body.value), unavailable: false }
  } catch (error) {
    mark('private-delegations unavailable ' + String(error && error.message ? error.message : error))
    return { items: [], unavailable: true }
  }
}

async function fetchActiveContext(activeRoomIds, privateBotIds, failed) {
  const pendingRooms = new Map()
  const pendingBots = new Map()
  const jobs = []

  for (const roomId of activeRoomIds) {
    jobs.push(askApi('room-chat', { roomId }).then(
      (value) => { pendingRooms.set(roomId, listOf(value.items)) },
      () => { failed.add('room:' + roomId); mark('room-chat fail ' + roomId) },
    ))
  }
  for (const botId of privateBotIds) {
    jobs.push(askApi('chat', { botId }).then(
      (value) => { pendingBots.set(botId, listOf(value.items)) },
      () => { failed.add('bot:' + botId); mark('chat fail ' + botId) },
    ))
  }

  await Promise.all(jobs)
  return { pendingRooms, pendingBots }
}

// 活跃取数：state 轻查询带 work/activity；只有活跃空间才拉 room-chat / chat。
// 稳态 unchanged 且 work/activity/私聊委派未变时跳过重建与 setSnap，彻底消灭每 6 秒无意义整树重绘；
// 页签隐藏时自动暂停轮询，切回立刻拉新。
function useGlobalBoard(active) {
  const [snap, setSnap] = React.useState({ phase: 'loading' })
  const revRef = React.useRef(null)
  const roomCache = React.useRef(new Map())
  const botCache = React.useRef(new Map())
  const botFetchedAt = React.useRef(new Map())
  const baseCache = React.useRef({ bots: [], rooms: [], models: [], defaultModel: '' })
  const privateSigRef = React.useRef('')
  const liveSigRef = React.useRef('')
  const lastCheckedRef = React.useRef(0)
  const [tick, setTick] = React.useState(0)

  React.useEffect(() => {
    if (!active) return undefined
    let alive = true
    let inFlight = false
    let seq = 0

    const pull = async () => {
      if (inFlight) return
      if (typeof document !== 'undefined' && document.hidden === true) return
      inFlight = true
      const mySeq = ++seq
      const failed = new Set()

      try {
        const args = {}
        if (revRef.current != null) args.since = revRef.current
        const [state, privateResult] = await Promise.all([
          askState(args),
          askPrivateDelegations(),
        ])
        if (!alive || mySeq !== seq) return

        const privateDelegations = listOf(privateResult && privateResult.items)
        const privateUnavailable = Boolean(privateResult && privateResult.unavailable === true)
        const base = boardBaseFromState(state, baseCache.current)
        const rooms = base.rooms
        const bots = base.bots
        const models = base.models || []
        const defaultModel = base.defaultModel || ''
        const work = { ...(state.work || {}), privateDelegations }
        const activity = state.activity || {}
        const revision = state.revision
        if (state.unchanged !== true) baseCache.current = base
        const privateSignature = JSON.stringify(privateDelegations)
        const privateChanged = privateSigRef.current !== privateSignature
        privateSigRef.current = privateSignature
        const changed = state.unchanged !== true || revRef.current == null || privateChanged
        const activeRoomIds = activeRoomIdsOf(work)
        const botAliases = boardBotIdAliases(bots)
        const activeBotIds = activeBotIdsOf(work, activity)
          .map((botId) => resolveBoardBotId(botId, botAliases))
          .filter(Boolean)
        const privateBotIds = activeBotIds.filter((botId) => {
          const shortId = botId.replace(/^session-/, '')
          const info = (work.bots && work.bots[botId]) || (work.bots && work.bots[shortId])
          return !(info && info.roomId)
        })

        if (!changed) {
          const missingRoomIds = activeRoomIds.filter((roomId) => !roomCache.current.has(roomId))
          const missingBotIds = privateBotIds.filter((botId) => !botCache.current.has(botId))
          if (missingRoomIds.length > 0 || missingBotIds.length > 0) {
            const loaded = await fetchActiveContext(
              missingRoomIds,
              missingBotIds,
              failed,
            )
            if (!alive || mySeq !== seq) return
            for (const [id, rows] of loaded.pendingRooms) roomCache.current.set(id, rows)
            const fetchedAt = Date.now()
            for (const [id, rows] of loaded.pendingBots) {
              botCache.current.set(id, rows)
              botFetchedAt.current.set(id, fetchedAt)
            }
          }

          const liveSig = JSON.stringify({ work, activity, privateUnavailable, missing: missingRoomIds.length + missingBotIds.length })
          const now = Date.now()
          lastCheckedRef.current = now
          if (liveSig === liveSigRef.current && missingRoomIds.length === 0 && missingBotIds.length === 0 && failed.size === 0) {
            // 稳态零变化：不构造新 board、不触发 React 重渲染，仅在之前有失败时清掉告警。
            setSnap((prev) => (prev.phase === 'ok' && (prev.failed || prev.error || prev.privateUnavailable !== privateUnavailable)
              ? { ...prev, lastChecked: now, failed: 0, error: undefined, privateUnavailable }
              : prev))
            mark('active steady rev=' + revision)
            return
          }
          liveSigRef.current = liveSig

          const roomItems = Object.fromEntries(roomCache.current)
          const botItems = Object.fromEntries(botCache.current)
          const board = buildActiveBoard({ bots, rooms, models, defaultModel, roomItems, botItems, work, activity })
          setSnap((prev) => (prev.phase === 'ok'
            ? { ...prev, board, work, activity, privateUnavailable, lastChecked: now, failed: failed.size, error: failed.size > 0 ? prev.error : undefined }
            : prev))
          mark('active unchanged rev=' + revision + ' groups=' + board.groups.length + ' nodes=' + board.nodes.length + ' failed=' + failed.size)
          return
        }

        // 多私聊 Bot 并行时节流单聊历史拉取：已有私聊委派直连且 15s 内刚拉过则复用缓存，避免 10+ Bot 每 6s 并发重拉
        const nowPre = Date.now()
        const delegatedIds = new Set()
        for (const call of privateDelegations) {
          if (call && call.callerBotId) delegatedIds.add(resolveBoardBotId(call.callerBotId, botAliases) || call.callerBotId)
          if (call && call.calleeBotId) delegatedIds.add(resolveBoardBotId(call.calleeBotId, botAliases) || call.calleeBotId)
        }
        const botsToFetch = privateBotIds.filter((botId) => {
          if (!botCache.current.has(botId)) return true
          const lastAt = botFetchedAt.current.get(botId) || 0
          if (privateBotIds.length > 4 || delegatedIds.has(botId)) return (nowPre - lastAt) >= 15000
          return true
        })

        const loaded = await fetchActiveContext(
          activeRoomIds,
          botsToFetch,
          failed,
        )
        if (!alive || mySeq !== seq) return

        for (const [id, rows] of loaded.pendingRooms) roomCache.current.set(id, rows)
        const fetchedAt = Date.now()
        for (const [id, rows] of loaded.pendingBots) {
          botCache.current.set(id, rows)
          botFetchedAt.current.set(id, fetchedAt)
        }

        const roomItems = Object.fromEntries(roomCache.current)
        const botItems = Object.fromEntries(botCache.current)
        const board = buildActiveBoard({ bots, rooms, models, defaultModel, roomItems, botItems, work, activity })
        const now = Date.now()
        lastCheckedRef.current = now
        liveSigRef.current = JSON.stringify({ work, activity, privateUnavailable, missing: 0 })

        setSnap({
          phase: 'ok',
          rooms,
          bots,
          models,
          defaultModel,
          revision,
          board,
          work,
          activity,
          privateUnavailable,
          failed: failed.size,
          lastChecked: now,
          lastUpdated: now,
        })
        if (failed.size === 0) revRef.current = revision
        mark('active ok rooms=' + activeRoomIds.length + ' bots=' + activeBotIds.length +
          ' groups=' + board.groups.length + ' nodes=' + board.nodes.length +
          ' rev=' + revision + ' failed=' + failed.size)
      } catch (error) {
        if (!alive || mySeq !== seq) return
        const message = String(error && error.message ? error.message : error)
        setSnap((prev) => {
          if (prev.phase === 'ok') return { ...prev, failed: (prev.failed || 0) + 1, error: message }
          return { phase: 'error', message }
        })
        mark('active error ' + message)
      } finally {
        if (mySeq === seq) inFlight = false
      }
    }

    const onVisibility = () => {
      if (typeof document !== 'undefined' && document.hidden !== true) pull()
    }
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', onVisibility)
    }

    pull()
    const timer = setInterval(pull, 6000)
    return () => {
      alive = false
      clearInterval(timer)
      if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
        document.removeEventListener('visibilitychange', onVisibility)
      }
    }
  }, [active, tick])

  return [snap, () => setTick((value) => value + 1), () => lastCheckedRef.current]
}

const KIND = 'dsbot-starboard:main'
const THEME_KEY = '__dsbotBoardTheme'
const MOTION_KEY = '__dsbotBoardMotion'
const SCOPE_KEY = '__dsbotBoardScope'
const TELEMETRY_KEY = '__dsbotBoardTelemetry'

const themeUi = { name: 'dark', manual: false }
const themeListeners = new Set()

function hostTheme() {
  try {
    const root = document.documentElement
    const attr = (root.getAttribute('data-theme') || root.getAttribute('data-dsw-theme') || '').toLowerCase()
    if (attr === 'light' || attr === 'dark') return attr
    if (root.classList.contains('dark') || root.classList.contains('dsw-dark')) return 'dark'
    if (root.classList.contains('light') || root.classList.contains('dsw-light')) return 'light'
    if (document.body && document.body.hasAttribute('data-ds-dark-theme')) return 'dark'
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) return 'light'
  } catch (error) { /* 读不到就按深色 */ }
  return 'dark'
}

function readTheme() {
  try {
    const saved = window.localStorage.getItem(THEME_KEY)
    if (saved === 'light' || saved === 'dark') return { name: saved, manual: true }
  } catch (error) { /* 忽略存储失败 */ }
  return { name: hostTheme(), manual: false }
}

function setBoardTheme(next, persist = true) {
  themeUi.name = next
  themeUi.manual = persist
  if (persist) {
    try { window.localStorage.setItem(THEME_KEY, next) } catch (error) { /* 忽略存储失败 */ }
  }
  for (const listener of themeListeners) {
    try { listener(next) } catch (error) { /* 忽略单个订阅者 */ }
  }
}

const initialTheme = readTheme()
themeUi.name = initialTheme.name
themeUi.manual = initialTheme.manual

function useBoardTheme() {
  const [themeName, setThemeName] = React.useState(themeUi.name)
  React.useEffect(() => {
    const listener = (value) => setThemeName(value)
    themeListeners.add(listener)
    setThemeName(themeUi.name)

    const media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null
    const followHost = () => {
      let saved = null
      try { saved = window.localStorage.getItem(THEME_KEY) } catch (error) { /* 忽略 */ }
      if (saved === 'light' || saved === 'dark') return
      setBoardTheme(hostTheme(), false)
    }
    const observer = typeof MutationObserver !== 'undefined'
      ? new MutationObserver(followHost)
      : null
    if (observer) {
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme', 'data-dsw-theme'] })
      if (document.body) observer.observe(document.body, { attributes: true, attributeFilter: ['class', 'data-theme', 'data-ds-dark-theme'] })
    }
    if (media && media.addEventListener) media.addEventListener('change', followHost)

    return () => {
      themeListeners.delete(listener)
      if (observer) observer.disconnect()
      if (media && media.removeEventListener) media.removeEventListener('change', followHost)
    }
  }, [])
  const toggle = React.useCallback(() => {
    setBoardTheme(themeUi.name === 'dark' ? 'light' : 'dark')
  }, [])
  return [themeName, toggle, themeUi.manual]
}

function useBoardMotion() {
  const [motionOn, setMotionOn] = React.useState(() => {
    try { return window.localStorage.getItem(MOTION_KEY) !== 'off' } catch (error) { return true }
  })
  const toggle = React.useCallback(() => {
    setMotionOn((prev) => {
      const next = !prev
      try { window.localStorage.setItem(MOTION_KEY, next ? 'on' : 'off') } catch (error) { /* 忽略 */ }
      return next
    })
  }, [])
  return [motionOn, toggle]
}

function useBoardTelemetry() {
  const [telemetryOn, setTelemetryOn] = React.useState(() => {
    try { return window.localStorage.getItem(TELEMETRY_KEY) === 'on' } catch (error) { return false }
  })
  const toggle = React.useCallback(() => {
    setTelemetryOn((prev) => {
      const next = !prev
      try { window.localStorage.setItem(TELEMETRY_KEY, next ? 'on' : 'off') } catch (error) { /* 忽略 */ }
      return next
    })
  }, [])
  return [telemetryOn, toggle]
}

function localDayStartMs() {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
}

// 按需拉取各 Bot 的今日 Token 用量与活跃会话 run-stats；开关关闭时零请求。
function useBotTelemetry(active, enabled, bots, activeBotKey) {
  const [telemetry, setTelemetry] = React.useState({ byBot: {}, teamTotal: 0, loading: false, loaded: false })
  const botsRef = React.useRef(bots)
  botsRef.current = bots
  const sigRef = React.useRef('')

  React.useEffect(() => {
    if (!active || !enabled) return undefined
    let alive = true
    let inFlight = false
    let rescanTimer = 0

    const pullTelemetry = async () => {
      if (inFlight) return
      if (typeof document !== 'undefined' && document.hidden === true) return
      inFlight = true
      try {
        let timeZone
        try { timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone } catch (e) {}
        const activeIds = activeBotKey ? activeBotKey.split('|').filter(Boolean).slice(0, 8) : []
        const usageJob = askApi('usage', {
          ...(timeZone ? { timeZone } : {}),
          sinceMs: localDayStartMs(),
        }).catch(() => null)
        const runStatsJobs = activeIds.map((botId) => askApi('run-stats', { botId }).then(
          (value) => [botId, value],
          () => [botId, null],
        ))
        const [usageView, runEntries] = await Promise.all([usageJob, Promise.all(runStatsJobs)])
        if (!alive) return

        const currentBots = botsRef.current || []
        const usageSummary = summarizeUsageByBot(usageView, currentBots)
        const runMap = {}
        for (const [botId, values] of runEntries) {
          const parsed = summarizeRunStats(values)
          if (parsed) runMap[botId] = parsed
        }
        const merged = {}
        const allIds = new Set([...Object.keys(usageSummary.byBot), ...Object.keys(runMap)])
        let teamTotal = 0
        for (const botId of allIds) {
          const item = mergeBotTelemetry(usageSummary.byBot[botId], runMap[botId])
          if (item) {
            merged[botId] = item
            teamTotal += item.tokens
          }
        }
        const nextSig = JSON.stringify({ merged, teamTotal, loaded: true })
        if (nextSig !== sigRef.current) {
          sigRef.current = nextSig
          setTelemetry({ byBot: merged, teamTotal, loading: false, loaded: true })
        }
        if (usageView && usageView.scanning === true && !rescanTimer) {
          rescanTimer = setTimeout(() => { rescanTimer = 0; pullTelemetry() }, 3000)
        }
      } catch (error) {
        mark('telemetry fail ' + String(error && error.message ? error.message : error))
      } finally {
        inFlight = false
      }
    }

    setTelemetry((prev) => (prev.teamTotal === 0 && Object.keys(prev.byBot).length === 0 ? { ...prev, loading: true } : prev))
    pullTelemetry()
    const timer = setInterval(pullTelemetry, 16000)
    const onVisibility = () => {
      if (typeof document !== 'undefined' && document.hidden !== true) pullTelemetry()
    }
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', onVisibility)
    }
    return () => {
      alive = false
      clearInterval(timer)
      if (rescanTimer) clearTimeout(rescanTimer)
      if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
        document.removeEventListener('visibilitychange', onVisibility)
      }
    }
  }, [active, enabled, activeBotKey])

  return telemetry
}

function readScope() {
  try { return window.localStorage.getItem(SCOPE_KEY) || 'all' } catch (error) { return 'all' }
}

// 薄壳：只负责取数、主题/动效/遥测/筛选状态与宿主接线，视觉全部交给 BoardView。
function BoardBody({ active, themeName, onToggleTheme, themeVars, currentSessionId, onOpenSession }) {
  const [domVisible, setDomVisible] = React.useState(true)
  const effectiveActive = active !== false && domVisible
  const [snap, refresh, getLastChecked] = useGlobalBoard(effectiveActive)
  const [motionOn, toggleMotion] = useBoardMotion()
  const [telemetryOn, toggleTelemetry] = useBoardTelemetry()
  const [scope, setScope] = React.useState(readScope)

  const activeBotKey = React.useMemo(() => {
    if (snap.phase !== 'ok' || !snap.board || !snap.board.nodes) return ''
    return snap.board.nodes.filter((n) => !n.isUser).map((n) => n.id).sort().join('|')
  }, [snap.phase, snap.board])

  const telemetry = useBotTelemetry(effectiveActive && snap.phase === 'ok', telemetryOn, snap.bots, activeBotKey)

  React.useEffect(() => {
    if (!effectiveActive) return undefined
    document.documentElement.classList.toggle('dsbot-board-motion-off', !motionOn)
    return undefined
  }, [effectiveActive, motionOn])

  React.useEffect(() => {
    if (scope === 'all') return
    if (snap.phase === 'ok' && !snap.board.scopeOptions.some((item) => item.id === scope)) {
      setScope('all')
      try { window.localStorage.setItem(SCOPE_KEY, 'all') } catch (error) { /* 忽略 */ }
    }
  }, [scope, snap])

  const selectScope = (next) => {
    setScope(next)
    try { window.localStorage.setItem(SCOPE_KEY, next) } catch (error) { /* 忽略 */ }
  }

  return React.createElement(BoardView, {
    active: effectiveActive,
    phase: snap.phase,
    message: snap.message,
    board: snap.board,
    bots: snap.bots,
    models: snap.models,
    defaultModel: snap.defaultModel,
    telemetryOn,
    onToggleTelemetry: toggleTelemetry,
    telemetry,
    currentSessionId: currentSessionId || '',
    failed: snap.failed || 0,
    privateUnavailable: snap.privateUnavailable === true,
    lastChecked: snap.lastChecked,
    lastUpdated: snap.lastUpdated,
    getLastChecked,
    themeName,
    themeVars,
    onToggleTheme,
    motionOn,
    onToggleMotion: toggleMotion,
    scope,
    onSelectScope: selectScope,
    onRetry: refresh,
    onOpenSession: onOpenSession || openBotSession,
    onDomVisibleChange: setDomVisible,
  })
}

function NativeTabBody(props) {
  const [themeName, toggleTheme] = useBoardTheme()
  React.useEffect(() => { ensureBoardChromeStyle() }, [])
  const visible = props && typeof props.visible === 'boolean' ? props.visible : true
  const currentSessionId = props && props.sessionId ? String(props.sessionId) : ''
  return React.createElement(BoardBody, { active: visible, themeName, currentSessionId, onToggleTheme: toggleTheme })
}

function NativeTabTitle(props) {
  const visible = props && typeof props.visible === 'boolean' ? props.visible : true
  return React.createElement('div', {
    'data-dsbot-board-title': '',
    style: {
      display: 'flex', alignItems: 'center', gap: 6, height: '100%',
      padding: '0 4px', fontSize: 11,
      color: 'var(--dsw-alias-text-primary, #141414)', opacity: visible ? 1 : 0.6,
    },
  },
  React.createElement('span', { style: { display: 'inline-flex', color: 'var(--dsw-alias-text-secondary, rgba(20,20,20,.70))' } },
    React.createElement(BrandMark, { size: 13 })),
  React.createElement('span', { style: { fontWeight: 600 } }, 'Starboard'))
}

function makeEntry() {
  return function BoardEntry() {
    return React.createElement('button', {
      type: 'button',
      title: '打开Starboard',
      'aria-label': 'Starboard',
      'data-dsbot-board-entry': '1',
      onClick: () => {
        try {
          const service = window.__dsbotBoard__ || null
          if (service && typeof service.open === 'function') {
            service.open()
            mark('entry:clicked')
          } else {
            mark('entry:no-service')
          }
        } catch (error) {
          mark('entry:fail ' + String(error && error.message ? error.message : error))
        }
      },
      className: 'dsb-entry',
      style: {
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        width: 28, height: 28, padding: 0, borderRadius: 9,
        border: '1px solid transparent', cursor: 'pointer', flex: '0 0 auto',
      },
    }, React.createElement(BrandMark, { size: 16 }))
  }
}

function makeOpener() {
  return {
    open() {
      const right = opener.right
      if (!right) { mark('open:no-right'); return false }
      try {
        if (typeof right.openTab === 'function') { right.openTab(KIND); return true }
      } catch (error) {
        mark('open:openTab-fail ' + String(error && error.message ? error.message : error))
      }
      try {
        if (typeof right.focus === 'function') { right.focus(KIND); return true }
      } catch (error) {
        mark('open:focus-fail ' + String(error && error.message ? error.message : error))
      }
      return false
    },
  }
}

function findHostSessionButton(detail) {
  if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return null
  const info = detail || {}
  const isRoom = info.kind === 'room' || (Boolean(info.roomId) && !info.botId)
  const attr = isRoom ? 'data-room-id' : 'data-bot-id'
  const rawIds = isRoom
    ? [info.roomId, info.sessionId, info.key]
    : [info.botId, info.sessionId, info.key]
  const candidates = new Set()
  for (const raw of rawIds) {
    if (!raw) continue
    const text = String(raw)
    candidates.add(text)
    if (text.startsWith('session-')) candidates.add(text.slice(8))
    else candidates.add('session-' + text)
  }
  if (candidates.size === 0) return null
  const buttons = document.querySelectorAll('button[' + attr + ']')
  let fallback = null
  for (const btn of buttons) {
    const val = btn && typeof btn.getAttribute === 'function' ? btn.getAttribute(attr) : null
    if (!val || !candidates.has(val)) continue
    if (btn.classList && (btn.classList.contains('bt-tile') || btn.classList.contains('bt-row'))) return btn
    if (!fallback) fallback = btn
  }
  return fallback
}

const opener = makeOpener()
const BoardEntry = makeEntry()
let openBotSession = (detail) => { mark('open-session pending ' + JSON.stringify(detail || {})) }

const boardPlugin = {
  inject: ['slots'],
  apply(ctx) {
    mark('apply')
    ensureBoardChromeStyle()
    ensureBoardView()

    const workspaceRef = { current: null }
    try {
      const initialWs = ctx.get('uiWorkspace')
      if (initialWs) workspaceRef.current = initialWs
    } catch (error) { /* 异步挂载时稍后由 ctx.inject 捕获 */ }
    try {
      if (typeof ctx.inject === 'function') {
        ctx.inject(['uiWorkspace'], (injected) => {
          workspaceRef.current = injected && typeof injected.get === 'function' ? injected.get('uiWorkspace') : null
          return () => { workspaceRef.current = null }
        })
      }
    } catch (error) { /* 无 uiWorkspace 服务时保持 null */ }

    openBotSession = (detail) => {
      const info = detail || {}
      const targetId = info.sessionId || info.roomId || info.botId || info.key || ''
      if (!targetId || info.isUser || targetId === '__user__') return
      // 1. 优先命中 DS Bot 侧栏原会话按钮：自动走 DS Bot actions.openSession（清浮层 + 落到最新上下文分片）
      try {
        const hostBtn = findHostSessionButton(info)
        if (hostBtn && typeof hostBtn.click === 'function') {
          hostBtn.click()
          mark('open-session ok host-btn ' + targetId)
          return
        }
      } catch (error) {
        mark('open-session host-btn-fail ' + String(error && error.message ? error.message : error))
      }
      // 2. 兜底走 DSH 官方 uiWorkspace.openSession（侧栏收起或折叠时仍可用）
      try {
        const ws = workspaceRef.current || (typeof ctx.get === 'function' ? ctx.get('uiWorkspace') : null)
        if (ws && typeof ws.openSession === 'function') {
          ws.openSession(targetId)
          mark('open-session ok workspace ' + targetId)
          return
        }
      } catch (error) {
        mark('open-session fail ' + String(error && error.message ? error.message : error))
      }
      mark('open-session unavailable ' + targetId)
    }

    for (const slot of ['conversation.session.header.utilities', 'conversation.input.right']) {
      try {
        ctx.slots.inject(slot, () => ctx.slots.register({
          name: slot, id: 'dsbot-board:entry', order: 30,
          registrant: 'dsbot-starboard', inject: () => ({}),
        }, BoardEntry))
      } catch (error) {
        mark('apply:entry-fail ' + slot + ' ' + String(error && error.message ? error.message : error))
      }
    }
    mark('apply:entry')

    try {
      ctx.inject(['sidebarRightTabs', 'sidebarRight'], (injected) => {
        const tabs = injected.get('sidebarRightTabs')
        const right = injected.get('sidebarRight')
        opener.right = right
        window.__dsbotBoard__ = opener
        if (!tabs || typeof tabs.register !== 'function') {
          mark('apply:tabs-unavailable')
          return
        }

        const disposers = []
        try {
          disposers.push(tabs.register({
            id: KIND,
            kind: KIND,
            keepMounted: true,
            priority: 'extension',
            title: () => 'Starboard',
            guide: [{
              id: KIND,
              order: 45,
              title: () => 'Starboard',
              description: () => '全局查看谁派活给谁、谁在等回执，以及当前消息走到哪',
              icon: (props) => BrandMark({ size: props && props.size ? props.size : 16 }),
            }],
          }))
          disposers.push(ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
            name: 'sidebar.right.pane.tab', key: KIND, inject: (sessionId) => ({ sessionId }),
          }, NativeTabBody)))
          disposers.push(ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({
            name: 'sidebar.right.pane.tab.title', key: KIND, inject: (sessionId) => ({ sessionId }),
          }, NativeTabTitle)))
          mark('apply:native-tab-ok')
        } catch (error) {
          mark('apply:native-tab-fail ' + String(error && error.message ? error.message : error))
          for (const dispose of disposers) { try { dispose() } catch (e) { /* 忽略清理失败 */ } }
          return
        }

        try {
          if (window.localStorage.getItem('__dsbotBoardNativeOpened:v4') !== '1') {
            window.localStorage.setItem('__dsbotBoardNativeOpened:v4', '1')
            opener.open()
            mark('apply:native-open-ok')
          }
        } catch (error) {
          mark('apply:native-open-fail ' + String(error && error.message ? error.message : error))
        }

        return () => {
          opener.right = null
          for (const dispose of disposers) { try { dispose() } catch (e) { /* 忽略清理失败 */ } }
        }
      })
    } catch (error) {
      mark('apply:native-inject-fail ' + String(error && error.message ? error.message : error))
    }
  },
}


    return boardPlugin
  },
})
