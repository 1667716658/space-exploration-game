// The Nine Suns: hand-placed worlds, each with a discovery and a survey trade-off.
export const WORLD = { w: 3800, h: 2600 };
export const HOME = { x: 420, y: 2050, r: 54, name: 'Hearth Beacon' };
export const GOAL_CHARTED = 6;

export const PLANETS = [
  { id:'vesper', name:'Vesperine', x:820, y:1720, r:62, hue:'#7ee0c3', deep:'#14594c', ring:false,
    kind:'Tide-locked ocean', find:'singing kelp forests under a violet dusk',
    yields:{samples:3,fuel:18,repair:10}, hazard:0 },
  { id:'cinder', name:'Cinderfall', x:1250, y:980, r:54, hue:'#ffb347', deep:'#7a2d10', ring:false,
    kind:'Ember desert', find:'glass dunes that ring like bells at noon',
    yields:{samples:4,fuel:26,repair:6}, hazard:6 },
  { id:'moth', name:'Mothlight', x:760, y:520, r:48, hue:'#d9b8ff', deep:'#4b2a7a', ring:true,
    kind:'Ringed orchard world', find:'pale moths pollinating sky-orchards in the rings',
    yields:{samples:5,fuel:14,repair:16}, hazard:0 },
  { id:'sable', name:'Sable Deep', x:1750, y:1650, r:74, hue:'#6ea8ff', deep:'#122c63', ring:false,
    kind:'Abyssal ice giant', find:'a black ocean breathing beneath kilometre ice',
    yields:{samples:6,fuel:30,repair:12}, hazard:4 },
  { id:'aurum', name:'Aurum Reach', x:2050, y:760, r:58, hue:'#ffe9a8', deep:'#8a6414', ring:true,
    kind:'Golden steppe', find:'rivers of electrum dust flowing uphill at dawn',
    yields:{samples:7,fuel:20,repair:20}, hazard:0 },
  { id:'hollow', name:'The Hollow', x:2550, y:1450, r:66, hue:'#9ff3ff', deep:'#155263', ring:false,
    kind:'Cavern world', find:'a hollow core lit by a slow green aurora',
    yields:{samples:8,fuel:34,repair:14}, hazard:8 },
  { id:'thorn', name:'Thornveil', x:2850, y:620, r:52, hue:'#ff9db1', deep:'#6e1f38', ring:false,
    kind:'Thorn jungle', find:'crystal thorns that grow toward passing ships',
    yields:{samples:9,fuel:22,repair:24}, hazard:10 },
  { id:'quiet', name:'Quietus', x:3250, y:1180, r:70, hue:'#c9d6ff', deep:'#2c3a6e', ring:true,
    kind:'Silent archive world', find:'stone libraries with no doors and warm windows',
    yields:{samples:11,fuel:38,repair:18}, hazard:5 },
  { id:'first', name:'First Lantern', x:3450, y:2050, r:60, hue:'#fff3c4', deep:'#97701c', ring:false,
    kind:'The farthest sun', find:'a lighthouse older than the chart itself, still lit',
    yields:{samples:14,fuel:48,repair:30}, hazard:12 },
];

export const NEBULAE = [
  { x:1500, y:1350, r:430, color:'rgba(110,80,220,0.16)', name:'Violet Shoals' },
  { x:2700, y:1000, r:500, color:'rgba(40,160,200,0.14)', name:'Glass Current' },
  { x:900, y:1150, r:360, color:'rgba(230,110,160,0.12)', name:'Rose Drift' },
];
