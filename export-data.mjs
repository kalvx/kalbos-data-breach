import {writeFileSync} from 'node:fs';
import {PROTOCOLS} from './game/neural.mjs';
import {EQUIPMENT} from './game/equipment.mjs';
import {BOSS_LOOT} from './game/boss-loot.mjs';
import {ACHIEVEMENTS,TROPHY_RANKS} from './game/achievements.mjs';
import {AGGREGATOR_UPGRADES} from './game/aggregator-upgrades.mjs';
const data={protocols:PROTOCOLS,equipment:EQUIPMENT,bossLoot:BOSS_LOOT,achievements:ACHIEVEMENTS,ranks:TROPHY_RANKS,aggregator:AGGREGATOR_UPGRADES};
writeFileSync('./data/game.json',JSON.stringify(data,null,2));
console.log(Object.keys(PROTOCOLS).length+' abilities / '+Object.values(EQUIPMENT).flat().length+' items / '+ACHIEVEMENTS.length+' achievements');
