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
    '--dsb-dock': 'rgba(18,21,28,.84)',
    '--dsb-shadow-card': '0 20px 44px -22px rgba(0,0,0,.78)',
    '--dsb-name-shadow': '0 1px 3px rgba(0,0,0,.55)',
    '--dsb-scroll': 'rgba(255,255,255,.16)',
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
    '--dsb-dock': 'rgba(255,255,255,.88)',
    '--dsb-shadow-card': '0 18px 40px -24px rgba(24,36,80,.45)',
    '--dsb-name-shadow': 'none',
    '--dsb-scroll': 'rgba(24,32,60,.18)',
  },
}


    // 角色数据必须在工厂顶层：boardViewModule 和 globalData 都要读它。
// 由 .extract-characters.cjs 从 ds-bot 0.4.3 的 client.js 抽取，勿手改。
const CHARACTERS = {"whale":{"label":"Whale","body":"M65.3 20.9l5.1 .1 4.8 .9 4.8 1.7 4.3 2.3 3.8 3.1 3 3.4 2.3 3.8 1.6 4.3 .9 4.3 0 4.8-.8 4.8-1.4 4.3-2.3 4.3-3.2 4.3-3.4 3.3-4.3 3.1-7.2 3.5-7.6 1.7-7.2 .1-9.6-1.6-3.3-1-2.9-1.7-8.8-8.9-6-4.7-3.3-.5-7.7 1.1-4.8-.1-4.7-1.2-1.9-1.2-1-1-.5-1.5 .4-1.4 1.1-1.3 1.9-1.3 4.7-1.5 7.7-.6 1.1-.5 .7-1 0-1.4-2.8-7.2-1.2-5.3-.1-4.3 .4-1.4 .9-1.2 1.9-.2 2 1 2.2 2.3 2.2 3.4 3.2 7.6 1.9 9.7 .5-.1 1.1-7.2 1.8-4.8 3.2-5.2 3.9-4.3 4.9-3.9 5.6-2.9 5.8-1.9z","eyes":[[72.5,48.4,9.3,23,-15.8],[85.6,43.4,7,22.9,-21.2]],"paints":[["M93.3 55.8l1-.3 .1 1.2-2.4 5.3-3.4 4.8-3.8 3.8-4.8 3.4-5.7 2.8-4.8 1.5-4.8 .4 20.1-17.4 5.2-3.7z","#fff",1]],"shade":"M88.6 29.5l2.4 2.9 1.9 2.8 2.4 6.3 .5 3.3 .1 5.3-1.5 6.6-1.9 4.3-2 3.3-4.8 5.4-5.7 4.3-7.2 3.3-6.2 1.5-6.7 .1-3.3-.2-9.6-1.8-3.3-1.5-2.4-1.9-8.6-8.9-5.3-3.9-3.3-.1-2.9 .2-3.3 .8-5.8 0-4.3-1-2.9-1.9 .6-.6 3.8-1.3 10.5-2.5 4.3 .9 1.4-.1 2.2-1.7 .5-1.4-.3-1.5-1.2-1.4-2.2-1.4-1.2-1.9-.6-12 .4-3.3 .5-.5 2.9 3.8 2.4 4.8 1.9 5.7 .7 5.8 .7 2.8 2.1 2.4 2.7 5.5 3.8 4.3 2.9 2.2 3.3 1 3.4-.4 6.2-3 7.1-4.5 7.3-5.6 6.6-5.9 5.9-6.5 3.7-5.3 1.7-4.2 .1-2.9z","light":"M55.6 22.8l1.9-.3 1.5 .3 .6 1 .1 .9-2 4.3-3.8 5.3-5.8 6.2-5.4 4.4-4.8 2.3-1.4 0-1.2-.5-.8-1.9 .5-3.3 2.5-4.8 3.3-4.3 2.4-2.4 5.3-3.9zM19.3 28.1l-1.4 2 .3-1.1zM21.7 49.1l.6 .5-.3 .5-.8 0zM35.8 52l1.2-.4 .9 .7 .7 1.6-.4 .9-1.2 .1-2.6-.5zM7.2 52.9l-2.9 2.9 1.2-1.6z"},"star":{"label":"Star","body":"M40.1 4.4l1.5-.4 1.9 .1 5.2 1.1 1.9 .9 13.2 14.9 17.1-.8 5.2 1.1 1.8 .9 1.7 1.6 .7 2.4-.4 1.9-9.7 23.6 5.6 23.7 .1 1.9-.6 1.4-2.1 1.8-2.3 .5-19.9-1.8-16.6 15.5-1.9 1-1.9 .3-7-1.5-2.6-2.1-.9-2.4-2.8-24.1-16-13.6-1.1-1.5-.5-1.9 .4-1.9 1.2-1.5 18.9-13.6 7.1-24.6 1-1.7z","eyes":[[53.9,53.4,7.2,18.8,-10],[65.1,49.2,7.2,18.8,-10]]},"moon":{"label":"Moon","body":"M44.4 4.3l8-.1 11.7 2.5 6.6 2.6 5.6 3.8 5.6 5.7 4.4 7.1 3.1 7.9 1.5 8.5 .1 9.4-1.6 9.4-3.2 8.9-4.9 8.4-5.9 6.8-7 5.4-7.5 3.6-8 1.7-7.5-.2-10.7-2.3-5.8-2.1-5-3-5.3-4.7-4.7-6.1-3.4-7.1-1.6-6.1 .3-4.2 .5-.9 .9-.4 7.5 1.7 6.1 5.3 1.5 0 2.8-1.1 2.5-1.8 2.3-2.3 2.2-3.1 2.7-6.3 .9-7-.9-6.6-1.3-3.1-1.6-2.5-1.8-1.9-1.3-.7-2.8 .9-6.1 3.1-1.9 .4-7-1.6-.7-1.2 .1-1.9 1.1-3.7 2.2-3.8 3.9-4.8 4.3-4.1 4.6-3.2 4.7-2.5 4.7-1.7z","eyes":[[61.3,54.8,6.9,18.1,-10],[72.4,50.7,6.9,18.1,-10]]},"cloud":{"label":"Cloud","body":"M43.6 11.6l6.7 .1 6.6 1.9 5.3 3.4 7.7 7.9 11.3 2.5 3.6 1.6 3.6 2.5 4.1 4.7 2.6 5.7 .9 6.6-1.1 6.5-1.5 3.6-1.9 2.9-4.9 5.3-17 11.4-6.8 3.5-8.9 2.8-9.5 1.3-13.1 2.5-6.5 .2-5.9-1.1-4.2-1.8-3.6-2.6-2.7-3-2.2-3.6-1.5-4.2-.7-4.1 .2-4.2 1-4.1 1.5-3.6 2.4-3.6 8.6-8.8 1.8-2.5 1.3-2.9 2.5-10.7 1.7-3.6 2.2-3.2 3.5-3.6 3.9-2.7 4.5-1.9z","eyes":[[55.7,62.2,8.5,20.1,-10.7],[74.4,55.5,6.8,20,-11.5]]},"spark":{"label":"Spark","body":"M32.9 4.3l2.9-.2 2.3 1 21.5 19.1 1.5-.7 2.4-2.3 1.9-1.1 2.3-.1 2.1 1.2 1.2 1.7 3.1 7.6 8.4 13.9 2.6 6.5 1.2 6.2-.2 7-1.6 7-3.1 6.4-4.4 5.8-5.3 4.8-6.3 3.9-6.4 2.4-7 1.4-7 .1-6.9-1.2-6.4-2.4-5.8-3.7-5-4.8-3.7-5.5-2.4-6.1-.9-4-.3-4.1 .3-4.6 .8-4.1 2.5-7 6-11 1.8-4.1 .9-3.4 3.4-21.5 1.2-2.5z","eyes":[[60.7,67.1,8.3,19.7,-11.2],[76.9,61,6.2,19.6,-12.1]]},"bear":{"label":"Bear","body":"M63.8 4.5l5.2-.4 4.9 1.4 3.9 2.8 2.9 4.4 1 3.2 .1 3.9-.5 2.7-1.7 4.4-.2 2.1 .9 2.2 3.8 4.4 2.6 3.8 1.9 3.9 1.3 3.8 1 4.4 .3 4.9-.3 4.9-1.1 4.9-2.8 7.1-4.3 6.7-5.7 5.9-6.9 4.7-7.6 3.3-7.7 1.8-8.2 .2-7.6-1.3-7.1-2.7-6.6-4.3-5.4-5.5-3.6-6.1-2.5-7.1-.8-7.1 .6-7.1 2.1-7.1-3.5-3.3-2.3-3.8-1.1-4.3 .5-5 1.3-3.2 2.5-3.3 2.9-2.2 3.8-1.5 4.4-.4 3.9 .8 3.8 2 3.2 3.3 7.1-2.9 8.2-2 1.1-.7 .9-1.3 1.3-6.1 2.2-4 3.3-3.1z","eyes":[[62.1,63.9,9,21.4,-11.5],[80.4,57,6.7,21.3,-13.3]]},"puppy":{"label":"Puppy","body":"M48.2 13.7l4.1 0 4.3 .5 7.7 2.3 3.8-2.2 3.9-.5 3.2 .8 2.8 1.7 2.2 2.7 15 26.4 .8 4.4-.3 2.2-.9 2.2-2.6 3.1-3.8 1.9-3.8 .2-3.9-1.3-3.8 6.5-4.9 5.5-5.5 4.2-6.6 3.2-4.4 1.3-4.3 .8-5 .2-4.3-.4-4.4-1-4.4-1.6-3.8-2-3.9-2.8-.4 .8-1.4 7.1-1.2 2.2-1.9 2-2.7 1.6-2.8 .6-2.7-.1-2.7-.9-2.3-1.5-1.8-2.2-1.2-2.8-.3-2.7 5.5-34.5 1.1-3.2 1.3-1.7 1.8-1.7 4.1-1.6 5.4-7.7 3.4-3.3 3.8-2.8 4.3-2.4 4.4-1.8 4.4-1.1z","eyes":[[58,51.9,8.8,20.6,-11.1],[74.8,45.6,6.3,20.5,-12.6]]},"kitty":{"label":null,"body":"M62.4 4.2l1.6-.1 1.5 1.2 7.4 21.3 3.7 6.4 6.2 7.4 3.1 5.9 1.5 4.8 .7 5.3-.2 5.4-1.1 5.3-3 7.4-4.4 6.4-5.3 5.4-6.9 4.6-7.5 3.1-8 1.7-8 .2-7.4-1.4-4.3-1.5-3.7-1.8-3.8-2.5-3.1-2.7-2.7-3-2.5-3.7-1.9-3.7-1.4-4.3-.9-5.3 .1-5.8 1.4-7 1.6-4.2 2-3.8 .8-3.2 .2-20.2 1.1-1.4 1.1-.3 1.1 .3 12.2 9.7 5.9-2.5 8-2.1 3.2-1.8 2.3-2.4 8.3-16z","eyes":[[59.6,65.1,9.4,22.6,-11.9],[77.5,58.4,7,22.5,-14]]},"bunny":{"label":null,"body":"M49.3 4.4l1.5-.4 2 1.2 1.6 2.7 1.2 3.4 1.6 8.9 .2 6-.2 6.4 .6 3 2.4 2.5 5.4 3 3.4 2.4 5.1 5.5 2.4 3.9 1.7 4 1.1 4.4 .4 4.5-.5 5.9-1.6 5.5-2.8 5.4-3.6 4.5-4.6 3.8-4.9 2.7-5.5 1.7-5.9 .7-6-.5-5.4-1.7-4.9-2.5-4.7-3.7-3.8-4.5-2.7-4.9-1.8-5.5-.7-5.9 .6-6.5 1.9-5.9 3.1-5.4 4.6-5.5-.4-2-3.4-8.4-1.8-6.9-.6-6.9 .3-3 .6-2 1.3-1.4 2-.1 2.5 1.5 2.1 2.5 4 6.9 2.1 5.5 1.7 5.9 1.5 2.1 1.8-1.6 .7-2-.4-12.4 1-8.9 1.6-4.9z","eyes":[[59.2,69.2,8.2,19.3,-12],[72.9,64,5.6,19.1,-15.4]]},"octopus":{"label":"Octopus","body":"M41.9 4.2l4.4-.2 4.5 .3 8 2 4 1.7 3.5 2.1 3.4 2.7 2.8 3 2.4 3.3 1.9 3.4 1.5 4 .8 4 .3 4-.3 4.5-.9 4-1.4 4 1.4 1.5 9.8 5.7 1.7 1.5 1.2 1.6 .9 2.3 .4 2.3-.2 2.3-.8 2.3-1.6 2.2-2.2 1.8-2.9 1.1-2.3 .1-2.2-.3-6.6-3.2 2.7 6.2 .2 4-.6 2.3-1.4 2.3-1.8 1.7-1.7 1-4 .8-4-.9-2.8-2-2.3-3.6-.3 .7 .2 5.7-1.6 3.8-1.7 1.8-2 1.3-2.6 .8-2.3 .1-3.4-.9-3-2.3-1.7-2.8-1.3-5.2-.3-.6-.6 .1-3.1 7.9-2 2.9-1.7 1.3-2.3 1-2.3 .4-2.3-.2-2.4-.8-2.4-1.7-1.7-2.3-.9-2.3-.3-2.3 .3-2.2 4.8-13.8 .4-3.4-1.2-3.4-6.9-7.9-3.4-6.4-1.2-4-.6-4 0-4 .5-4.5 1.6-5.2 2.5-5.1 3.2-4.6 4.3-4.3 5-3.7 5.3-2.7 5.7-1.9z","eyes":[[53.6,44.1,8.6,19.9,-10],[71.1,37.5,6.1,19.9,-10]]},"sprout":{"label":"Sprout","body":"M63.2 4.1l3 .2 1.2 .8 .7 1.1 .3 1.6-.2 2.1-1.6 4.2-3.6 5-4.7 4.4-4.8 3-5.4 1.7-.3 1.1 .4 2.6 .6 .5 4.7-.1 4.3 .5 6.3 1.7 6.3 3.2 5.7 4.9 4.4 6.1 2.6 6.8 .8 7.4-1.1 7.4-2.4 6.3-3.7 5.7-4.8 5-5.7 4-6.3 2.8-6.9 1.6-6.8 .2-6.8-1-4.8-1.6-4.7-2.5-4.1-3.2-3.5-3.7-2.7-4.2-2-4.7-1.1-4.7-.4-5.3 .6-4.7 1.2-4.8 2.1-4.7 2.8-4.2 3.4-3.9 4.2-3.5 4.8-2.9 5.4-2.3 0-1.6-.2-.4-3.1 1.6-3.7 .7-3.7-.2-3.7-.9-3.1-1.5-2.6-2.1-1.4-2.4 0-2.1 .9-1.6 1.5-1.2 2.6-1 2.7-.4 5.7 .5 6.3 2.6 .3-3.1 1.3-1.9 2.1-.7 2.6 .9 4-5.7 4.4-4.5 5.1-3.3z","eyes":[[59.4,69.3,8.7,20.6,-11.1],[75.5,63.2,6.3,20.6,-12.6]]},"bloom":{"label":"Blossom","body":"M45 4.1l3-.1 2.9 .4 2.9 .9 2.8 1.5 2.4 1.9 2.1 2.3 3 5.3 4-1.3 4.6-.4 4.6 .9 4 2 3.7 3.3 2.7 4 1.5 4.6 .4 4.6-.7 4.6-1.9 4.6-2.2 3.3-4.1 3.6-.5 1.1 3.1 4.1 1.6 2.8 1.2 3.5 .6 3.4-.1 4.1-.8 3.4-1.4 3.5-1.9 2.9-2.3 2.5-2.8 2-3 1.5-2.8 .9-3.5 .3-2.8-.2-6.4-2-2.8 4.9-4.1 3.9-5.1 2.5-5.8 .8-4-.6-4-1.7-3.5-2.6-2.5-3.1-2.3-4.6-.9-4.6 .3-5.1 1.4-4.6-6.3-2.6-2.7-2-2.2-2.3-1.8-2.9-1.2-2.9-.8-3.4-.2-3.5 .4-3.4 1.1-3.5 1.8-3.4 2.2-2.9 2.8-2.4 2.9-1.7 3.4-1.2 4.1-.5 .3-.5-.9-5.2 .3-4.6 1.3-4.6 2.4-4.1 2.6-2.8 3.1-2.3 3.5-1.5z","eyes":[[54.2,55.2,8,18.1,-10],[69.4,49.5,5.1,18.1,-10]]},"acorn":{"label":null,"body":"M47.6 4l2.1 .6 1.3 1.5 .4 1.5-.4 5.2 .3 .3 8.8-.1 7.7 1 7.3 2.1 5.7 2.9 3.6 2.9 2.6 3 1.8 3.4 .9 3.7 0 4.1-1 3.6-1.7 2.2-3.9 3 2.9 8.3 .9 8.3-.9 8.3-2.7 7.7-4.2 6.8-2.9 3.1-3.2 2.6-6.7 3.8-3.7 1.2-4.1 .8-7.2 0-7.3-1.7-7-3.6-5.9-5.1-4.8-6.3-3.3-7.3-1.8-7.7-.1-8.3-4.5-1.5-2.6-1.7-2.6-4.1-1.1-4.1 0-4.2 1.2-4.1 2.2-4.1 2.8-3.7 5.2-4.6 6.3-3.8 7.2-3.2 8.3-2.3 .9-8.3 1.2-1.4z","eyes":[[63.6,63.3,9.6,22.7,-11.9],[79.5,57.3,6.5,22.5,-15.5]]},"squircle":{"label":"Squircle","body":"M54.5 4.2l3.9-.2 3.7 .3 11.6 2.7 3.1 1.6 2.8 1.9 2.6 2.7 2.2 3.1 2.4 4.8 1.9 5.8 3.7 19.4 .8 11.1-.4 4.7-1 4.7-1.3 3.5-1.8 3.4-4.8 5.8-6.4 4.7-8 4-14.2 5.3-9.5 2.2-7.4 .1-10.5-2.2-5.3-2.5-4.3-3.7-3.3-4.8-2.7-6.3-2.4-9.5-2.8-17.9-.2-7.8 1.3-7.9 2.2-5.3 2.8-4.2 4.1-4.2 4.3-3.1 6.3-3.4 11.6-4.6 7.9-2.7z","eyes":[[52.6,52.4,8.4,22.1,-10],[67.3,46.9,8.4,22.1,-10]]},"gumdrop":{"label":null,"body":"M38.7 4.5l4.4-.5 4.6 .8 4.1 1.9 3.7 3.2 23.2 36.6 2.3 5 1.4 5.1 .7 6.4-.7 6.4-1.8 6.1-3.1 5.7-4.1 5.1-5.2 4.2-5.8 3.1-6 1.8-6.4 .6-6.4-.6-6-1.8-5.9-3.1-5.1-4.2-4.1-5.1-3-5.4-1.9-6.4-.7-6 .5-5.9 9-41.6 2-4.1 2.6-3.2 3.4-2.5z","eyes":[[52.1,40.3,9.7,22.9,-15.2],[64.8,35.6,6.3,23,-27]]},"peanut":{"label":null,"body":"M43.5 4l6.6 .7 5.8 2.2 5.4 3.8 4.1 4.7 2 3.8 1.4 4.3 1.3 11.9 1 4.3 1.6 3.8 5.8 10.5 1.4 3.8 .8 4.3 .1 6.2-1 5.7-2.1 5.5-3.2 4.9-4.1 4.3-4.8 3.4-5.6 2.4-5.7 1.3-6.1 .1-5.8-1.1-5.7-2.2-4.7-3.1-4.3-4.1-3.3-4.8-2.5-5.7-1.2-5.7-.1-6.7 1.7-9 .4-4.3-.5-4.7-2.5-9.6-.6-3.8 .2-5.2 1.2-5.2 1.5-3.4 2.2-3.3 2.5-2.9 2.8-2.3 3.4-2.1 3.4-1.4 3.8-.9z","eyes":[[50.9,31.5,8.7,20.5,-11.9],[64.2,26.5,5.7,20.3,-16.3]]},"saucer":{"label":null,"body":"M45 22.7l6.7 .1 6.7 1.9 4.3 2.5 3.5 3.1 2.8 3.5 2.5 4.5 6.8 .9 5.6 1.2 4.5 1.6 3.5 2.1 2.8 2.8 1.3 3.5-.5 3.5-2 3.5-2.6 2.8-3.5 2.8-4.5 2.8-5.1 2.6-12 4.4-13.6 3.1-13.6 1.5-12.6-.3-5.5-.7-5-1.2-4.1-1.6-3.5-2-2.8-3.1-1.1-3 .5-3.5 2-3.6 2.7-3 3.7-2.9 10.3-5.6 .7-5.1 1.5-4.5 2.6-4.5 3.1-3.5 3-2.4 3.5-2 3.5-1.4z","eyes":[[53.6,45,7.8,18.4,-14.5],[66.2,40.3,5,18.3,-25.1]]},"beacon":{"label":null,"body":"M40 4.1l2.7 0 2.5 .9 2 1.7 1.1 2.1 .5 2-.2 2.1-2.1 4.1-.4 1.6 1.5 7.7 9-3.1 4.1-.2 18.5 4 3.1 1.6 2.4 2.3 1.3 2.1 .9 2.6 5.8 33.4-.4 3.1-1.3 3.1-2 2.5-2.6 1.9-41.7 15.7-4.1 .7-19.6-4-3.5-1.9-2.5-2.5-1.2-2.1-.8-2.6-5.7-32.9 .4-3.1 1-2.7 1.7-2.5 2.4-1.9 28.4-10.9-1.5-9.3-.7-1-3.5-3.3-.9-1.9-.4-2 .5-2.6 1.1-2.1 1.7-1.5z","eyes":[[55.5,65.3,8.4,22.1,-10],[74.2,58.3,8.4,22.1,-10]]},"pebbles":{"label":null,"body":"M47.3 4.5l2.7-.4 2.7 .1 13.7 3 4.3 2.1 3.3 3.4 1.3 2.2 1 2.8 2 12-.5 4.3-3.1 7.7 .2 .5 8.4 1.9 2.7 1 3.3 2.1 2.7 2.8 2.4 4.3 1.4 6.5 .1 4.4-.8 3.8-1.3 2.7-2 2.8-2.4 2.2-2.7 1.6-45.5 17-3.3 .6-3.2-.2-19.2-4.2-4.9-2.8-3.4-3.8-1.9-4.4-1.3-7.7 .2-3.2 .8-2.8 1.3-2.7 2-2.7 3.2-2.8 7.9-3.8 2.5-2.2-.4-1.6-5.4-6.1-1.8-3.8-2.3-12.5 .2-3.3 .7-2.7 2.6-4.4 2.2-2 2.2-1.4z","eyes":[[51.2,34.1,6.9,18.1,-10],[66.4,28.4,6.9,18.1,-10]]},"plus":{"label":null,"body":"M44.6 4.3l3.3-.1 11.9 2.5 2.5 1.3 1.3 1.4 .7 1.6 2.1 11.4 4.1-1.2 2.1 0 12.3 2.6 2.8 1.6 1.2 1.5 .7 1.5 3.8 21.6-.5 3.1-1 1.5-1.3 1.3-17 6.6 3.4 20.4-.4 2.5-1.2 2.1-2.3 1.6-19 6.9-2-.2-11.9-2.5-2.5-1.3-1.3-1.4-.7-1.6-2.1-11.4-4.1 1.2-2.1 0-12.3-2.6-2.8-1.6-1.2-1.5-.7-1.5-3.8-21.6 .5-3.1 1-1.5 1.3-1.3 17-6.6-3.4-20.4 .2-2 1.1-2.2 2.6-2z","eyes":[[54.5,53.1,6.1,15.9,-10],[64.5,49.4,6.1,15.9,-10]]},"magnet":{"label":null,"body":"M71.9 4.2l1.2-.2 12.1 2.6 .5 .3 .6 1 6.2 35.6 .6 5.8-.1 5.7-.7 5.8-1.5 5.7-2.2 5.8-4.2 7.3-5.5 6.5-6.5 5-7.1 3.4-6.3 1.3-6.3 0-15.2-3.1-5.2-1.8-5.2-3-4.6-4.1-4-5.2-2.9-5.8-2.4-7.8-6.4-36.2 25-9.5 13.1 2.9 .5 .9 6.3 35.3 1.8-3.9 .5-4.7-6.3-36.1 .4-.6z","eyes":[[59.6,82.1,6.1,15.9,-10],[72,77.5,6.1,15.9,-10]]},"ring":{"label":null,"body":"M48.1 4.3l8-.1 7.8 1.8 7.3 3.5 6.7 5.4 5.2 6.7 4.1 8.3 2.3 8.9 .7 9-1 9.5-2.5 8.9-4.1 8.3-5.3 7.3-6.6 6.1-7.3 4.5-7.8 2.7-8.4 .9-7.2-.8-7.3-2.5-6.7-4.1-5.6-5.3-4.5-6.5-3.5-7.8-2-8.4-.6-8.4 .9-8.9 2.2-8.4 3.5-7.8 4.9-7.2 5.8-6.1 6.3-4.5 7.1-3.3zM50.5 33.8l2.3-.3 1.7 .4 1.6 1.1 2 2.2 1.3 2.8 .8 2.7 .4 3.4-.1 3.3-1.4 6.2-3 5.6-2.2 2.4-2.2 1.6-2.3 1-2.2 .3-1.7-.4-1.6-1.1-2.8-3.7-1.5-5.2-.1-5.5 1.2-5.6 2.4-5 3.6-4z","eyes":[[56.2,84.6,5.3,13.3,-6.8],[71.7,78.8,5.1,13.4,-6.5]]},"gem":{"label":null,"body":"M57 9.3l2.9-.4 14.9 3.5 19.6 14.1 1 1.4 .6 1.6-.5 2.6-27.1 56.5-1.6 1.8-2.1 .7-15.9-3.4-42.9-30.7-1.3-1.6-.6-1.6 .5-2.6 12-25.2 1.1-1.5 1.5-1z","eyes":[[51.4,42.9,6.7,17.7,-10],[66.1,37.4,6.7,17.7,-10]]}}
const GRADIENTS = {"aurora":[[0,"#A4FFB0"],[0.42,"#00F0E4"],[1,"#2E9EF7"]]}


    // 视图 + 角色渲染 + 样式文本各自一个作用域，避免同名工具函数互相覆盖。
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


