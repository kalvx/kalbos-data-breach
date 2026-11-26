export const AGGREGATOR_UPGRADES=Object.freeze({
 drive:{name:'Servo drive',description:'Faster travel between pickups.'},
 range:{name:'Roaming uplink',description:'Collect farther from Kalbo.'},
 armor:{name:'Reinforced bumper',description:'More integrity and reduced incoming damage.'},
 sensor:{name:'Collection scanner',description:'Detect drops farther away and improve collection reach.'}
});
export function normalizeAggregatorUpgrades(value={}){return Object.fromEntries(Object.keys(AGGREGATOR_UPGRADES).map(id=>[id,Math.max(0,Math.min(5,Math.floor(Number(value?.[id])||0)))]));}
export function aggregatorStats(a={}){const u=normalizeAggregatorUpgrades(a.upgrades);return {maxHP:100+u.armor*25,damageReduction:u.armor*.08,speed:4.5*(1+u.drive*.15),roam:7+u.range*2,scan:7+u.sensor*1.8,pickup:.6+u.sensor*.06};}
export function aggregatorUpgradeCost(a,id){if(!Object.hasOwn(AGGREGATOR_UPGRADES,id))return null;const rank=normalizeAggregatorUpgrades(a.upgrades)[id];return rank>=5?null:40*(rank+1)**2;}