// Starboard · 星轨蜂巢视图。由 .build-client.cjs 内联；不能有 import/export。
// 宿主只提供 React.createElement，所以整份视图用 h() 手写，不依赖 JSX。
//
//   关系  edgesOf       最后一条真实消息的 @ = 派活；synthetic = 等待
//   布局  layoutHive    主控居中，其余绕椭圆星轨；环上放不下时自动缩小舱体
//         layoutStrip   主控在左、团队在右一到两排（多任务同屏、纵向不够时）
//   布线  routeBeam     径向走直线；环上互连走外弧/内弧，避开舱体与名字
//   渲染  HiveStage / HiveCard / HiveCanvas / HiveHud / HiveTabs / HiveDock / HiveEmpty

const HIVE_STATUS_TEXT = { working: '工作中', thinking: '思考中', waiting: '等回执', failed: '失败', user: '你' }

// DS Bot 原生 Bot 色 → 身份辉光（rgb 分量，CSS 里用 rgba(var(--dsb-tint), a)）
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

// 一档密度的「最小舒适宽度」：主控 + 两颗卫星 + 两侧光束 + 左右留白。
// 舞台比它窄就整体等比收紧（舱体 / 名字块 / 留白一起缩），宽了保持标准尺寸——侧栏拖窄时自动变小。
function naturalWidthOf(modeKey) {
  const M = HIVE_MODES[modeKey] || HIVE_MODES.duo
  return M.coord + 2 * M.pod + 2 * M.beam + 2 * M.padX
}

function densityOf(modeKey, W) {
  if (!W) return 1
  return Math.max(0.55, Math.min(1, (W - 8) / naturalWidthOf(modeKey)))
}

// 面板宽度 → 外围 chrome（HUD / 页签 / 待机坞 / 卡片圆角）的密度系数，1 = 标准
function chromeDensityOf(width) {
  if (!width) return 1
  return Math.max(0.7, Math.min(1, width / 460))
}

const HIVE_HEAD_H = 28   // 任务卡头部高度，与 .dsb-task__head 的盒模型一致
const HIVE_GAP = 12      // 卡片间距
const HIVE_PAD_X = 12    // 画布左右内边距
const HIVE_PAD_Y = 16    // 画布上下内边距合计

function singleTaskFills(naturalTotal, canvasHeight) {
  return naturalTotal <= canvasHeight - HIVE_PAD_Y + 1
}

function hiveStyleText() {
  return [
    '.dsb-root { position: relative; height: 100%; min-height: 0; display: flex; flex-direction: column; overflow: hidden;',
    '  font-family: var(--dsb-font); color: var(--dsb-text-1); -webkit-font-smoothing: antialiased;',
    '  background: radial-gradient(130% 80% at 50% -10%, var(--dsb-stage-2) 0%, var(--dsb-stage-1) 46%, var(--dsb-stage-0) 100%); }',
    '.dsb-root *, .dsb-root *::before, .dsb-root *::after { box-sizing: border-box; }',
    '.dsb-root::before { content: ""; position: absolute; inset: 0; pointer-events: none; opacity: .5;',
    '  background-image: radial-gradient(var(--dsb-star) .8px, transparent 1.1px), radial-gradient(var(--dsb-star) .6px, transparent 1px);',
    '  background-size: 58px 58px, 97px 97px; background-position: 0 0, 31px 47px;',
    '  -webkit-mask-image: radial-gradient(120% 90% at 50% 30%, #000 0%, transparent 78%);',
    '          mask-image: radial-gradient(120% 90% at 50% 30%, #000 0%, transparent 78%); }',

    // ── HUD ──（--dsb-k = 面板密度：侧栏拖窄时外围 chrome 一起收紧）
    '.dsb-hud { position: relative; z-index: 1; flex: 0 0 auto; padding: calc(12px * var(--dsb-k, 1)) calc(14px * var(--dsb-k, 1)) calc(10px * var(--dsb-k, 1)); display: grid;',
    '  grid-template-columns: auto 1fr auto; column-gap: calc(10px * var(--dsb-k, 1)); row-gap: calc(9px * var(--dsb-k, 1)); align-items: center; }',
    '.dsb-hud__brand { width: calc(34px * var(--dsb-k, 1)); height: calc(34px * var(--dsb-k, 1)); border-radius: calc(11px * var(--dsb-k, 1)); display: grid; place-items: center; color: #fff;',
    '  background: linear-gradient(140deg, #6f80ff 0%, #4d6bfe 45%, #2f49d8 100%);',
    '  box-shadow: 0 0 0 1px rgba(255,255,255,.14) inset, 0 8px 22px -8px rgba(77,107,254,.9); }',
    '.dsb-hud__title { display: flex; align-items: center; gap: calc(8px * var(--dsb-k, 1)); font-size: max(12px, calc(15px * var(--dsb-k, 1))); font-weight: 700; letter-spacing: .01em; }',
    '.dsb-hud__live { width: 7px; height: 7px; border-radius: 50%; background: var(--dsb-ok);',
    '  box-shadow: 0 0 0 3px rgba(43,217,138,.18); animation: dsb-pulse 2.4s ease-in-out infinite; }',
    '.dsb-hud__live[data-stale="true"] { background: var(--dsb-wait); box-shadow: 0 0 0 3px rgba(242,184,75,.18); animation: none; }',
    '.dsb-hud__sub { margin-top: 2px; font-size: max(10px, calc(11.5px * var(--dsb-k, 1))); color: var(--dsb-text-3); display: flex; gap: 6px; align-items: center; white-space: nowrap; }',
    '.dsb-hud__sub b { font-family: var(--dsb-mono); font-weight: 600; color: var(--dsb-text-2); }',
    '.dsb-hud__sub .dsb-amber { color: var(--dsb-wait); }',
    '.dsb-hud__actions { display: flex; gap: calc(6px * var(--dsb-k, 1)); }',
    '.dsb-hud__btn { width: calc(30px * var(--dsb-k, 1)); height: calc(30px * var(--dsb-k, 1)); border-radius: calc(9px * var(--dsb-k, 1)); border: 1px solid var(--dsb-hair); padding: 0;',
    '  background: var(--dsb-card); color: var(--dsb-text-2); display: grid; place-items: center; cursor: pointer;',
    '  transition: background-color .15s ease, border-color .15s ease, color .15s ease; }',
    '.dsb-hud__btn:hover { color: var(--dsb-text-1); border-color: var(--dsb-card-border); }',
    '.dsb-hud__btn[data-active="true"] { color: var(--dsb-accent-2); border-color: rgba(124,141,255,.45); background: rgba(77,107,254,.14); }',
    '.dsb-hud__btn:focus-visible, .dsb-tab:focus-visible, .dsb-retry:focus-visible, .dsb-dock__item:focus-visible { outline: 2px solid var(--dsb-accent-2); outline-offset: 2px; }',
    '.dsb-hud__meter { grid-column: 1 / -1; height: 4px; border-radius: 99px; display: flex; gap: 3px; }',
    '.dsb-hud__meter i { display: block; height: 100%; border-radius: 99px; }',
    '.dsb-hud__meter .dsb-m-work { background: linear-gradient(90deg, var(--dsb-accent), var(--dsb-cyan)); box-shadow: 0 0 12px rgba(98,214,255,.45); }',
    '.dsb-hud__meter .dsb-m-wait { background: var(--dsb-wait); }',
    '.dsb-hud__meter .dsb-m-idle { background: var(--dsb-orbit); }',

    // ── 任务页签 ──
    '.dsb-tabs { position: relative; z-index: 1; flex: 0 0 auto; display: flex; gap: calc(6px * var(--dsb-k, 1)); padding: 0 calc(14px * var(--dsb-k, 1)) calc(10px * var(--dsb-k, 1)); overflow-x: auto; scrollbar-width: none; }',
    '.dsb-tabs::-webkit-scrollbar { display: none; }',
    '.dsb-tab { flex: 0 0 auto; height: calc(26px * var(--dsb-k, 1)); padding: 0 calc(11px * var(--dsb-k, 1)) 0 calc(9px * var(--dsb-k, 1)); border-radius: 99px; display: inline-flex; align-items: center; gap: calc(6px * var(--dsb-k, 1));',
    '  font: inherit; font-size: max(10.5px, calc(11.5px * var(--dsb-k, 1))); font-weight: 600; color: var(--dsb-text-2); background: var(--dsb-card);',
    '  border: 1px solid var(--dsb-hair); white-space: nowrap; cursor: pointer;',
    '  transition: background-color .15s ease, border-color .15s ease, color .15s ease; }',
    '.dsb-tab i { width: 6px; height: 6px; border-radius: 50%; background: rgb(var(--dsb-tint, 124,141,255)); box-shadow: 0 0 8px rgb(var(--dsb-tint, 124,141,255)); }',
    '.dsb-tab:hover { color: var(--dsb-text-1); }',
    '.dsb-tab[aria-pressed="true"] { color: var(--dsb-text-1); background: rgba(77,107,254,.16); border-color: rgba(124,141,255,.5); }',

    // ── 画布与任务卡 ──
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
    '.dsb-task { position: relative; display: flex; flex-direction: column; border-radius: calc(18px * var(--dsb-k, 1)); border: 1px solid var(--dsb-card-border);',
    '  background: var(--dsb-card); box-shadow: var(--dsb-shadow-card), inset 0 1px 0 var(--dsb-card-hi); overflow: hidden; }',
    '.dsb-task::before { content: ""; position: absolute; inset: 0; pointer-events: none;',
    '  background: radial-gradient(120% 90% at 50% -20%, rgba(var(--dsb-card-tint, 124,141,255), .22), transparent 62%); }',
    '.dsb-task__head { position: relative; display: flex; align-items: center; gap: calc(8px * var(--dsb-k, 1)); padding: calc(10px * var(--dsb-k, 1)) calc(12px * var(--dsb-k, 1)) 0; height: 28px; flex: 0 0 auto; }',
    '.dsb-task__dot { width: 8px; height: 8px; border-radius: 50%; flex: 0 0 auto; background: rgb(var(--dsb-card-tint, 124,141,255));',
    '  box-shadow: 0 0 10px rgb(var(--dsb-card-tint, 124,141,255)); }',
    '.dsb-task__name { font-size: max(11px, calc(12.5px * var(--dsb-k, 1))); font-weight: 700; letter-spacing: .01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }',
    '.dsb-task__stats { margin-left: auto; font-size: max(10px, calc(11px * var(--dsb-k, 1))); color: var(--dsb-text-3); display: flex; gap: 6px; align-items: center; white-space: nowrap; flex: 0 0 auto; }',
    '.dsb-task__stats b { font-family: var(--dsb-mono); font-weight: 600; color: var(--dsb-text-2); }',
    '.dsb-task__stats .dsb-amber { color: var(--dsb-wait); }',
    '.dsb-stage { position: relative; flex: 1 1 auto; min-height: 0; }',
    '.dsb-beams { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }',
    '.dsb-orbit { fill: none; stroke: var(--dsb-orbit); stroke-width: 1; stroke-dasharray: 2 7; stroke-linecap: round; }',

    // ── 角色舱（玻璃舱） ──
    // .dsb-pod 的原点 = 舱体圆心；名字块绝对定位在圆心下方或上方，光束端点才能对准。
    '.dsb-pod { position: absolute; width: 0; height: 0; margin: 0; padding: 0; border: 0; background: none;',
    '  font: inherit; color: inherit; text-align: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }',
    '.dsb-pod--static { cursor: default; }',
    '.dsb-pod:focus { outline: none; }',
    '.dsb-pod:focus-visible .dsb-pod__body { box-shadow: 0 0 0 2px var(--dsb-accent-2), var(--dsb-pod-shadow); }',
    '.dsb-pod:hover .dsb-pod__body { filter: brightness(1.08); }',
    '.dsb-pod__glow { position: absolute; top: calc(var(--dsb-pod) / -2 - 10px); left: calc(var(--dsb-pod) / -2 - 10px);',
    '  width: calc(var(--dsb-pod) + 20px); height: calc(var(--dsb-pod) + 20px); border-radius: 50%; pointer-events: none;',
    '  background: radial-gradient(circle, rgba(var(--dsb-tint), .34) 0%, rgba(var(--dsb-tint), .10) 44%, transparent 70%); }',
    '.dsb-pod__body { position: absolute; top: calc(var(--dsb-pod) / -2); left: calc(var(--dsb-pod) / -2); width: var(--dsb-pod); height: var(--dsb-pod);',
    '  border-radius: 50%; display: grid; place-items: center; background: var(--dsb-pod-bg); box-shadow: var(--dsb-pod-shadow);',
    '  transition: filter .15s ease; }',
    '.dsb-pod__body::after { content: ""; position: absolute; inset: 0; border-radius: 50%; border: 1px solid var(--dsb-pod-ring); pointer-events: none; }',
    '.dsb-pod__char { position: relative; display: grid; place-items: center; filter: drop-shadow(0 3px 6px rgba(0,0,0,.45));',
    '  animation: dsb-ava-work 2.4s ease-in-out infinite; animation-delay: var(--dsb-ava-delay, 0s); }',
    // 头像动效：按状态换动作，幅度都压得很小，别抢光束的戏
    '.dsb-pod--thinking .dsb-pod__char { animation: dsb-ava-think 3.4s ease-in-out infinite; }',
    '.dsb-pod--waiting .dsb-pod__char { animation: dsb-ava-breathe 2.2s ease-in-out infinite; }',
    '.dsb-pod--failed .dsb-pod__char { animation: dsb-ava-shake 6s ease-in-out infinite; }',
    '.dsb-pod--user .dsb-pod__char { animation: none; }',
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
    '.dsb-pod--failed .dsb-pod__ring .dsb-arc { stroke: var(--dsb-fail); stroke-linecap: round; stroke-dasharray: 96 0; }',
    '.dsb-pod--user .dsb-pod__ring .dsb-arc { stroke: var(--dsb-text-3); stroke-linecap: round; stroke-dasharray: 2 6; }',
    '.dsb-pod__pulse { position: absolute; top: calc(var(--dsb-pod) / -2 - 5px); left: calc(var(--dsb-pod) / -2 - 5px);',
    '  width: calc(var(--dsb-pod) + 10px); height: calc(var(--dsb-pod) + 10px); border-radius: 50%; border: 1.5px solid var(--dsb-wait);',
    '  opacity: 0; animation: dsb-ripple 2.2s ease-out infinite; pointer-events: none; }',
    // 标签宽度由布局算好（--dsb-label-w），不用 max-content：标签绝对定位在 0 宽的舱体里，
    // 内在尺寸在宿主里会被算成随机宽度（出现过「Software En…」这种误截断）。
    // 名字块字号固定 12px / 10.5px：窄面板里只缩舱体与留白，字号再小会截断且难读
    '.dsb-pod__label { position: absolute; left: 0; top: calc(var(--dsb-pod) / 2 + 7px); transform: translateX(calc(-50% + var(--dsb-shift, 0px)));',
    '  display: flex; flex-direction: column; align-items: center; pointer-events: none; width: var(--dsb-label-w, max-content); }',
    '.dsb-pod--up .dsb-pod__label { top: auto; bottom: calc(var(--dsb-pod) / 2 + 7px); flex-direction: column-reverse; }',
    '.dsb-pod__name { font-size: 12px; font-weight: 650; line-height: 1.15; text-align: center; max-width: var(--dsb-name-max, 112px); overflow: hidden;',
    '  text-shadow: var(--dsb-name-shadow); white-space: nowrap; display: inline-flex; align-items: center; justify-content: center; gap: 5px; width: 100%; }',
    '.dsb-pod__name > span:last-child { min-width: 0; overflow: hidden; text-overflow: ellipsis; }',
    '.dsb-pod--coord .dsb-pod__name { max-width: 156px; }',
    '.dsb-pod__meta { margin-top: 2px; font-size: 10.5px; line-height: 1.1; color: var(--dsb-text-3); display: flex; align-items: center; gap: 4px; white-space: nowrap; }',
    '.dsb-pod--up .dsb-pod__meta { margin-top: 0; margin-bottom: 2px; }',
    '.dsb-pod__meta i { width: 5px; height: 5px; border-radius: 50%; background: currentColor; }',
    '.dsb-pod--working .dsb-pod__meta { color: var(--dsb-accent-2); }',
    '.dsb-pod--thinking .dsb-pod__meta { color: var(--dsb-cyan); }',
    '.dsb-pod--waiting .dsb-pod__meta { color: var(--dsb-wait); }',
    '.dsb-pod--failed .dsb-pod__meta { color: var(--dsb-fail); }',
    '.dsb-pod__crown { flex: 0 0 auto; height: 13px; padding: 0 5px; border-radius: 99px;',
    '  font-size: 9px; font-weight: 700; letter-spacing: .04em; display: inline-flex; align-items: center; color: #0b1020; white-space: nowrap;',
    '  text-shadow: none; background: linear-gradient(180deg, #ffe9a8, #f2b84b); box-shadow: 0 3px 8px -4px rgba(242,184,75,.8); }',
    '.dsb-pod--user .dsb-pod__name { color: var(--dsb-text-2); }',
    '.dsb-pod--user .dsb-pod__body { background: radial-gradient(circle at 50% 28%, rgba(255,255,255,.12), rgba(255,255,255,.03) 70%); }',

    // 紧凑模式（多任务同屏）：只留名字，状态靠环与色
    '.dsb-task[data-mode="crowd"] .dsb-pod__label { top: calc(var(--dsb-pod) / 2 + 5px); }',
    '.dsb-task[data-mode="crowd"] .dsb-pod--up .dsb-pod__label { top: auto; bottom: calc(var(--dsb-pod) / 2 + 5px); }',
    '.dsb-task[data-mode="crowd"] .dsb-pod__name { font-size: 11px; }',
    '.dsb-task[data-mode="crowd"] .dsb-pod__meta { display: none; }',
    '.dsb-task[data-mode="crowd"] .dsb-pod__crown { height: 12px; font-size: 8.5px; padding: 0 4px; }',

    // 传送带模式（多任务同屏且纵向不够）：只留名字，名字过长省略
    '.dsb-task[data-mode="strip"] .dsb-pod__label { top: calc(var(--dsb-pod) / 2 + 5px); }',
    '.dsb-task[data-mode="strip"] .dsb-pod--up .dsb-pod__label { top: auto; bottom: calc(var(--dsb-pod) / 2 + 5px); }',
    '.dsb-task[data-mode="strip"] .dsb-pod__meta { display: none; }',
    '.dsb-task[data-mode="strip"] .dsb-pod__name { font-size: 11px; }',
    '.dsb-task[data-mode="strip"] .dsb-pod__name > span:last-child { display: inline-block; max-width: var(--dsb-name-max, 74px); overflow: hidden; text-overflow: ellipsis; vertical-align: bottom; }',
    '.dsb-root .dsb-pod__name > span:last-child { max-width: var(--dsb-name-max, 112px); }',
    '.dsb-task[data-mode="strip"] .dsb-pod__crown { height: 12px; font-size: 8.5px; padding: 0 4px; }',

    // ── 待机坞 ──（格子与头像跟着面板密度缩，窄侧栏里不再是一排 30px 大圆）
    '.dsb-dock { position: relative; z-index: 1; flex: 0 0 auto; margin: 0 calc(12px * var(--dsb-k, 1)) calc(12px * var(--dsb-k, 1)); padding: calc(8px * var(--dsb-k, 1)) calc(10px * var(--dsb-k, 1)) calc(9px * var(--dsb-k, 1)); border-radius: calc(14px * var(--dsb-k, 1));',
    '  background: var(--dsb-dock); border: 1px solid var(--dsb-hair); backdrop-filter: blur(8px); box-shadow: inset 0 1px 0 var(--dsb-card-hi); }',
    '.dsb-dock__head { display: flex; align-items: center; gap: 6px; font-size: max(9.5px, calc(10.5px * var(--dsb-k, 1))); font-weight: 650; color: var(--dsb-text-3); letter-spacing: .06em; }',
    '.dsb-dock__head b { font-family: var(--dsb-mono); color: var(--dsb-text-2); }',
    '.dsb-dock__row { margin-top: calc(7px * var(--dsb-k, 1)); display: flex; gap: calc(7px * var(--dsb-k, 1)); flex-wrap: wrap; }',
    '.dsb-dock__item { position: relative; width: calc(30px * var(--dsb-k, 1)); height: calc(30px * var(--dsb-k, 1)); padding: 0; border: 0; border-radius: 50%; display: grid; place-items: center;',
    '  background: var(--dsb-pod-bg); box-shadow: inset 0 1px 0 rgba(255,255,255,.10), 0 0 0 1px var(--dsb-pod-ring); opacity: .62; cursor: pointer;',
    '  animation: dsb-float 5.6s ease-in-out infinite; transition: opacity .15s ease, transform .15s ease; }',
    '.dsb-dock__item:nth-child(2n) { animation-delay: -1.7s; }',
    '.dsb-dock__item:nth-child(3n) { animation-delay: -3.1s; }',
    '.dsb-dock__item:hover { opacity: 1; }',
    // 头像要显式给尺寸：宿主里有 button > svg 之类的全局规则会把只带 width/height 属性的 svg 压成几像素
    '.dsb-dock__glyph { display: grid; place-items: center; width: calc(20px * var(--dsb-k, 1)); height: calc(20px * var(--dsb-k, 1)); flex: 0 0 auto;',
    '  animation: dsb-ava-idle 4.2s ease-in-out infinite; }',
    '.dsb-dock__glyph > svg { display: block; width: calc(18px * var(--dsb-k, 1)); height: calc(18px * var(--dsb-k, 1)); flex: 0 0 auto; }',
    '.dsb-dock__item:nth-child(2n) .dsb-dock__glyph { animation-delay: -1.4s; }',
    '.dsb-dock__item:nth-child(3n) .dsb-dock__glyph { animation-delay: -2.8s; }',
    '.dsb-dock__item:nth-child(5n) .dsb-dock__glyph { animation-delay: -3.6s; }',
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
    '.dsb-banner { position: relative; z-index: 1; flex: 0 0 auto; display: flex; align-items: center; gap: 6px; margin: 0 calc(12px * var(--dsb-k, 1)) calc(8px * var(--dsb-k, 1)); padding: 6px 10px;',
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
    '@keyframes dsb-float { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-1.5px) } }',
    '@keyframes dsb-skeleton-flow { from { background-position: 120% 0 } to { background-position: -120% 0 } }',
    '@keyframes dsb-eye-blink { 0%,90%,100% { transform: scaleY(1) } 95% { transform: scaleY(.08) } }',
    '.dsb-root .dsb-eye-blink { transform-box: fill-box; transform-origin: center; animation: dsb-eye-blink 4.6s ease-in-out infinite; }',
    // 头像动效：干活=点头、思考=歪头晃、等待=呼吸、失败=偶尔抖一下、待命=慢呼吸
    '@keyframes dsb-ava-work { 0%,100% { transform: translateY(0) rotate(0deg) } 30% { transform: translateY(-1.6px) rotate(-2.5deg) } 65% { transform: translateY(-.6px) rotate(2deg) } }',
    '@keyframes dsb-ava-think { 0%,100% { transform: rotate(-5deg) translateY(0) } 50% { transform: rotate(5deg) translateY(-1px) } }',
    '@keyframes dsb-ava-breathe { 0%,100% { transform: scale(1) } 50% { transform: scale(1.07) } }',
    '@keyframes dsb-ava-shake { 0%,84%,100% { transform: translateX(0) } 88% { transform: translateX(-2px) } 92% { transform: translateX(2px) } 96% { transform: translateX(-1px) } }',
    '@keyframes dsb-ava-idle { 0%,100% { transform: scale(1) } 50% { transform: scale(1.08) } }',

    // 动效开关与系统 reduced-motion：CSS 动画全部停掉（SMIL 由组件按 motion 开关决定是否渲染）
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

  // Unique per mounted component. React 18's useId is stable across renders and unique
  // per instance; an older host falls back to a per-mount counter, which still keeps two
  // simultaneous boards from sharing SVG ids.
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
  // 环上角度：先给等角基准，再按椭圆弧长均匀重排（高瘦椭圆上等角会让上下挤、两侧空）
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

  // 名字块宽度估算（按 12px 字号算，d = 舞台密度：窄面板里字号一起缩）
  function estimateLabelWidth(node, d) {
    const k = d == null ? 1 : d
    const name = String(node.name || '')
    let w = 0
    for (const ch of name) w += ch.charCodeAt(0) > 0x2e7f ? 12 : 6.7
    if (node.coord) w += 33
    return Math.min(node.coord ? 156 : 112, Math.max(26, w)) * k
  }

  // 标签避让：名字块不能压到别的舱体、别的名字块或舞台边界。
  // 候选顺序 = 先原位、再向外侧平移、最后翻到舱体另一侧；取冲突最少的一个。
  // lockUp = 传送带两排布局：顶排标签必须在上、底排必须在下，中间留给光束走廊。
  function resolveLabels(pos, nodes, W, H, labelH, gap, center, lockUp, d) {
    const items = []
    for (const node of nodes) {
      const p = pos[node.id]
      if (!p) continue
      items.push({ id: node.id, node, p, hw: Math.min(estimateLabelWidth(node, d), p.labelMax || 999) / 2 })
    }
    const circles = items.map((it) => ({ id: it.id, x: it.p.x, y: it.p.y, r: it.p.pod / 2 }))
    const rectOf = (it, up, shift) => {
      const cx = it.p.x + shift
      const y0 = up ? it.p.y - it.p.pod / 2 - gap - labelH : it.p.y + it.p.pod / 2 + gap
      return { x0: cx - it.hw, x1: cx + it.hw, y0, y1: y0 + labelH }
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
          // 平移后若越出舞台左右边界，就地夹回边界内（只改标签位置，不改舱体）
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

  function layoutHiveRaw(nodes, W, availH, modeKey, viewH, scale, dense, fill, cap, density, noLabels) {
    const base0 = HIVE_MODES[modeKey] || HIVE_MODES.duo
    // 舞台密度：窄面板里舱体 / 名字块 / 留白一起等比收紧（侧栏拖窄时自动变小）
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
    // 光束优先于图标：先给线留够长度（不低于 BEAM_FLOOR），舱体放不下就由 layoutHive 缩舱体让位
    const beam = Math.max(BEAM_FLOOR, Math.round(base0.beam * d))
    const seg = Math.round(beam * 0.6)   // 纵向绕行时至少露出这么一截光束
    // 紧凑标签：只留名字（11px），不给状态文字留位；环太挤时自动切换
    // 名字块字号不跟密度缩（12px 已经是可读下限，再小会截断），只缩舱体与留白
    const compact = dense || modeKey === 'crowd'
    const nameH = compact ? 18 : base0.name
    // noLabels：卫星名字块整个收起来（悬停仍可看），纵向不再给它留位——省下的空间全给光束
    const satLabelH = noLabels ? 0 : nameH
    const coord = nodes.find((n) => n.coord) || nodes[0]
    const others = nodes.filter((n) => n !== coord)
    const n = others.length
    const rx = Math.max(M.coord / 2 + M.pod / 2 + beam, W / 2 - M.pod / 2 - M.padX)
    // 纵向净空：按「标签框 / 舱体框是否真的相交」判断，而不是按 sin 一刀切
    let ryNeed = 0
    for (const deg of anglesFor(n)) {
      const rad = (deg * Math.PI) / 180
      const s = Math.sin(rad)
      const dx = Math.abs(Math.cos(rad)) * rx
      let need = 0
      if (s < -0.3) {
        // 名字在舱体上方：只需让开主控本体与一段可见光束
        need = !noLabels && dx < M.coord / 2 + M.pod / 2 + Math.round(seg * 0.5) ? M.coord / 2 + M.pod / 2 + 8 * d + seg : 0
      } else if (s > 0.02) {
        // 下方：主控自己的名字块永远要留出（主控不收名字），卫星名字收起时只让开主控字块
        if (dx - M.pod / 2 < Math.round(beam * 0.8)) need = M.coord / 2 + nameH + 8 * d + M.pod / 2 + (noLabels ? 6 : seg)
        else if (dx < Math.round(beam * 1.5)) need = M.coord / 2 + nameH + 8 * d - M.pod / 2
      }
      if (need > 0) ryNeed = Math.max(ryNeed, need / Math.max(Math.abs(s), 0.2))
    }
    // 椭圆高度：先按周长需求拉高；标签还挤就吃满纵向预算（fill），再不行由 layoutHive 缩小舱体
    const needLen = n * (M.pod + 14 * d)
    const ryCap2 = needLen > 0 ? Math.sqrt(Math.max(0, 2 * Math.pow(needLen / (2 * Math.PI), 2) - rx * rx)) : 0
    const ryFloor = 56 * d
    const ryCap = Math.max(ryFloor, availH / 2 - M.pod / 2 - satLabelH - 8 * d - (M.padT + M.padB) / 2 - 1)
    const ry = fill
      ? Math.max(ryNeed, ryCap, ryFloor)
      : Math.max(ryNeed, Math.min(ryCap, Math.max(rx * 0.84, ryCap2)), ryFloor)
    const angles = evenAngles(rx, ry, n)
    let top = M.coord / 2 + 20 * d   // 顶部留一条绕行弧线的通道
    let bottom = M.coord / 2 + nameH + 8 * d
    for (const deg of angles) {
      const s = Math.sin((deg * Math.PI) / 180)
      const up = s < -0.3
      top = Math.max(top, -s * ry + M.pod / 2 + (up ? satLabelH + 8 * d : 0) + 2)
      bottom = Math.max(bottom, s * ry + M.pod / 2 + (up ? 0 : satLabelH + 8 * d))
    }
    let cy = M.padT + top
    const height = Math.round(cy + bottom + M.padB)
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
    // 整簇水平居中（单侧节点时避免半边空）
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
      : resolveLabels(pos, nodes, W, Math.max(height, viewH || 0), compact ? 16 : 28, compact ? 5 : 7, center, false, 1)
    return {
      pos, center, rx, ry, height, angles, mode: M, coordId: coord.id, ringCount: n,
      strip: false, hideMeta: compact, labelHits, density: d, hideLabels: !!noLabels,
    }
  }

  // 依次尝试：纵向富余就先放大一档 → 原尺寸 → 紧凑标签（去掉状态文字）→ 椭圆吃满纵向 → 缩小舱体 → 名字截断
  function layoutHive(nodes, W, availH, modeKey, viewH, density) {
    const d = density == null ? 1 : density
    // 宽度预算：放大后的簇宽不能超过舞台宽度——窄面板里纵向再富余也不许把舱体撑回原尺寸
    const growCap = (W - 8) / (naturalWidthOf(modeKey) * d)
    let scale = 1
    let dense = false
    let fill = false
    let cap = 0
    let L = layoutHiveRaw(nodes, W, availH, modeKey, viewH, 1, false, false, 0, d)
    // 单任务铺满一屏时星团容易缩在中间：纵向明显富余就把舱体放大一档（最多 1.35 倍）
    const outOfBounds = (L) => Object.keys(L.pos).some((id) => {
      const p = L.pos[id]
      return p.x - p.pod / 2 < -0.5 || p.x + p.pod / 2 > W + 0.5
    })
    if (availH && L.ringCount >= 1 && L.height < availH * 0.6) {
      const grow = Math.min(1.35, (availH * 0.6) / L.height, growCap)
      if (grow > 1.06) {
        const G = layoutHiveRaw(nodes, W, availH, modeKey, viewH, grow, false, false, 0, d)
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
        // 环上放不下：按「实际弦长 / 需要的弦长」缩小舱体，单次最多缩 25%；横向出界则每次缩 6%
        if (scale <= 0.42) break
        const k = have < need ? Math.max(0.75, Math.min(0.98, have / need)) : 0.94
        scale = Math.max(0.42, scale * k)
        L = layoutHiveRaw(nodes, W, availH, modeKey, viewH, scale, dense, fill, cap, d)
        continue
      }
      if (L.labelHits > 0) {
        if (!dense) dense = true
        else if (!fill) fill = true
        else if (scale > 0.42) scale = Math.max(0.42, scale * 0.88)
        else cap = Math.max(Math.round(40 * d), Math.round(have - 4))   // 实在放不下就把名字截断
        L = layoutHiveRaw(nodes, W, availH, modeKey, viewH, scale, dense, fill, cap, d)
        continue
      }
      break
    }
    // 收尾：名字块只能截成「DS…」这种残桩，或者循环跑完还在冲突——干脆把卫星名字整个收起来
    // （悬停仍可看），省下的横向 / 纵向空间全部让给光束，环能撑得更大，舱体也不用再为躲字而缩。
    const haveNow = L.ringCount >= 2 ? minSpacing(L.rx, L.ry, L.angles) : Infinity
    const tight = L.labelHits > 0 ? Math.max(26, Math.round(haveNow - 4)) : (cap || 999)
    if (L.labelHits > 0) L = layoutHiveRaw(nodes, W, availH, modeKey, viewH, scale, true, true, tight, d)
    if (L.labelHits > 0 || tight < LABEL_MIN_READABLE) {
      L = layoutHiveRaw(nodes, W, availH, modeKey, viewH, scale, true, true, 0, d, true)
    }
    return L
  }

  // ── 紧凑「传送带」布局：主控在左，其余在右侧一到两排 ──
  function layoutStrip(nodes, W, viewH, modeKey, density) {
    const d = density == null ? 1 : density
    const base0 = HIVE_MODES[modeKey] || HIVE_MODES.duo
    const M = d === 1 ? base0 : { ...base0, pod: Math.round(base0.pod * d), coord: Math.round(base0.coord * d) }
    const coord = nodes.find((n) => n.coord) || nodes[0]
    const others = nodes.filter((n) => n !== coord)
    const n = others.length
    let rows = n >= 2 ? 2 : 1
    const padX = Math.round(16 * d)
    const labelH = 18
    const labelBlock = 6 + labelH
    // 光束优先：主控与卫星之间的走廊、以及两排之间的走廊都按 beam 给，舱体放不下就缩舱体
    const beamX = Math.max(BEAM_FLOOR, Math.round(base0.beam * 0.8 * d))
    const corridor = Math.max(26, Math.round(base0.beam * 0.6 * d))   // 两排之间的光束走廊高度
    const coordSize = M.coord
    const xa = padX + coordSize / 2
    // 横向放不下（舱体会互相压）才拆成三排，三排没有光束走廊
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
    // 纵向：两排时顶排标签在上、底排标签在下，中间留一条光束走廊；单排/三排标签都在下方
    const rowY = []
    let height
    if (rows === 2) {
      const y0 = 10 + labelBlock + pod / 2
      rowY.push(y0, y0 + pod + corridor)
      height = Math.round(rowY[1] + pod / 2 + labelBlock + 10)
    } else if (rows === 1) {
      const y = 22 + pod / 2          // 上方留出绕行弧线的余量
      rowY.push(y)
      height = Math.round(y + pod / 2 + labelBlock + 10)
    } else {
      const y0 = 12 + pod / 2
      for (let r = 0; r < rows; r++) rowY.push(y0 + r * (rowH + 10))
      height = Math.round(rowY[rows - 1] + pod / 2 + labelBlock + 10)
    }
    const cy = rows === 2 ? (rowY[0] + rowY[1]) / 2 : rowY[Math.floor(rows / 2)]
    const shiftY = viewH && viewH > height ? (viewH - height) / 2 : 0
    // 名字宽度上限跟着舱体间距走，长名字用省略号收尾，避免相邻标签互相压
    const spacing = perRow > 1 ? (xb - x0) / (perRow - 1) : xb - x0
    const labelMax = Math.max(38, Math.min(74, Math.floor(spacing + 4)))
    const pos = {}
    pos[coord.id] = { x: xa, y: cy + shiftY, pod: coordSize, isCenter: true, angle: null, labelUp: false }
    others.forEach((node, i) => {
      const row = Math.floor(i / perRow)
      const col = i % perRow
      const cnt = Math.min(perRow, n - perRow * row)
      // 单排只放一个舱体时（两个组员），错开一点，别叠成一条竖线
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
    resolveLabels(pos, nodes, W, Math.max(height, viewH || 0), 16, 5, center, rows === 2, 1)
    return {
      pos, center, rx: 0, ry: 0, height, mode: M, coordId: coord.id, ringCount: n,
      strip: true, hideMeta: false, labelHits: 0, density: d,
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
          // 起点 / 终点的舱体圆必须跳过（线就是从它们边缘出发的）；
          // 但两端自己的名字块要避开——终点整条路径都不许压字，起点只放行开头一小段。
          if (!pod.rect) continue
          if (isB || t > 0.25) {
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
      // 传送带：从舱体边缘进出，中间贴着两排之间的走廊走，像一条总线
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
        // 传送带（无走廊时）：优先走两排之间的空档，绕开近处舱体与名字
        const toMid = mid.y - L.center.y > 0 ? -1 : 1
        for (const k of [0.14, 0.28, 0.42, 0.6]) {
          cands.push({ x: mid.x, y: mid.y + toMid * chord * k })
          cands.push({ x: mid.x, y: mid.y - toMid * chord * k })
        }
      } else {
        cands.push({ x: mid.x + nx * chord * 0.1, y: mid.y + ny * chord * 0.1 })
        cands.push({ x: mid.x - nx * chord * 0.1, y: mid.y - ny * chord * 0.1 })
      }
    } else {
      let ox = mid.x - L.center.x
      let oy = mid.y - L.center.y
      let ol = Math.hypot(ox, oy)
      if (ol < 10) { ox = nx; oy = ny; ol = 1 }
      ox /= ol
      oy /= ol
      // 先小弧度，撞到舱体/名字再加大（对径两点的连线必须绕开主控；超宽弦需要的弧度很小）
      for (let k = 0.06; k <= 0.96; k += 0.03) {
        cands.push({ x: mid.x + ox * chord * k, y: mid.y + oy * chord * k })
        cands.push({ x: mid.x - ox * chord * k, y: mid.y - oy * chord * k })
        cands.push({ x: mid.x + nx * chord * k, y: mid.y + ny * chord * k })
        cands.push({ x: mid.x - nx * chord * k, y: mid.y - ny * chord * k })
      }
    }
    let picked = null
    // 箭头落在目标名字上时，改从侧面切入（±60° / ±92°），避免箭头压字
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
      for (const end of ends) {
        const p = curve(s, cand, end)
        if (!collides(p, pods, a.id, b.id, W, H)) { picked = p; break }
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
    if (name === 'sun') {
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

  // ── 元素：光束（彗尾三层 + 头点）与舱体 ──
  function beamElements(edge, p, id, motion, filterId) {
    const isWait = edge.kind === 'wait'
    const dur = isWait ? 3.4 : 2.1
    const color = isWait ? 'var(--dsb-wait)' : 'var(--dsb-cyan)'
    const gradId = 'dsb-bg-' + id
    const out = []
    out.push(h('defs', { key: 'defs' },
      h('linearGradient', {
        id: gradId, gradientUnits: 'userSpaceOnUse',
        x1: p.sx.toFixed(1), y1: p.sy.toFixed(1), x2: p.ex.toFixed(1), y2: p.ey.toFixed(1),
      },
      isWait
        ? [
          h('stop', { key: 0, offset: 0, stopColor: '#f2b84b', stopOpacity: 0.16 }),
          h('stop', { key: 1, offset: 1, stopColor: '#f2b84b', stopOpacity: 0.7 }),
        ]
        : [
          h('stop', { key: 0, offset: 0, stopColor: '#4d6bfe', stopOpacity: 0.3 }),
          h('stop', { key: 1, offset: 1, stopColor: '#62d6ff', stopOpacity: 0.95 }),
        ])))
    out.push(h('path', {
      key: 'base', d: p.d, fill: 'none', stroke: 'url(#' + gradId + ')',
      strokeWidth: isWait ? 2 : 2.6, strokeLinecap: 'round',
      strokeDasharray: isWait ? '2 6' : undefined,
      filter: 'url(#' + filterId + ')',
    }))
    if (motion) {
      for (const layer of [[42, 2.2, 0.26], [24, 3.2, 0.48], [10, 4.2, 0.85]]) {
        const dash = layer[0]
        out.push(h('path', {
          key: 'c' + dash, d: p.d, fill: 'none', stroke: color, strokeWidth: layer[1],
          strokeLinecap: 'round', opacity: layer[2],
          strokeDasharray: dash + ' 9999', strokeDashoffset: dash,
        },
        h('animate', {
          attributeName: 'stroke-dashoffset', from: dash, to: (dash - p.len).toFixed(1),
          dur: dur + 's', repeatCount: 'indefinite',
        })))
      }
      out.push(h('circle', {
        key: 'head', r: isWait ? 3 : 3.6, fill: isWait ? '#ffe2a6' : '#e8fbff',
        filter: 'url(#' + filterId + ')',
      },
      h('animateMotion', {
        dur: dur + 's', repeatCount: 'indefinite', path: p.d,
        calcMode: 'linear', keyPoints: '0;1', keyTimes: '0;1',
      })))
    }
    out.push(h('path', {
      key: 'arrow', d: 'M-5 -4 L1 0 L-5 4', fill: 'none', stroke: color, strokeWidth: 2,
      strokeLinecap: 'round', strokeLinejoin: 'round',
      transform: 'translate(' + p.ex.toFixed(1) + ' ' + p.ey.toFixed(1) + ') rotate(' + p.angle.toFixed(1) + ')',
    }))
    return out
  }

  // 头像图片：加载失败时回退到形状/字母，避免宿主里出现破图占位
  function AvatarImg({ src, alt, style, fallback }) {
    const [bad, setBad] = useState(false)
    useEffect(() => { setBad(false) }, [src])
    if (!src || bad) return fallback || null
    return h('img', { src, alt: alt || '', style, onError: () => { setBad(true) } })
  }

  function podElement(node, p, modeKey, ctx) {
    const status = node.isUser ? 'user' : (node.failed ? 'failed' : (node.activeStatus || 'working'))
    const statusText = HIVE_STATUS_TEXT[status] || '工作中'
    const size = Math.round(p.pod * 0.62)
    const mark = node.shape ? characterMarkupOf(node.shape, size) : null
    const glyph = mark
      ? h('svg', {
        width: size, height: size, viewBox: '-50 -50 100 100', 'aria-hidden': 'true', focusable: 'false',
        // 尺寸写进 style：宿主里的全局 svg 规则可能压掉 width/height 属性
        style: { width: size, height: size, display: 'block', flex: '0 0 auto' },
      },
        renderCharacter(h, {
          def: mark.def, id: mark.id, r: 50, color: node.color,
          uid: ctx.uid + '-' + node.id, status,
          reducedMotion: !ctx.motion, active: true, seed: node.name, nodeKey: node.id,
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
    const ring = h('svg', { className: 'dsb-pod__ring', viewBox: '0 0 100 100', 'aria-hidden': 'true', focusable: 'false' },
      h('circle', { className: 'dsb-halo', cx: 50, cy: 50, r: 47 }),
      h('circle', { className: 'dsb-tick', cx: 50, cy: 50, r: 47 }),
      node.coord ? h('circle', { className: 'dsb-gold', cx: 50, cy: 50, r: 52 }) : null,
      h('circle', { className: 'dsb-arc', cx: 50, cy: 50, r: 47 }))
    const label = ctx.hideLabels && !node.coord
      ? null
      : h('div', { className: 'dsb-pod__label' },
        h('div', { className: 'dsb-pod__name' },
          node.coord ? h('span', { className: 'dsb-pod__crown' }, '主控') : null,
          h('span', { title: node.name }, node.name)),
        modeKey === 'crowd' || modeKey === 'strip'
          ? null
          : h('div', { className: 'dsb-pod__meta' }, h('i'), statusText))
    const labelW = Math.min(estimateLabelWidth(node), p.labelMax || 999)
    // 名字文字的上限：主控要把「主控」冠标 + 间距让出来，否则传送带里会被压成 74px 截断
    const nameMax = node.coord ? Math.max(40, Math.round(labelW - 33)) : (p.labelMax || 0)
    // 头像动效错峰：按 id 散开，别让一整圈头像同步点头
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
      '--dsb-label-w': labelW + 'px',
      '--dsb-ava-delay': (-((avaSeed % 30) / 10)).toFixed(1) + 's',
    }
    const cls = 'dsb-pod dsb-pod--' + status + (node.coord ? ' dsb-pod--coord' : '') + (p.labelUp ? ' dsb-pod--up' : '')
    const body = h('div', { className: 'dsb-pod__body' }, ring, inner)
    if (node.isUser) {
      return h('div', { key: node.id, className: cls + ' dsb-pod--static', style, 'aria-hidden': 'true' },
        h('div', { className: 'dsb-pod__glow' }), body, label)
    }
    return h('button', {
      key: node.id,
      type: 'button',
      className: cls,
      style,
      title: node.name + ' · ' + statusText,
      'aria-label': '打开 ' + node.name + ' 的会话（' + statusText + '）',
      onClick: () => { if (ctx.onOpenSession) ctx.onOpenSession({ botId: node.id, key: node.key, name: node.name }) },
    },
    h('div', { className: 'dsb-pod__glow' }),
    status === 'waiting' ? h('div', { className: 'dsb-pod__pulse' }) : null,
    body,
    label)
  }

  function stageElements(group, L, W, H, modeKey, ctx) {
    const effMode = L.strip ? 'strip' : (L.hideMeta ? 'crowd' : modeKey)
    const compact = effMode !== modeKey || modeKey === 'crowd'
    const d = L.density == null ? 1 : L.density
    const labelH = compact ? 16 : 28
    const gap = compact ? 5 : 7
    const pods = []
    for (const node of group.nodes) {
      const p = L.pos[node.id]
      if (!p) continue
      const sh = p.nameShift || 0
      const half = Math.min(estimateLabelWidth(node), p.labelMax || 999) / 2
      // 名字收起的卫星不占障碍物，光束不必再绕一块不存在的字；
      // 绕行时给文字留 5px 呼吸：光束带辉光，贴着字边走还是会被看成压字
      const pad = 5
      const rect = ctx.hideLabels && !node.coord
        ? null
        : (p.labelUp
          ? { x0: p.x - half - pad + sh, x1: p.x + half + pad + sh, y0: p.y - p.pod / 2 - gap - labelH - 2, y1: p.y - p.pod / 2 - 3 }
          : { x0: p.x - half - pad + sh, x1: p.x + half + pad + sh, y0: p.y + p.pod / 2 + 3, y1: p.y + p.pod / 2 + gap + labelH + 2 })
      pods.push({ id: node.id, x: p.x, y: p.y, pod: p.pod, rect })
    }
    const filterId = 'dsb-soft-' + ctx.uid
    const beams = []
    edgesOf(group).forEach((edge, i) => {
      const a = L.pos[edge.from]
      const b = L.pos[edge.to]
      if (!a || !b) return
      const route = routeBeam(
        { id: edge.from, x: a.x, y: a.y, pod: a.pod, isCenter: a.isCenter },
        { id: edge.to, x: b.x, y: b.y, pod: b.pod, isCenter: b.isCenter },
        L, pods, W, H,
      )
      beams.push(h(Fragment, { key: edge.from + '>' + edge.to + ':' + edge.kind + ':' + i },
        beamElements(edge, route, ctx.uid + '-' + i, ctx.motion, filterId)))
    })
    const orbit = !L.strip && (L.ringCount > 2 || (modeKey === 'solo' && L.ringCount > 0))
      ? h('ellipse', { key: 'orbit', className: 'dsb-orbit', cx: L.center.x.toFixed(1), cy: L.center.y.toFixed(1), rx: L.rx.toFixed(1), ry: L.ry.toFixed(1) })
      : null
    const svg = h('svg', {
      key: 'beams', className: 'dsb-beams', viewBox: '0 0 ' + W + ' ' + H,
      'aria-hidden': 'true', focusable: 'false',
    },
    h('defs', null,
      h('filter', { id: filterId, x: '-40%', y: '-40%', width: '180%', height: '180%' },
        h('feGaussianBlur', { stdDeviation: 3.2, result: 'b' }),
        h('feMerge', null, h('feMergeNode', { in: 'b' }), h('feMergeNode', { in: 'SourceGraphic' })))),
    orbit,
    beams)
    return [svg].concat(group.nodes.map((node) => {
      const p = L.pos[node.id]
      return p ? podElement(node, p, effMode, ctx) : null
    }))
  }

  // ── 组件：任务卡 ──
  function HiveCard({ group, index, stageW, availH, budget, fill, modeKey, density, motion, onOpenSession, instanceId }) {
    const natural = useMemo(
      () => (stageW ? layoutHive(group.nodes, stageW, availH, modeKey, 0, density).height : 0),
      [group, stageW, availH, modeKey, density],
    )
    const strip = !fill && budget != null && budget < natural + HIVE_HEAD_H
    const probe = useMemo(
      () => (strip && stageW ? layoutStrip(group.nodes, stageW, 0, modeKey, density).height : natural),
      [strip, group, stageW, modeKey, natural, density],
    )
    const stageH = fill ? null : (strip ? Math.max(probe, budget - HIVE_HEAD_H) : natural)
    const [box, setBox] = useState(null)
    const ref = useRef(null)
    useLayoutEffect(() => {
      const el = ref.current
      if (!el) return
      const w = Math.round(el.clientWidth)
      const hgt = Math.round(el.clientHeight)
      if (hgt <= 0) return
      setBox((prev) => (prev && Math.abs(prev.w - w) <= 1 && Math.abs(prev.h - hgt) <= 1 ? prev : { w, h: hgt }))
    })
    const W = box ? box.w : stageW
    const H = box ? box.h : (stageH || availH)
    const L = useMemo(
      () => (W ? (strip ? layoutStrip(group.nodes, W, H, modeKey, density) : layoutHive(group.nodes, W, availH, modeKey, H, density)) : null),
      [group, W, H, availH, modeKey, strip, density],
    )
    if (!L) return null
    const coord = group.nodes.find((n) => n.coord) || group.nodes[0]
    const botCount = group.nodes.filter((n) => !n.isUser).length
    const waitCount = group.nodes.filter((n) => n.activeStatus === 'waiting').length
    return h('section', {
      className: 'dsb-task',
      'data-mode': strip ? 'strip' : (L.hideMeta ? 'crowd' : modeKey),
      'data-active-group': group.id,
      style: { '--dsb-card-tint': tintOf(coord && coord.color) },
    },
    h('div', { className: 'dsb-task__head' },
      h('span', { className: 'dsb-task__dot' }),
      h('span', { className: 'dsb-task__name', title: group.label }, group.label),
      h('span', { className: 'dsb-task__stats' },
        h('b', null, String(botCount)), 'Bot',
        waitCount ? h(Fragment, null, ' · ', h('b', { className: 'dsb-amber' }, String(waitCount)), '等待') : null)),
    h('div', {
      className: 'dsb-stage',
      ref,
      // 舞台密度：名字块字号 / 冠标 / 标签间距跟着舱体一起缩
      style: Object.assign({ '--dsb-pk': String(density) }, stageH != null ? { height: stageH } : null),
    },
      stageElements(group, L, W, H, strip ? 'strip' : modeKey, { motion, uid: instanceId + 'dsb' + index, density, hideLabels: !!L.hideLabels, onOpenSession })))
  }

  // ── 组件：画布（量宽高 → 算自然高度 → 放不下时按预算分给各卡） ──
  function HiveCanvas({ groups, modeKey, motion, onOpenSession }) {
    const ref = useRef(null)
    // SVG ids are document-global, and Starboard mounts several entries at once (chat
    // header, composer, right sidebar). A per-instance prefix keeps every gradient and
    // mask id distinct: a shared `dsb0` made the later board's url(#...) point at the
    // first board's <defs>, so its character body never painted and only the eyes showed.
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
    // 舞台密度：窄侧栏里舱体 / 名字块 / 留白整体等比收紧，宽面板保持标准尺寸
    const density = stageW ? densityOf(modeKey, stageW) : 1
    const naturals = useMemo(
      () => (stageW ? groups.map((g) => layoutHive(g.nodes, stageW, availH, modeKey, 0, density).height + HIVE_HEAD_H) : []),
      [groups, stageW, availH, modeKey, density],
    )
    // 单任务 + 窄面板 + 星团远小于舞台：卡片贴着星团、垂直居中，别让一整块玻璃舱里只飘着两三颗舱体。
    // （宽面板不启用：那里舱体还能按纵向富余放大一档，卡片铺满更气派。）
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
        onOpenSession,
        instanceId,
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
  function HiveHud({ groups, botTotal, waiting, idleCount, stale, themeName, motionOn, onToggleTheme, onToggleMotion }) {
    const working = Math.max(0, botTotal - waiting)
    return h('div', { className: 'dsb-hud' },
      h('div', { className: 'dsb-hud__brand' }, h(BrandGlyph, { size: 18 })),
      h('div', null,
        h('div', { className: 'dsb-hud__title' },
          'Starboard',
          h('span', {
            className: 'dsb-hud__live',
            'data-stale': stale ? 'true' : 'false',
            title: stale ? '数据已陈旧，下一轮自动重试' : '数据已同步',
          })),
        h('div', { className: 'dsb-hud__sub', 'aria-live': 'polite', 'aria-atomic': 'true' },
          h('b', null, String(groups)), ' 个任务 · ',
          h('b', null, String(botTotal)), ' Bot 在岗',
          waiting ? h(Fragment, null, ' · ', h('b', { className: 'dsb-amber' }, String(waiting)), ' 等待') : null)),
      h('div', { className: 'dsb-hud__actions' },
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
        waiting ? h('i', { className: 'dsb-m-wait', style: { flex: waiting } }) : null,
        h('i', { className: 'dsb-m-idle', style: { flex: Math.max(1, idleCount) } })))
  }

  function HiveTabs({ options, scope, onSelect }) {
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
  }

  function HiveDock({ bots, motion, density, onOpenSession }) {
    // 待机坞跟着面板密度缩：窄侧栏里头像与格子一起变小（默认 30px 格子 / 18px 头像）
    const d = density == null ? 1 : density
    const glyphSize = Math.round(18 * d)
    const boxSize = Math.round(20 * d)
    return h('div', { className: 'dsb-dock', 'data-dsbot-board-dock': '' },
      h('div', { className: 'dsb-dock__head' }, '待命 ', h('b', null, String(bots.length)), ' · 随时可派活'),
      h('div', { className: 'dsb-dock__row' }, bots.map((bot, i) => {
        const avatar = bot.avatar || {}
        const mark = avatar.shape ? characterMarkupOf(avatar.shape, glyphSize) : null
        const glyph = mark
          ? h('svg', {
            width: glyphSize, height: glyphSize, viewBox: '-50 -50 100 100', 'aria-hidden': 'true', focusable: 'false',
            // 尺寸写进 style：宿主里有 button > svg 之类的全局规则，只带 width/height 属性会被压成几像素
            style: { width: glyphSize, height: glyphSize, display: 'block', flex: '0 0 auto' },
          },
            renderCharacter(h, {
              def: mark.def, id: mark.id, r: 50, color: bot.color,
              uid: 'dsbdock' + i, status: 'idle', reducedMotion: !motion, active: false,
              blinkDelay: -((i * 0.73) % 3.1), seed: bot.name, nodeKey: bot.id,
              // 待机坞 18px 走极简：纯色身体，不建渐变/遮罩，宿主里 url(#id) 偶发失效时不会只剩眼睛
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
        return h('button', {
          key: bot.id,
          type: 'button',
          className: 'dsb-dock__item',
          title: bot.name,
          'aria-label': '打开 ' + bot.name + ' 的会话',
          onClick: () => { if (onOpenSession) onOpenSession({ botId: bot.id, key: bot.id, name: bot.name }) },
        }, h('span', { className: 'dsb-dock__glyph' }, inner))
      })))
  }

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

  // ── 根组件 ──
  function BoardView(props) {
    const {
      phase, message, board, bots, failed, lastChecked, lastUpdated,
      themeName, themeVars, onToggleTheme, motionOn, onToggleMotion,
      scope, onSelectScope, onRetry, onOpenSession,
    } = props
    const vars = Object.assign({}, HIVE_VARS[themeName] || HIVE_VARS.dark, themeVars || {})
    // 面板宽度 → 外围 chrome 密度：侧栏拖窄时 HUD / 页签 / 待机坞 / 卡片圆角一起收紧
    const rootRef = useRef(null)
    const [panelW, setPanelW] = useState(0)
    useLayoutEffect(() => {
      const el = rootRef.current
      if (!el) return undefined
      const measure = () => {
        const w = Math.round(el.clientWidth)
        setPanelW((prev) => (prev === w ? prev : w))
      }
      measure()
      if (typeof ResizeObserver === 'undefined') return undefined
      const ro = new ResizeObserver(measure)
      ro.observe(el)
      return () => ro.disconnect()
    }, [])
    const chromeK = chromeDensityOf(panelW)
    const reduced = useMemo(() => {
      try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) } catch (error) { return false }
    }, [])
    const motion = motionOn !== false && !reduced
    const groups = (board && board.groups) || []
    const visible = scope === 'all' ? groups : groups.filter((g) => g.id === scope)
    const modeKey = visible.length >= 3 ? 'crowd' : visible.length === 2 ? 'duo' : 'solo'
    const activeIds = useMemo(() => {
      const set = {}
      for (const g of groups) for (const n of g.nodes) if (!n.isUser) set[n.id] = 1
      return set
    }, [groups])
    const idle = useMemo(() => {
      const list = (bots || []).filter((b) => !activeIds[b.id])
      try {
        // 待机坞头像也走 hostLookOf：必须和宿主会话列表、和舱体里那只完全是同一个角色。
        return list.map((b) => {
          const look = hostLookOf(b)
          return { ...b, color: look.color, avatar: { ...(b.avatar || {}), shape: look.shape } }
        })
      } catch (error) {
        return list
      }
    }, [bots, activeIds])
    const botTotal = board ? board.activeCount : 0
    const waiting = board ? board.waitingCount : 0
    const stale = phase === 'ok' && (failed > 0 || Date.now() - (lastChecked || lastUpdated || 0) > 15000)
    const tabOptions = groups.map((g) => {
      const coord = g.nodes.find((n) => n.coord) || g.nodes[0]
      return { id: g.id, label: g.label, tint: tintOf(coord && coord.color) }
    })

    let content
    if (phase === 'loading') {
      content = h(HiveSkeleton)
    } else if (phase === 'error') {
      content = h(HiveError, { message, onRetry })
    } else {
      content = h(HiveCanvas, { groups: visible, modeKey, motion, onOpenSession })
    }

    return h('div', {
      className: 'dsb-root' + (motion ? '' : ' dsb-motion-off'),
      ref: rootRef,
      style: Object.assign({}, vars, { '--dsb-k': String(chromeK) }),
      'data-dsbot-board-shell': '',
    },
    phase === 'ok'
      ? h(HiveHud, {
        groups: groups.length,
        botTotal,
        waiting,
        idleCount: idle.length,
        stale,
        themeName,
        motionOn: motionOn !== false,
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
    content,
    phase === 'ok' && idle.length ? h(HiveDock, { bots: idle, motion, density: chromeK, onOpenSession }) : null)
  }

  // 供回归测试直接驱动纯布局/布线函数（不依赖 DOM）
  BoardView.__hive = {
    HIVE_MODES, naturalWidthOf, densityOf, chromeDensityOf,
    edgesOf, anglesFor, evenAngles, minSpacing, estimateLabelWidth,
    resolveLabels, layoutHive, layoutStrip, routeBeam, curveLength, pointAt, collides, singleTaskFills,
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

// `state` 的 unchanged 回答只带实时 work/activity，不再重复 bots/rooms。
// 看板必须沿用上一次完整回答的清单，否则活跃 ID 会被误判为未知 Bot。
function boardBaseFromState(state, cached) {
  if (state && state.unchanged === true && cached) return cached
  return { bots: listOf(state && state.bots), rooms: listOf(state && state.rooms) }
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
  for (const [botId, status] of Object.entries(activity)) {
    if (status !== 'working' && status !== 'thinking' && status !== 'waiting' && status !== 'alert') continue
    markActive(botId, { status: status === 'alert' ? 'failed' : status }, false, true)
  }
  for (const call of privateDelegations) {
    markActive(call.callerBotId, { status: 'working' }, true)
    markActive(call.calleeBotId, { status: 'working' }, true)
  }
  for (const [ownerId, info] of Object.entries(waiting)) {
    markActive(ownerId, { status: 'waiting' }, false, true)
    for (const targetId of listOf(info.bots)) markActive(targetId, { status: 'working' }, true)
    for (const callerId of listOf(info.for)) markActive(callerId, { status: 'working' }, true)
  }

  if (active.size === 0) {
    return {
      groups: [], nodes: [], messages: [], scopeOptions: [], activeCount: 0, waitingCount: 0,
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
      title: call.parentTitle || call.title || '',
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
    const name = bot?.name || botId
    return {
      id: botId,
      key: botId,
      name,
      color: look.color,
      shape: look.shape,
      failed: bot?.blocked !== undefined || bot?.failed === true || active.get(botId).status === 'failed',
      activeStatus: active.get(botId).status,
      ...(look.image ? { avatar: { image: look.image } } : {}),
      coord: false,
    }
  }

  const groups = []
  for (const component of components.values()) {
    const memberIds = new Set(component)
    const memberNames = new Set(component.map((id) => botById.get(id)?.name).filter(Boolean))
    const componentPrivateLinks = privateLinks.filter((link) => memberIds.has(link.from) && memberIds.has(link.to))
    const roomIds = [...roomGroups.entries()]
      .filter(([, ids]) => ids.some((id) => memberIds.has(id)))
      .map(([roomId]) => roomId)
    let label = ''
    if (roomIds.length === 1) label = roomById.get(roomIds[0])?.name || roomIds[0]
    else if (roomIds.length > 1) label = (roomById.get(roomIds[0])?.name || roomIds[0]) + ' +' + (roomIds.length - 1)
    else if (componentPrivateLinks[0]?.title) label = componentPrivateLinks[0].title
    else {
      const primary = component.map((id) => botById.get(id)).filter(Boolean)
        .sort((a, b) => a.name.localeCompare(b.name))[0]
      label = (primary?.name || component[0]) + ' · 协作'
    }
    const privateTaskId = componentPrivateLinks[0]?.parentWorkId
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
      : componentPrivateLinks[0]?.from || component.find((id) => waitLinks.some((link) => link.from === id)) || component[0]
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
    groups.push({ id: groupId, label, nodes, messages, coordId })
  }

  groups.sort((a, b) => a.label.localeCompare(b.label))
  const scopeOptions = groups.map((group) => ({ id: group.id, label: group.label }))
  const nodes = groups.flatMap((group) => group.nodes)
  const messages = groups.flatMap((group) => group.messages)
  const waitingCount = nodes.filter((node) => node.activeStatus === 'waiting').length
  return {
    groups, nodes, messages, scopeOptions, activeCount: active.size, waitingCount,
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
function ensureBoardChromeStyle() {
  if (typeof document === 'undefined' || document.getElementById('dsbot-board-chrome-style')) return
  const style = document.createElement('style')
  style.id = 'dsbot-board-chrome-style'
  style.textContent = [
    hiveStyleText(),
    '.dsb-entry { background: transparent; color: var(--dsw-alias-text-secondary, rgba(20,20,20,.70)); transition: background-color .15s ease, color .15s ease, border-color .15s ease, transform .15s ease; }',
    '.dsb-entry:hover { background: var(--dsw-alias-surface-hover, rgba(119,119,119,.09)); color: var(--dsw-alias-text-primary, #141414); }',
    '.dsb-entry:active { transform: translateY(1px); }',
    '.dsb-entry:focus-visible { outline: 2px solid #4d6bfe; outline-offset: 2px; }',
    'html.dsbot-board-motion-off .dsb-entry { transition: none !important; }',
    '@media (prefers-reduced-motion: reduce) { .dsb-entry { transition: none !important; } }',
  ].join('\n')
  document.head.appendChild(style)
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
    const body = await response.json()
    if (!response.ok || !body || body.ok !== true) throw new Error('HTTP ' + response.status)
    return listOf(body.value)
  } catch (error) {
    mark('private-delegations unavailable ' + String(error && error.message ? error.message : error))
    return []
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
function useGlobalBoard(active) {
  const [snap, setSnap] = React.useState({ phase: 'loading' })
  const revRef = React.useRef(null)
  const roomCache = React.useRef(new Map())
  const botCache = React.useRef(new Map())
  const baseCache = React.useRef({ bots: [], rooms: [] })
  const privateSigRef = React.useRef('')
  const [tick, setTick] = React.useState(0)

  React.useEffect(() => {
    if (!active) return undefined
    let alive = true
    let inFlight = false
    let seq = 0

    const pull = async () => {
      if (inFlight) return
      inFlight = true
      const mySeq = ++seq
      const failed = new Set()

      try {
        const args = {}
        if (revRef.current != null) args.since = revRef.current
        const [state, privateDelegations] = await Promise.all([
          askState(args),
          askPrivateDelegations(),
        ])
        if (!alive || mySeq !== seq) return

        const base = boardBaseFromState(state, baseCache.current)
        const rooms = base.rooms
        const bots = base.bots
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
            for (const [id, rows] of loaded.pendingBots) botCache.current.set(id, rows)
          }

          const roomItems = Object.fromEntries(roomCache.current)
          const botItems = Object.fromEntries(botCache.current)
          const board = buildActiveBoard({ bots, rooms, roomItems, botItems, work, activity })
          setSnap((prev) => (prev.phase === 'ok'
            ? { ...prev, board, work, activity, lastChecked: Date.now(), failed: failed.size, error: failed.size > 0 ? prev.error : undefined }
            : prev))
          mark('active unchanged rev=' + revision + ' groups=' + board.groups.length + ' nodes=' + board.nodes.length + ' failed=' + failed.size)
          return
        }

        const loaded = await fetchActiveContext(
          activeRoomIds,
          privateBotIds,
          failed,
        )
        if (!alive || mySeq !== seq) return

        for (const [id, rows] of loaded.pendingRooms) roomCache.current.set(id, rows)
        for (const [id, rows] of loaded.pendingBots) botCache.current.set(id, rows)

        const roomItems = Object.fromEntries(roomCache.current)
        const botItems = Object.fromEntries(botCache.current)
        const board = buildActiveBoard({ bots, rooms, roomItems, botItems, work, activity })

        setSnap({
          phase: 'ok',
          rooms,
          bots,
          revision,
          board,
          work,
          activity,
          failed: failed.size,
          lastUpdated: Date.now(),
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

    pull()
    const timer = setInterval(pull, 6000)
    return () => { alive = false; clearInterval(timer) }
  }, [active, tick])

  return [snap, () => setTick((value) => value + 1)]
}

const KIND = 'dsbot-starboard:main'
const THEME_KEY = '__dsbotBoardTheme'
const MOTION_KEY = '__dsbotBoardMotion'
const SCOPE_KEY = '__dsbotBoardScope'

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

function readScope() {
  try { return window.localStorage.getItem(SCOPE_KEY) || 'all' } catch (error) { return 'all' }
}

// 薄壳：只负责取数、主题/动效/筛选状态与宿主接线，视觉全部交给 BoardView。
function BoardBody({ active, themeName, onToggleTheme, themeVars, onOpenSession }) {
  const [snap, refresh] = useGlobalBoard(active)
  const [motionOn, toggleMotion] = useBoardMotion()
  const [scope, setScope] = React.useState(readScope)

  React.useEffect(() => {
    document.documentElement.classList.toggle('dsbot-board-motion-off', !motionOn)
    return () => { document.documentElement.classList.remove('dsbot-board-motion-off') }
  }, [motionOn])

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
    phase: snap.phase,
    message: snap.message,
    board: snap.board,
    bots: snap.bots,
    failed: snap.failed || 0,
    lastChecked: snap.lastChecked,
    lastUpdated: snap.lastUpdated,
    themeName,
    themeVars,
    onToggleTheme,
    motionOn,
    onToggleMotion: toggleMotion,
    scope,
    onSelectScope: selectScope,
    onRetry: refresh,
    onOpenSession: onOpenSession || openBotSession,
  })
}

function NativeTabBody(props) {
  const [themeName, toggleTheme] = useBoardTheme()
  const visible = props && typeof props.visible === 'boolean' ? props.visible : true
  return React.createElement(BoardBody, { active: visible, themeName, onToggleTheme: toggleTheme })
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

const opener = makeOpener()
const BoardEntry = makeEntry()
let openBotSession = (detail) => { mark('open-session pending ' + JSON.stringify(detail || {})) }

const boardPlugin = {
  inject: ['slots'],
  apply(ctx) {
    mark('apply')
    ensureBoardChromeStyle()
    ensureBoardView()

    const workspace = (() => {
      try { return ctx.get('uiWorkspace') } catch (error) { return undefined }
    })()
    openBotSession = (detail) => {
      const info = detail || {}
      const botId = info.botId || info.key || ''
      try {
        if (workspace && typeof workspace.openSession === 'function') {
          workspace.openSession(botId)
          mark('open-session ok ' + botId)
          return
        }
      } catch (error) {
        mark('open-session fail ' + String(error && error.message ? error.message : error))
      }
      mark('open-session unavailable ' + botId)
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
