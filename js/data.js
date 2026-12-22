// Pixlz — blocks, walls, items, tool tiers, recipes, mobs, loot
import {shade} from './util.js';
export const TS=16,CHUNK=32;

// ---------------- BLOCKS ----------------
export const B=[],BID={};
function D(k,o){o.k=k;o.id=B.length;if(o.solid===undefined)o.solid=true;if(o.h===undefined)o.h=1;if(o.p===undefined)o.p=0;o.tool=o.tool||'pick';o.light=o.light||0;if(o.tr===undefined)o.tr=o.solid?0:1;B.push(o);BID[k]=o.id;return o}
D('air',{n:'Air',solid:false,h:0,noItem:1});
// soils
D('dirt',{n:'Dirt',h:.35,tx:['noise','#7a5234','#68452a','#8a5f3d']});
D('grass',{n:'Grass',h:.4,drop:'dirt',noItem:1,tx:['grass','#7a5234','#68452a','#8a5f3d','#5bb03c','#47942e']});
D('snowy_grass',{n:'Snowy Dirt',h:.4,drop:'dirt',noItem:1,tx:['grass','#7a5234','#68452a','#8a5f3d','#f2f6fa','#d2deea']});
D('jungle_grass',{n:'Jungle Grass',h:.4,drop:'mud',noItem:1,tx:['grass','#5a4334','#4b372a','#6a5040','#3fbf4a','#2f9a3a']});
D('sand',{n:'Sand',h:.3,grav:1,tx:['noise','#e2cf8f','#d2bd7a','#efdfa6']});
D('gravel',{n:'Gravel',h:.45,grav:1,tx:['gravel','#7d7a76','#625f5b','#9a958f']});
D('clay',{n:'Clay',h:.45,tx:['noise','#a8746a','#97665c','#b98679']});
D('snow',{n:'Snow',h:.25,tx:['noise','#eef3f7','#dce5ee','#ffffff']});
D('ice',{n:'Ice',h:.5,p:1,tr:.6,tx:['ice','#a8d8f0','#8cc4e6','#d4f0ff']});
D('mud',{n:'Mud',h:.35,tx:['noise','#5a4334','#4b372a','#6a5040']});
D('ash',{n:'Ash',h:.4,tx:['noise','#5b5452','#494341','#6d6664']});
D('cloud',{n:'Cloud',h:.2,tr:.5,tx:['cloud','#f4f8ff','#dde7f4','#ffffff']});
// stones
D('stone',{n:'Stone',h:1,p:1,drop:'cobblestone',noItem:1,tx:['stone','#8a8d91','#787b7f','#9c9fa3']});
D('cobblestone',{n:'Cobblestone',h:1,p:1,tx:['cobble','#808387','#5f6266','#9a9da1']});
D('granite',{n:'Granite',h:1.1,p:1,tx:['noise','#9c6e5e','#8a5e50','#ae8070']});
D('marble',{n:'Marble',h:1.1,p:1,tx:['marble','#e6e2da','#bcb6ab','#f4f1ec']});
D('moss_stone',{n:'Mossy Stone',h:1,p:1,tx:['moss','#7f8a80','#6a756b','#4f9a4a']});
D('sandstone',{n:'Sandstone',h:.9,p:1,tx:['strata','#d2b47a','#bf9f66','#e2c690']});
D('skystone',{n:'Skystone',h:1.3,p:3,tx:['stone','#a8b8d8','#94a6c8','#bccbe8']});
D('slate',{n:'Slate',h:1.5,p:3,tx:['stone','#5a5f66','#4b5057','#6a6f76']});
D('basalt',{n:'Basalt',h:2,p:5,tx:['basalt','#3e3c40','#2f2d31','#4c4a4e']});
D('abyssal_stone',{n:'Abyssal Stone',h:2.6,p:7,tx:['stone','#2c2639','#211c2d','#383047']});
D('hellrock',{n:'Hellrock',h:3,p:8,tx:['noise','#6a2a22','#541d17','#7f392d']});
D('obsidian',{n:'Obsidian',h:4,p:7,tx:['obsidian','#1e1528','#140e1c','#3e2c56']});
D('bedrock',{n:'Bedrock',h:999,p:99,noItem:1,tx:['noise','#2a2a2a','#181818','#3a3a3a']});
// ores and minerals
const O=(k,n,host,p,c1,c2,o={})=>{const r=D(k,Object.assign({n,p,h:+(B[BID[host]].h*1.25).toFixed(2),tx:[o.gem?'gemore':'ore',host,c1,c2]},o));if(o.drop)r.noItem=1;return r};
O('coal_ore','Coal Ore','stone',1,'#262626','#4a4a4a',{drop:'coal'});
O('copper_ore','Copper Ore','stone',1,'#d27d46','#f2a676');
O('tin_ore','Tin Ore','stone',1,'#aeb3bb','#e6eaf0');
O('iron_ore','Iron Ore','stone',2,'#b98c6c','#e6c3a4');
O('lead_ore','Lead Ore','stone',2,'#5e6878','#a4aebe');
O('sulfur_ore','Sulfur Deposit','stone',2,'#d6c636','#fff070',{drop:'sulfur'});
O('saltpeter_ore','Saltpeter Deposit','stone',2,'#e6e6dc','#ffffff',{drop:'saltpeter'});
O('amethyst_ore','Amethyst Deposit','stone',3,'#9a5ade','#d8aaff',{drop:'amethyst',gem:1});
O('silver_ore','Silver Ore','slate',3,'#cdd5de','#ffffff');
O('gold_ore','Gold Ore','slate',3,'#e8bf3a','#fff07a');
O('quartz_ore','Quartz Deposit','slate',3,'#efeae0','#ffffff',{drop:'quartz',gem:1});
O('topaz_ore','Topaz Deposit','slate',4,'#f0a030','#ffd488',{drop:'topaz',gem:1});
O('emerald_ore','Emerald Deposit','slate',4,'#2cbf6c','#86ffb6',{drop:'emerald',gem:1});
O('ruby_ore','Ruby Deposit','basalt',5,'#e02c3e','#ff8694',{drop:'ruby',gem:1});
O('sapphire_ore','Sapphire Deposit','basalt',5,'#2c5ee0','#86b2ff',{drop:'sapphire',gem:1});
O('cobalt_ore','Cobalt Ore','basalt',5,'#2f6fd0','#72b4ff');
O('mythril_ore','Mythril Ore','basalt',6,'#3ccf9e','#a4ffe2');
O('diamond_ore','Diamond Deposit','abyssal_stone',7,'#9aeeff','#ffffff',{drop:'diamond',gem:1});
O('adamant_ore','Adamant Ore','abyssal_stone',7,'#d02c4e','#ff7896');
O('luminite','Luminite Crystal','abyssal_stone',7,'#6aeaff','#e8ffff',{light:.85,gem:1});
O('celestium_ore','Celestium Ore','skystone',8,'#ffe070','#fffbe0',{light:.35});
O('infernite_ore','Infernite Ore','hellrock',9,'#ff6a1a','#ffd040',{light:.55});
// wood
const LOG=(k,n,c)=>D(k,{n,solid:false,tool:'axe',h:1.2,log:1,tx:['log',...c]});
LOG('oak_log','Oak Log',['#7a5230','#5c3c20','#946a40']);
LOG('birch_log','Birch Log',['#e8e4da','#3e3834','#d2ccbe']);
LOG('pine_log','Pine Log',['#5e4026','#46301c','#70502e']);
LOG('palm_log','Palm Log',['#b08a5a','#8a6a40','#c8a070']);
LOG('jungle_log','Jungle Log',['#6a5a3a','#54462c','#7e6c48']);
const LEAF=(k,n,c)=>D(k,{n,solid:false,h:.12,leaf:1,tr:.75,noItem:1,tx:['leaf',...c]});
LEAF('oak_leaves','Oak Leaves',['#4c9a34','#3a8028','#62b444']);
LEAF('birch_leaves','Birch Leaves',['#8ac04a','#70a63a','#a4d664']);
LEAF('pine_leaves','Pine Needles',['#2e6a3e','#22553a','#3c7e4c']);
LEAF('palm_leaves','Palm Fronds',['#4aa84a','#38903a','#62c25a']);
D('date_palm_log',{n:'Date Palm Log',solid:false,tool:'axe',h:1.2,log:1,tx:['dpalm']});
for(const[k,v]of[['date_fronds','f'],['date_fronds_up','u'],['date_fronds_dl','dl'],['date_fronds_dr','dr']])D(k,{n:'Date Palm Fronds',solid:false,h:.12,leaf:1,dfrond:1,tr:.75,noItem:1,tx:['dfrond',v]});
D('date_cluster',{n:'Date Cluster',solid:false,h:.12,leaf:1,dfrond:1,tr:.75,noItem:1,tx:['dcluster']});
D('dry_grass',{n:'Dry Grass',solid:false,h:.03,deco:'floor',noItem:1,drop:'plant_fiber',dropCh:.35,tx:['tallgrass','#cdb46e','#a88f4c']});
D('dry_fern',{n:'Dry Fern',solid:false,h:.03,deco:'floor',noItem:1,drop:'plant_fiber',dropCh:.45,tx:['fern','#b0a454','#8c7c3c']});
// the date palm crown, from the top of the trunk: fronds arch up and out, the long ones droop at the tips, dates hang beneath
export const DATE_CROWN=[[0,-2,'date_fronds_up'],[0,-1,'date_fronds_up'],[-1,-1,'date_fronds'],[1,-1,'date_fronds'],[-2,-1,'date_fronds_dl'],[2,-1,'date_fronds_dr'],[-1,0,'date_fronds'],[1,0,'date_fronds'],[-2,0,'date_fronds'],[2,0,'date_fronds'],[-3,0,'date_fronds_dl'],[3,0,'date_fronds_dr'],[-3,1,'date_fronds_dl'],[3,1,'date_fronds_dr'],[-4,1,'date_fronds_dl'],[4,1,'date_fronds_dr'],[-4,2,'date_fronds_dl'],[4,2,'date_fronds_dr'],[-1,1,'date_cluster'],[1,1,'date_cluster']];
LEAF('jungle_leaves','Jungle Leaves',['#2f9a30','#227e26','#44b240']);
D('cactus',{n:'Cactus',solid:false,h:.4,tool:'axe',tx:['cactus','#4a9a3a','#36802e','#74c45a']});
// plants (decorations)
D('tall_grass',{n:'Tall Grass',solid:false,h:.03,deco:'floor',noItem:1,drop:'plant_fiber',dropCh:.45,tx:['tallgrass','#5bb03c','#47942e']});
D('flower_red',{n:'Red Flower',solid:false,h:.03,deco:'floor',tx:['flower','#e04848']});
D('flower_yellow',{n:'Yellow Flower',solid:false,h:.03,deco:'floor',tx:['flower','#f2d040']});
D('flower_blue',{n:'Blue Flower',solid:false,h:.03,deco:'floor',tx:['flower','#5a8af2']});
D('mushroom_plant',{n:'Mushroom',solid:false,h:.03,deco:'floor',noItem:1,drop:'mushroom',tx:['mushroom','#c84a3a']});
D('glowshroom',{n:'Glowshroom',solid:false,h:.03,deco:'floor',light:.55,tx:['mushroom','#40c8f6']});
D('berry_bush',{n:'Berry Bush',solid:false,h:.1,deco:'floor',noItem:1,drop:'berries',dropN:[1,3],tx:['bush','#3a8a3a','#d03050']});
D('dead_bush',{n:'Dead Bush',solid:false,h:.03,deco:'floor',noItem:1,drop:'stick',dropCh:.6,tx:['deadbush','#9a7a4a']});
D('vine',{n:'Vine',solid:false,h:.03,deco:'ceil',noItem:1,drop:'plant_fiber',dropCh:.5,tx:['vine','#2f9a30','#227e26']});
// building
D('planks',{n:'Oak Planks',h:.6,tool:'axe',tx:['plank','#b0804a','#8a6236','#c4945a']});
D('stone_bricks',{n:'Stone Bricks',h:1,p:1,tx:['brick','#8a8d91','#5e6165','#a2a5a9']});
D('bricks',{n:'Clay Bricks',h:1,p:1,tx:['brick','#a0503c','#6e3528','#b8664f']});
D('sandstone_bricks',{n:'Sandstone Bricks',h:1,p:1,tx:['brick','#d8bc84','#a88c58','#e8cc98']});
D('slate_bricks',{n:'Slate Bricks',h:1,p:1,tx:['brick','#5e636a','#3e4349','#70757c']});
D('marble_bricks',{n:'Marble Bricks',h:1,p:1,tx:['brick','#ebe7df','#bcb6ab','#f8f6f2']});
D('obsidian_bricks',{n:'Obsidian Bricks',h:2,p:5,tx:['brick','#2a1f36','#140e1c','#3e2e52']});
D('gold_block',{n:'Gold Block',h:1.2,p:1,tx:['metal','#e8c040','#b8941c','#fff28a']});
D('glass',{n:'Glass',h:.3,tr:1,tx:['glass']});
D('platform',{n:'Oak Platform',solid:false,plat:1,h:.3,tool:'axe',tx:['platform','#b0804a','#7e5a30']});
D('rope',{n:'Rope',solid:false,climb:1,h:.05,tx:['rope','#c8a46a']});
D('torch',{n:'Torch',solid:false,h:.02,light:1,deco:'torch',tx:['torch']});
D('lantern',{n:'Lantern',solid:false,h:.2,light:1,tx:['lantern']});
D('crystal_lamp',{n:'Crystal Lamp',solid:false,h:.2,light:.95,tx:['crystal','#b88aff']});
D('workbench',{n:'Workbench',solid:false,h:.5,tool:'axe',station:1,tx:['workbench']});
D('furnace',{n:'Furnace',solid:false,h:.8,p:1,light:.35,station:1,tx:['furnace']});
D('anvil',{n:'Anvil',solid:false,h:.8,p:1,station:1,tx:['anvil']});
D('campfire',{n:'Campfire',solid:false,h:.3,deco:'floor',tx:['campfire',0]});
D('campfire_embers',{n:'Campfire',solid:false,h:.3,deco:'floor',light:.32,tint:'#ff5a1a',noItem:1,drop:'campfire',tx:['campfire',1]});
D('campfire_low',{n:'Campfire',solid:false,h:.3,deco:'floor',light:.62,tint:'#ff8a2a',noItem:1,drop:'campfire',tx:['campfire',2]});
D('campfire_lit',{n:'Campfire',solid:false,h:.3,deco:'floor',light:.95,tint:'#ffa040',noItem:1,drop:'campfire',tx:['campfire',3]});
D('forge',{n:'Forge',solid:false,h:1,p:1,light:.5,station:1,tx:['forge']});
D('star_altar',{n:'Star Altar',solid:false,h:1,p:1,light:.6,station:1,tx:['altar']});
D('chest',{n:'Chest',solid:false,h:.5,tool:'axe',chest:1,tx:['chest']});
D('bed',{n:'Bed',solid:false,h:.4,tool:'axe',bed:1,tx:['bed']});
D('door_closed',{n:'Door',solid:true,tr:.6,h:.4,tool:'axe',door:1,drop:'door',noItem:1,tx:['door']});
D('door_open',{n:'Door',solid:false,h:.4,tool:'axe',door:2,drop:'door',noItem:1,tx:['door_open']});
// NEW BLOCKS GO BELOW THIS LINE ONLY: saved worlds store block ids by position in this list
D('blue_torch',{n:'Blue Torch',solid:false,h:.02,light:.7,tint:'#3a7aff',deco:'torch',tx:['torch','blue']});
D('farmland',{n:'Farmland',h:.35,drop:'dirt',noItem:1,tx:['farmland','#5e3e26','#47301e','#6e4a2e']});
for(const[t,n]of[['wheat','Wheat'],['onion','Onions'],['carrot','Carrots']])for(let st=0;st<4;st++)D(t+'_crop_'+st,{n,solid:false,h:.02,deco:'floor',crop:{t,st},noItem:1,tx:['crop',t,st]});
D('wild_onion',{n:'Wild Onion',solid:false,h:.03,deco:'floor',noItem:1,drop:'onion_seeds',dropN:[1,2],tx:['wildflower','onion']});
D('wild_carrot',{n:'Wild Carrot',solid:false,h:.03,deco:'floor',noItem:1,drop:'carrot_seeds',dropN:[1,2],tx:['wildflower','carrot']});
D('prep_table',{n:'Prep Table',solid:false,h:.5,tool:'axe',station:1,tx:['preptable']});
D('birch_planks',{n:'Birch Planks',h:.6,tool:'axe',tx:['plankx','birch','#e0cfa2','#b49e74','#eee0bc','#6a5a48']});
D('pine_planks',{n:'Pine Planks',h:.6,tool:'axe',tx:['plankx','pine','#9a6a3e','#74502c','#ae7e4e','#4a3018']});
D('palm_planks',{n:'Palm Planks',h:.6,tool:'axe',tx:['plankx','palm','#cfae74','#a8885a','#e0c48e','#8a6a40']});
D('jungle_planks',{n:'Jungle Planks',h:.6,tool:'axe',tx:['plankx','jungle','#8e4e34','#6a3424','#a6624a','#4e2418']});
D('fence',{n:'Oak Fence',h:.6,tool:'axe',tr:1,fence:1,tx:['fence','#b0804a','#8a6236','#c4945a']});
// ---- desert update ----
D('prickly_pear_plant',{n:'Prickly Pear',solid:false,h:.2,tool:'axe',deco:'floor',noItem:1,drop:'prickly_pear',dropN:[1,3],tx:['pricklypear']});
D('aloe_plant',{n:'Aloe',solid:false,h:.05,deco:'floor',noItem:1,drop:'aloe',dropN:[1,2],tx:['aloe']});
O('fossil','Fossil','sandstone',1,'#efe4c8','#fffaf0',{drop:'bone'});
O('desert_saltpeter','Saltpeter Deposit','sandstone',2,'#f2f2ea','#ffffff',{drop:'saltpeter'});
O('desert_sulfur','Sulfur Deposit','sandstone',2,'#d6c636','#fff070',{drop:'sulfur'});
D('adobe_bricks',{n:'Adobe Bricks',h:.8,tx:['brick','#b07a50','#8a5a36','#c48c60']});
D('catacomb_bricks',{n:'Catacomb Bricks',h:1.2,p:2,tx:['brick','#7a6646','#4e3f2a','#8a7452']});
D('statue_base',{n:'Statue Base',h:2,p:3,solid:false,tx:['statue','base']});
D('statue_body',{n:'Statue Body',h:2,p:3,solid:false,tx:['statue','body']});
D('statue_head',{n:'Statue Head',h:2,p:3,solid:false,tx:['statue','head']});
D('statue_head_lit',{n:'Statue Head',h:2,p:3,solid:false,noItem:1,drop:'statue_head',light:.35,tx:['statue','headlit']});
D('fire_urn',{n:'Fire Urn',solid:false,h:.6,urn:1,noItem:1,drop:'coal',tx:['urn',0]});
D('fire_urn_lit',{n:'Fire Urn',solid:false,h:.6,urn:2,noItem:1,drop:'coal',light:1,tx:['urn',1]});
D('spikes',{n:'Spikes',solid:false,h:.8,p:1,spikes:1,tx:['spikes']});
D('skeletal_remains',{n:'Skeletal Remains',solid:false,h:.3,deco:'floor',noItem:1,drop:'bone',dropN:[2,4],tx:['remains']});
// ---- plains & swamp update ----
D('prairie_grass',{n:'Prairie Grass',h:.4,drop:'dirt',noItem:1,tx:['grass','#7a5a38','#68492c','#8a6640','#b8c870','#9aae58']});
D('prairie_tallgrass',{n:'Tall Prairie Grass',solid:false,h:.03,deco:'floor',noItem:1,drop:'plant_fiber',dropCh:.5,tx:['prairiegrass']});
D('swamp_grass',{n:'Swamp Grass',h:.4,drop:'mud',noItem:1,tx:['grass','#4a3a2c','#3c2f24','#56442f','#3e7a34','#2e6028']});
D('swamp_tallgrass',{n:'Swamp Grass',solid:false,h:.03,deco:'floor',noItem:1,drop:'plant_fiber',dropCh:.45,tx:['tallgrass','#2e6a2a','#245422']});
D('cattail',{n:'Cattail',solid:false,h:.03,deco:'floor',noItem:1,drop:'plant_fiber',dropN:[1,2],tx:['cattail']});
LOG('mangrove_log','Mangrove Log',['#5a3a2a','#42281c','#6a4632']);
LEAF('mangrove_leaves','Mangrove Leaves',['#3a6a32','#2c5428','#4a7e3e']);
for(const[t,lc,tc]of[['oak','#4f9a3a','#7a5230'],['birch','#8ac85a','#e8e4da'],['pine','#2e6a3a','#5e4026'],['palm','#4aa84a','#b08a5a'],['date_palm','#5a9a40','#8a6a44'],['jungle','#3f8a2c','#6a5a3a'],['mangrove','#3a6a32','#5a3a2a']])
 D(t+'_sapling',{n:(t[0].toUpperCase()+t.slice(1)).replace('_p',' P')+' Sapling',solid:false,h:.02,deco:'floor',sapling:t,tx:['sapling',lc,tc]});
D('mangrove_planks',{n:'Mangrove Planks',h:.6,tool:'axe',tx:['plankx','pine','#6e4030','#4e2c20','#80503c','#341c14']});
// ---- equipment & ocean update (appended: saves keep their block order) ----
D('wild_hemp',{n:'Wild Hemp',solid:false,h:.05,deco:'floor',noItem:1,tx:['hemp','w']});
for(let st=0;st<4;st++)D('hemp_crop_'+st,{n:'Hemp',solid:false,h:.03,deco:'floor',crop:{t:'hemp',st},noItem:1,tx:['hemp',st]});
D('seagrass',{aqua:1,n:'Seagrass',solid:false,h:.02,deco:'floor',noItem:1,drop:null,tx:['seagrass']});
D('kelp',{aqua:1,n:'Tall Seaweed',solid:false,h:.05,deco:'floor',kelp:1,noItem:1,drop:'seaweed',tx:['kelp',0]});
D('kelp_top',{aqua:1,n:'Tall Seaweed',solid:false,h:.05,deco:'floor',kelp:1,noItem:1,drop:'seaweed',tx:['kelp',1]});
D('coral_red',{n:'Branch Coral',solid:false,h:.2,deco:'floor',coral:1,tx:['coral','red']});
D('coral_pink',{n:'Brain Coral',solid:false,h:.2,deco:'floor',coral:1,tx:['coral','pink']});
D('coral_yellow',{n:'Fan Coral',solid:false,h:.2,deco:'floor',coral:1,tx:['coral','yellow']});
D('coral_purple',{n:'Tube Coral',solid:false,h:.2,deco:'floor',coral:1,tx:['coral','purple']});
D('limestone',{n:'Limestone',h:1,p:1,tx:['stone','#cfc8aa','#b8b094','#e2dcc4']});
D('limestone_bricks',{n:'Limestone Bricks',h:1,p:1,tx:['brick','#d8d2b8','#a8a084','#e8e2cc']});
D('beach_grass',{n:'Dried Beach Grass',solid:false,h:.03,deco:'floor',noItem:1,drop:'plant_fiber',dropCh:.35,tx:['tallgrass','#c8b070','#a89050']});
D('shell_sand',{n:'Shelly Sand',h:.35,grav:1,tx:['shellsand']});
D('sky_gravel',{n:'Sky Gravel',h:.45,grav:1,tx:['gravel','#9aa6c0','#7e8aa6','#b8c4dc']});
D('skystone_bricks',{n:'Skystone Bricks',h:1.3,p:3,tx:['brick','#b4c2e0','#7e8eb0','#ccd8f0']});
D('carved_skystone',{n:'Carved Skystone Bricks',h:1.3,p:3,tx:['carvedsky']});
D('silver_brazier',{n:'Silver Brazier',solid:false,h:.4,light:1,deco:'floor',tx:['brazier']});
D('fish_jar',{n:'Fish Jar',solid:false,h:.05,jar:'small_fry',tx:['jar','fish']});
for(const[c,n,hex]of[['blue','Blue','#7ad0ff'],['green','Green','#8ef09a'],['yellow','Yellow','#ffe680'],['pink','Pink','#ffa0dc']])D('fairy_jar_'+c,{n:n+' Fairy Jar',solid:false,h:.05,light:.95,jar:'fairy',jarCol:hex,tx:['jar',c]});
// doors, fences and platforms in every wood (appended: saves keep their block order)
export const WOODS=[['birch','Birch','#e0cfa2','#b49e74','#eee0bc'],['pine','Pine','#9a6a3e','#74502c','#ae7e4e'],['palm','Palm','#cfae74','#a8885a','#e0c48e'],['jungle','Jungle','#8e4e34','#6a3424','#a6624a'],['mangrove','Mangrove','#6e4030','#4e2c20','#80503c']];
for(const[w,N,a,d,l]of WOODS){D(w+'_door_closed',{n:N+' Door',solid:true,tr:.6,h:.4,tool:'axe',door:1,drop:w+'_door',noItem:1,tx:['door',a,d]});D(w+'_door_open',{n:N+' Door',solid:false,h:.4,tool:'axe',door:2,drop:w+'_door',noItem:1,tx:['door_open',a,d]});
 D(w+'_fence',{n:N+' Fence',h:.6,tool:'axe',tr:1,fence:1,tx:['fence',a,d,l]});D(w+'_platform',{n:N+' Platform',solid:false,plat:1,h:.3,tool:'axe',tx:['platform',a,d]})}
D('skystone_chest_locked',{n:'Skystone Chest',solid:false,h:999,p:99,chest:1,lock:1,noItem:1,tx:['skychest',1]});D('skystone_chest',{n:'Skystone Chest',solid:false,h:1.5,p:3,tool:'pick',chest:1,tx:['skychest',0]});
D('warp_pillar',{n:'Warp Pillar',solid:false,h:1.6,p:3,tool:'pick',warp:1,tx:['warppillar','b',0]});D('warp_pillar_top',{n:'Warp Pillar',solid:false,h:1.6,p:3,tool:'pick',warp:2,noItem:1,drop:'warp_pillar',tx:['warppillar','t',0]});
D('warp_pillar_lit',{n:'Warp Pillar',solid:false,h:1.6,p:3,tool:'pick',warp:1,lit:1,light:.75,noItem:1,drop:'warp_pillar',tx:['warppillar','b',1]});D('warp_pillar_top_lit',{n:'Warp Pillar',solid:false,h:1.6,p:3,tool:'pick',warp:2,lit:1,light:.75,noItem:1,drop:'warp_pillar',tx:['warppillar','t',1]});
D('flame_torch',{n:'Flame Torch',solid:false,h:.02,light:1.7,tint:'#ff8a2a',deco:'torch',tx:['torch','flame']});
D('dock',{n:'Oak Dock',h:.6,tool:'axe',tr:.6,dock:1,tx:['dock','#b0804a','#7e5a30','#c4945a']});for(const[w,N,a,d,l]of WOODS)D(w+'_dock',{n:N+' Dock',h:.6,tool:'axe',tr:.6,dock:1,tx:['dock',a,d,l]});
// fruit trees: apple in forests, mango and pear in jungles, each with its own wood
export const WOODS2=[['apple','Apple','#a8744a','#7e5434','#bc8a5e','#5a3a22'],['mango','Mango','#c29a5a','#987440','#d6b072','#6a5030'],['pear','Pear','#bfa688','#968066','#d4bea0','#6a5a48']];
LOG('apple_log','Apple Log',['#6e4a30','#54361e','#86603c']);LOG('mango_log','Mango Log',['#7a6448','#5e4a32','#927a5a']);LOG('pear_log','Pear Log',['#6a5a4a','#4e4234','#80705c']);
D('apple_leaves',{n:'Apple Leaves',solid:false,h:.12,leaf:1,tr:.75,noItem:1,fruit:'apple',tx:['fruitleaf','#4c9a34','#3a8028','#62b444','#d83a2a']});
D('mango_leaves',{n:'Mango Leaves',solid:false,h:.12,leaf:1,tr:.75,noItem:1,fruit:'mango',tx:['fruitleaf','#3a8a2c','#2c7024','#4ea23a','#f0a020']});
D('pear_leaves',{n:'Pear Leaves',solid:false,h:.12,leaf:1,tr:.75,noItem:1,fruit:'pear',tx:['fruitleaf','#5aa040','#468430','#70b850','#c8d040']});
for(const[w,N,a,d,l,g]of WOODS2)D(w+'_planks',{n:N+' Planks',h:.6,tool:'axe',tx:['plankx','birch',a,d,l,g]});
for(const[t,lc,tc]of[['apple','#4f9a3a','#6e4a30'],['mango','#3a8a2c','#7a6448'],['pear','#5aa040','#6a5a4a']])D(t+'_sapling',{n:(t[0].toUpperCase()+t.slice(1)).replace('_p',' P')+' Sapling',solid:false,h:.02,deco:'floor',sapling:t,tx:['sapling',lc,tc]});
for(const[w,N,a,d,l]of WOODS2){D(w+'_door_closed',{n:N+' Door',solid:true,tr:.6,h:.4,tool:'axe',door:1,drop:w+'_door',noItem:1,tx:['door',a,d]});D(w+'_door_open',{n:N+' Door',solid:false,h:.4,tool:'axe',door:2,drop:w+'_door',noItem:1,tx:['door_open',a,d]});
 D(w+'_fence',{n:N+' Fence',h:.6,tool:'axe',tr:1,fence:1,tx:['fence',a,d,l]});D(w+'_platform',{n:N+' Platform',solid:false,plat:1,h:.3,tool:'axe',tx:['platform',a,d]});D(w+'_dock',{n:N+' Dock',h:.6,tool:'axe',tr:.6,dock:1,tx:['dock',a,d,l]})}
// jungle plants and ponds
D('fern',{n:'Fern',solid:false,h:.03,deco:'floor',noItem:1,drop:'plant_fiber',dropCh:.5,tx:['fern','#3c9a34','#2a7a28']});
D('orchid',{n:'Orchid',solid:false,h:.03,deco:'floor',tx:['flower','#d060c8']});
D('lily_pad',{aqua:1,n:'Lily Pad',solid:false,h:.02,lily:1,tx:['lily']});
// swamp plants
D('duckweed',{aqua:1,n:'Duckweed',solid:false,h:.02,lily:1,noItem:1,drop:null,tx:['duckweed']});
D('swamp_reeds_low',{n:'Tall Swamp Grass',solid:false,h:.03,deco:'floor',noItem:1,drop:'plant_fiber',dropN:[1,2],lower:'swamp_reeds_top',tx:['tall2','swamp',0]});
D('swamp_reeds_top',{n:'Tall Swamp Grass',solid:false,h:.03,deco:'floor',noItem:1,drop:null,upper:'swamp_tallgrass',tx:['tall2','swamp',1]});
D('spanish_moss',{n:'Hanging Moss',solid:false,h:.03,deco:'ceil',hang:1,noItem:1,drop:'plant_fiber',dropCh:.4,tx:['smoss']});
D('pitcher_plant',{n:'Pitcher Plant',solid:false,h:.03,deco:'floor',tx:['pitcher']});
D('marsh_marigold',{n:'Marsh Marigold',solid:false,h:.03,deco:'floor',tx:['marigold']});
// lush caves
D('moss_block',{n:'Moss Block',h:.4,tx:['noise','#4e8a3a','#3e7430','#5e9c46']});
D('moss_carpet',{n:'Moss',solid:false,h:.02,deco:'floor',noItem:1,drop:'moss_block',dropCh:.3,tx:['mosscarpet']});
D('cave_bloom',{n:'Cave Bloom',solid:false,h:.03,deco:'floor',light:.45,tint:'#9a7aff',tx:['cavebloom']});
// dripstone and ice
D('stalactite',{n:'Stalactite',solid:false,h:.4,p:1,tool:'pick',deco:'ceil',noItem:1,drop:null,tx:['drip','down',0]});
D('stalactite_tip',{n:'Stalactite',solid:false,h:.3,p:1,tool:'pick',deco:'ceil',noItem:1,drop:null,tx:['drip','down',1]});
D('stalagmite',{n:'Stalagmite',solid:false,h:.4,p:1,tool:'pick',deco:'floor',noItem:1,drop:null,tx:['drip','up',0]});
D('stalagmite_tip',{n:'Stalagmite',solid:false,h:.3,p:1,tool:'pick',deco:'floor',noItem:1,drop:null,tx:['drip','up',1]});
D('icicle',{n:'Icicle',solid:false,h:.2,p:1,tool:'pick',deco:'ceil',tr:.5,noItem:1,drop:null,tx:['icicle',0]});
D('icicle_mid',{n:'Icicle',solid:false,h:.2,p:1,tool:'pick',deco:'ceil',tr:.5,noItem:1,drop:null,tx:['icicle',1]});
D('icicle_tip',{n:'Icicle',solid:false,h:.2,p:1,tool:'pick',deco:'ceil',tr:.5,noItem:1,drop:null,tx:['icicle',2]});
D('ice_spike',{n:'Ice Spike',solid:false,h:.2,p:1,tool:'pick',deco:'floor',tr:.5,noItem:1,drop:null,tx:['icespike']});
// grown plants two blocks tall: a lower and an upper half drawn as one plant
D('prairie_tallgrass_top',{n:'Tall Prairie Grass',solid:false,h:.03,deco:'floor',noItem:1,drop:null,upper:'prairie_tallgrass',tx:['tall2','prairie',1]});
D('tall_grass_top',{n:'Tall Grass',solid:false,h:.03,deco:'floor',noItem:1,drop:null,upper:'tall_grass',tx:['tall2','grass',1]});
D('fern_top',{n:'Fern',solid:false,h:.03,deco:'floor',noItem:1,drop:null,upper:'fern',tx:['tall2','fern',1]});
D('prairie_tallgrass_low',{n:'Tall Prairie Grass',solid:false,h:.03,deco:'floor',noItem:1,drop:'plant_fiber',dropN:[1,2],lower:'prairie_tallgrass_top',tx:['tall2','prairie',0]});
D('tall_grass_low',{n:'Tall Grass',solid:false,h:.03,deco:'floor',noItem:1,drop:'plant_fiber',dropN:[1,2],lower:'tall_grass_top',tx:['tall2','grass',0]});
D('fern_low',{n:'Fern',solid:false,h:.03,deco:'floor',noItem:1,drop:'plant_fiber',dropN:[1,2],lower:'fern_top',tx:['tall2','fern',0]});
D('cattail_low',{n:'Cattail',solid:false,h:.03,deco:'floor',noItem:1,drop:'plant_fiber',dropN:[1,3],lower:'cattail_top',tx:['tall2','cattail',0]});
D('cattail_top',{n:'Cattail',solid:false,h:.03,deco:'floor',noItem:1,drop:null,upper:'cattail',tx:['tall2','cattail',1]});
D('bush_leaves',{n:'Bush',solid:false,h:.12,leaf:1,tr:.8,noItem:1,tx:['leaf','#3f8a30','#2f7226','#55a23e']});
D('jungle_bush_leaves',{n:'Jungle Bush',solid:false,h:.12,leaf:1,tr:.8,noItem:1,tx:['leaf','#2a8a2c','#1e7022','#3ca23a']});
// ---- the Undergrowth: glowing life in the stone caverns ----
D('lumi_vine',{n:'Lumi Fruit Vine',solid:false,h:.03,deco:'ceil',noItem:1,drop:'lumi_fruit',light:.55,tint:'#ff9a30',tx:['lumivine']});
D('glow_kelp',{aqua:1,n:'Glowweed',solid:false,h:.05,deco:'floor',kelp:1,noItem:1,drop:'seaweed',dropCh:.5,tx:['glowkelp',0]});
D('glow_kelp_pods',{aqua:1,n:'Glowweed Pods',solid:false,h:.05,deco:'floor',kelp:1,noItem:1,drop:'glow_pod',dropN:[1,2],light:.5,tint:'#ff8a20',tx:['glowkelp',1]});
D('ember_bloom',{n:'Ember Bloom',solid:false,h:.03,deco:'floor',light:.28,tint:'#ffa040',tx:['emberbloom']});
// the Undergrowth's alien forest: giant glowcaps, hanging roots, spore puffs and glowing coral
D('glowcap_stem',{n:'Glowcap Stem',solid:false,h:.9,tool:'axe',tx:['gcstem']});
D('glowcap',{n:'Glowcap',solid:false,plat:1,h:.5,tool:'axe',light:.22,tx:['gcap']});
D('hanging_roots',{n:'Hanging Roots',solid:false,h:.03,deco:'ceil',noItem:1,drop:'plant_fiber',dropCh:.5,tx:['roots',0]});
D('root_bulb',{n:'Root Bulb',solid:false,h:.03,deco:'ceil',noItem:1,drop:'plant_fiber',light:.45,tint:'#ffb050',tx:['roots',1]});
D('spore_puff',{n:'Spore Puff',solid:false,h:.03,deco:'floor',light:.32,tint:'#ffb060',tx:['sporepuff']});
D('glow_coral',{aqua:1,n:'Glow Coral',solid:false,h:.1,deco:'floor',light:.38,tint:'#4ad8c0',tx:['glowcoral']});
// each surface biome grows its own Undergrowth, glowing its own colour (the same order as the rare fish colours)
export const UGFLAV=[{k:'',n:'The Undergrowth',g:'#ff9a3a',hue:0},{k:'ember',n:'The Tangled Undergrowth',g:'#3ad84a',hue:80,dim:.55,glowf:'sepia(.5) hue-rotate(62deg) saturate(1.3) brightness(.62)',grow:'brightness(.55) saturate(.75) sepia(.35)',mob:'brightness(.72) saturate(.9) sepia(.2)',mobT:{shade:'rgba(10,18,6,.34)'},water:['rgba(40,66,26,.9)','rgba(96,120,60,.7)'],names:'Deep',wall:'ember_moss_wall'},{k:'bog',n:'The Mire Undergrowth',g:'#c8301e',hue:-24,dim:.5,glowf:'sepia(.6) hue-rotate(-40deg) saturate(1.5) brightness(.58)',grow:'brightness(.4) saturate(.7) sepia(.2)',mob:'brightness(.58) saturate(.85) sepia(.15)',mobT:{shade:'rgba(4,10,4,.48)'},water:['rgba(14,24,12,.95)','rgba(40,52,30,.75)'],names:'Mire',wall:'bog_moss_wall'},{k:'frost',n:'The Frozen Undergrowth',g:'#3aa8ff',hue:178,mono:'grayscale(1) sepia(1) hue-rotate(168deg) saturate(2.4) brightness(1.08)',water:['rgba(34,82,150,.8)','rgba(150,205,245,.7)'],mobT:{color:'#3c9ae8',a:1},names:'Frost',wall:'frost_moss_wall'},{k:'heart',n:'The Heart of the Undergrowth',g:'#ff6ad8',hue:296},{k:'prairie',n:'The Golden Undergrowth',g:'#ffd23a',hue:20,glowf:'sepia(.7) hue-rotate(-12deg) saturate(1.7) brightness(1.05)',grow:'sepia(.95) hue-rotate(-28deg) saturate(1.15) brightness(.8)',mob:'sepia(.55) hue-rotate(-14deg) saturate(1.3)',mobT:{color:'#c8a050',a:.75},water:['rgba(74,52,32,.86)','rgba(170,138,84,.7)'],names:'Prairie',wall:'prairie_moss_wall'}];
export const UGGLOW=['lumi_vine','glow_kelp','glow_kelp_pods','ember_bloom','glowcap_stem','glowcap','root_bulb','spore_puff'];
for(const f of UGFLAV){if(!f.k)continue;for(const k of UGGLOW){const b=B[BID[k]],o={};for(const q in b)if(q!=='id'&&q!=='k')o[q]=b[q];if(f.mono||f.glowf)o.filt=f.mono||f.glowf;else o.hue=f.hue;o.base=k;if(b.tint||b.light)o.tint=f.g;if(f.dim&&o.light)o.light*=f.dim;D(k+'_'+f.k,o)}}
for(const f of UGFLAV){if(f.mono&&!f.grow)f.grow=f.mono;if(f.mono&&!f.mob)f.mob=f.mono}
// signature plants of each kind of Undergrowth
D('thornbloom',{n:'Thornbloom',solid:false,h:.05,deco:'floor',light:.2,tint:'#3ad84a',thorn:6,noItem:1,drop:'plant_fiber',dropN:[1,2],tx:['thornbloom']});
D('bog_lantern',{n:'Bog Lantern',solid:false,h:.05,deco:'floor',light:.28,tint:'#c8301e',tx:['boglantern']});
D('frost_lily',{n:'Frost Lily',solid:false,h:.03,deco:'floor',light:.4,tint:'#3aa8ff',tx:['frostlily']});
// ---- ship building ----
// ---- the Ocean's own blocks ----
for(const[k,n,hue]of[['giant_kelp','Giant Kelp',0],['giant_kelp_red','Red Giant Kelp',-78],['giant_kelp_yellow','Golden Giant Kelp',-42]]){D(k,{aqua:1,n,solid:false,h:.08,kelp:1,noItem:1,drop:'seaweed',hue:hue||undefined,tx:['gkelp',0]});D(k+'_top',{aqua:1,n,solid:false,h:.08,kelp:1,noItem:1,drop:'seaweed',hue:hue||undefined,tx:['gkelp',1]})}
for(const sd of['l','r']){D('giant_kelp_'+sd,{aqua:1,n:'Thick Giant Kelp',solid:false,h:.12,kelp:1,noItem:1,drop:'seaweed',tx:['gkelp2',sd,0]});D('giant_kelp_'+sd+'_top',{aqua:1,n:'Thick Giant Kelp',solid:false,h:.12,kelp:1,noItem:1,drop:'seaweed',tx:['gkelp2',sd,1]})}
D('kelp_pod',{aqua:1,n:'Giant Kelp Pod',solid:false,h:.05,light:.22,tint:'#f0b850',noItem:1,drop:'giant_kelp_seed',tx:['kpod']});
D('giant_kelp_seed',{aqua:1,n:'Giant Kelp Seed',solid:false,h:.05,deco:'floor',tx:['kseed']});
D('reef_rock',{n:'Reef Rock',h:.9,p:1,tx:['stone','#c9b49a','#a99680','#ddcbb2']});
D('bleached_coral',{aqua:1,n:'Bleached Coral',solid:false,h:.2,deco:'floor',filt:'saturate(0) brightness(1.5) contrast(.8)',drop:null,noItem:1,tx:['coral','red']});
D('bleached_brain',{aqua:1,n:'Bleached Brain Coral',solid:false,h:.2,deco:'floor',filt:'saturate(0) brightness(1.4) contrast(.8)',drop:null,noItem:1,tx:['coral','pink']});
D('sargassum',{aqua:1,n:'Sargassum Mat',solid:false,plat:1,h:.1,noItem:1,drop:'seaweed',tx:['sargassum']});
D('sargassum_weed',{aqua:1,n:'Sargassum',solid:false,h:.05,noItem:1,drop:'seaweed',tx:['sargweed']});
D('salt_crust',{n:'Salt Crust',h:.5,tx:['noise','#e6e1d4','#cfc9ba','#f4f1ea']});
D('brine',{aqua:1,n:'Brine',solid:false,h:.05,light:.14,tint:'#6ac0a8',noItem:1,drop:null,tx:['brine']});
D('whale_bone',{n:'Whale Bone',h:1.2,p:1,drop:'bone',noItem:1,tx:['wbone']});
D('weathered_planks',{n:'Weathered Planks',h:.6,tool:'axe',tx:['wplank']});
D('crew_remains',{n:'Crew Remains',solid:false,h:.15,deco:'floor',noItem:1,drop:'bone',tx:['remains']});
D('torn_sail',{n:'Torn Sail',solid:false,h:.15,ship:1,tx:['tsail']});
D('anchor_chain',{n:'Anchor Chain',solid:false,aqua:1,h:99,noItem:1,drop:null,tx:['achain']});
// ---- the Ocean's floors, reefs, islands and deeps ----
for(const[k,n,c]of[['reef_sand','Reef Sand',['#efe4cf','#e2d4ba','#f8f0e0']],['silt_sand','Silty Sand',['#b8a878','#a49464','#c8ba8c']],['dark_sand','Dark Sand',['#a08e66','#8c7a56','#b09e76']],['kelp_silt','Kelp Silt',['#86866a','#727258','#96967a']],['coral_rubble','Coral Rubble',['#d8d0c4','#beb6a8','#ece6dc']],['deep_ooze','Deep Ooze',['#4a4e58','#3c4048','#585c66']],['drift_mud','Drift Mud',['#6a5e46','#5a4e3a','#7a6e54']]])D(k,{n,h:.32,grav:1,tx:['noise',...c]});
for(const[k,n,c]of[['brain_coral_block','Brain Coral Block',['#e88ab8','#b0587e','#ffc0dc']],['tube_coral_block','Tube Coral Block',['#8a5ad8','#5a3aa0','#b890f0']],['fire_coral_block','Fire Coral Block',['#e8603a','#a83a20','#ffa070']],['star_coral_block','Star Coral Block',['#e8c040','#a8862a','#fff0a0']],['dead_coral_block','Dead Coral Block',['#a8a49c','#86827a','#c4c0b8']]])D(k,{n,h:.8,p:1,tx:['cblock',...c]});
D('sea_fan',{aqua:1,n:'Sea Fan',solid:false,h:.1,deco:'floor',tx:['seafan','#a050d0','#e0a0ff']});
D('sea_fan_red',{aqua:1,n:'Red Sea Fan',solid:false,h:.1,deco:'floor',tx:['seafan','#d04a4a','#ffa090']});
D('staghorn',{aqua:1,n:'Staghorn Coral',solid:false,h:.1,deco:'floor',tx:['stag']});
D('tube_sponge',{aqua:1,n:'Tube Sponge',solid:false,h:.1,deco:'floor',tx:['sponge','#e8862a','#ffc070']});
D('tube_sponge_yellow',{aqua:1,n:'Yellow Tube Sponge',solid:false,h:.1,deco:'floor',tx:['sponge','#e0c030','#fff090']});
D('anemone',{aqua:1,n:'Anemone',solid:false,h:.1,deco:'floor',light:.12,tint:'#ff9ad0',tx:['anem','#f070b0','#ffd0e8']});
D('anemone_green',{aqua:1,n:'Green Anemone',solid:false,h:.1,deco:'floor',light:.12,tint:'#9aff9a',tx:['anem','#50c060','#c0ffc0']});
D('tall_seagrass',{aqua:1,n:'Tall Seagrass',solid:false,h:.03,kelp:1,noItem:1,drop:null,tx:['tsgrass',0]});D('tall_seagrass_top',{aqua:1,n:'Tall Seagrass',solid:false,h:.03,kelp:1,noItem:1,drop:null,tx:['tsgrass',1]});
D('short_seagrass',{aqua:1,n:'Short Seagrass',solid:false,h:.02,deco:'floor',noItem:1,drop:null,tx:['sgrass']});
D('giant_clam',{aqua:1,n:'Giant Clam',solid:false,h:.8,deco:'floor',noItem:1,drop:'pearl',tx:['clam']});
D('tube_worms',{aqua:1,n:'Tube Worms',solid:false,h:.1,deco:'floor',tx:['tworm']});
D('vent',{n:'Hydrothermal Vent',h:1.4,p:1,light:.7,tint:'#ff8a3a',tx:['vent']});
D('island_grass',{n:'Island Grass',h:.4,drop:'sand',noItem:1,tx:['grass','#d8c088','#c4ac74','#e4cc94','#7ac83c','#5aa82e']});
D('beach_grass',{n:'Beach Grass',solid:false,h:.03,deco:'floor',noItem:1,drop:'plant_fiber',dropCh:.5,tx:['bgrass']});
D('hibiscus',{n:'Hibiscus',solid:false,h:.03,deco:'floor',tx:['hibis','#e8304a']});
D('hibiscus_yellow',{n:'Yellow Hibiscus',solid:false,h:.03,deco:'floor',tx:['hibis','#f0c020']});
D('sea_grape_bush',{n:'Sea Grape Bush',solid:false,h:.1,deco:'floor',noItem:1,drop:'sea_grapes',tx:['sgrape']});
D('coconut_cluster',{n:'Coconuts',solid:false,h:.1,deco:'ceil',noItem:1,drop:'coconut',tx:['coco']});
// ---- diving: the Engineering Table, dive suits, air pumps and hoses, lights, flares, beacons and the compass ----
D('engineering_table',{n:'Engineering Table',solid:false,h:.6,tool:'pickaxe',station:1,tx:['engtable']});
D('air_pump',{n:'Air Pump',solid:false,h:.6,tool:'pickaxe',aqua:1,tx:['airpump']});
D('air_hose',{n:'Air Hose',solid:false,h:.1,aqua:1,tx:['airhose']});
D('beacon',{n:'Beacon',solid:false,h:.5,tool:'pickaxe',aqua:1,light:.95,tint:'#ff5a4a',tx:['beacon']});
export const DIVE=[{k:'copper',n:'Copper',m:'copper_ingot',c:'#c87a48',air:1800,depth:60},{k:'iron',n:'Iron',m:'iron_ingot',c:'#a8acb4',air:3600,depth:160},{k:'steel',n:'Steel',m:'steel_ingot',c:'#6a7890',air:7200,depth:320}];
D('shipwright_table',{n:"Shipwright's Table",solid:false,h:.5,tool:'axe',station:1,ship:1,tx:['swtable',0]});
D('shipwright_table_r',{n:"Shipwright's Table",solid:false,h:.5,tool:'axe',ship:1,noItem:1,drop:'shipwright_table',tx:['swtable',1]});
D('treated_planks',{n:'Treated Planks',h:1.6,tool:'axe',ship:1,tx:['treated']});
D('plate_hull',{n:'Plate Hull',h:2.6,p:2,tool:'pick',ship:1,tx:['platehull']});
D('sail_block',{n:'Sail',solid:false,h:.3,ship:1,tx:['sail']});
D('mast',{n:'Oak Mast',solid:false,h:1,tool:'axe',ship:1,tx:['mast','#8a5e30','#6a4422','#a8743c']});
for(const w of WOODS.concat(WOODS2,[['weathered','Weathered','#8a8070','#625a4c','#a29a88']]))D(w[0]==='weathered'?'weathered_mast':'mast_'+w[0],{n:w[1]+' Mast',solid:false,h:1,tool:'axe',ship:1,tx:['mast',w[2],w[3],w[4]]});
D('cargo_hold',{n:'Cargo Hold',solid:false,h:.8,tool:'axe',chest:1,ship:1,tx:['cargo']});
D('lantern_mount',{n:'Lantern Mount',solid:false,h:.3,p:1,ship:1,tx:['lmount',0,0]});
D('lantern_mount_lit',{n:'Lantern Mount',solid:false,h:.3,p:1,ship:1,light:.95,noItem:1,drop:'lantern_mount',tx:['lmount',1,0]});
for(const[s,o]of[['l',-1],['r',1]]){D('lantern_mount_'+s,{n:'Lantern Mount',solid:false,h:.3,p:1,ship:1,noItem:1,drop:'lantern_mount',tx:['lmount',0,o]});D('lantern_mount_'+s+'_lit',{n:'Lantern Mount',solid:false,h:.3,p:1,ship:1,light:.95,noItem:1,drop:'lantern_mount',tx:['lmount',1,o]})}
D('helm',{n:'Helm',solid:false,h:.8,tool:'axe',ship:1,tx:['helm']});
D('anchor',{n:'Anchor',solid:false,h:1.2,p:1,ship:1,tx:['anchor']});
D('capstan',{n:'Capstan',solid:false,h:.8,tool:'axe',ship:1,tx:['capstan']});
D('moth_lamp',{n:'Moth Lamp',solid:false,h:.2,light:.85,tint:'#ffd0a0',tx:['mothlamp']});
// the Frozen Undergrowth's own cold growth: moss, vines, roots, ferns and water plants in shades of ice blue
export const FROSTED={moss_block:'Frost Moss',moss_carpet:'Frost Moss',vine:'Frost Vine',hanging_roots:'Frost Roots',fern:'Frost Fern',fern_low:'Frost Fern',fern_top:'Frost Fern',seagrass:'Frost Seagrass',glow_coral:'Frost Coral',lily_pad:'Frost Lily Pad',duckweed:'Frost Duckweed'};
for(const f of UGFLAV){if(!f.grow)continue;for(const k in FROSTED){const b=B[BID[k]];if(!b)continue;const o={};for(const q in b)if(q!=='id'&&q!=='k')o[q]=b[q];o.n=FROSTED[k].replace('Frost',f.names);o.filt=f.grow;o.base=k;if(b.tint)o.tint=f.k==='frost'?'#7ad0ff':f.g;if(f.dim&&o.light)o.light*=f.dim;
 for(const q of['drop','lower','upper'])if(typeof o[q]==='string'&&FROSTED[o[q]])o[q]=o[q]+'_'+f.k;D(k+'_'+f.k,o)}}
D('heart_bloom',{n:'Heartbloom',solid:false,h:.05,deco:'floor',light:.6,tint:'#ff6ad8',tx:['heartbloom']});
// mineshafts: timber posts, old rails, abandoned minecarts and cobwebs
D('mine_support',{n:'Timber Support',solid:false,h:.6,tool:'axe',tr:1,tx:['timber']});
D('old_rail',{n:'Old Rail',solid:false,h:.2,deco:'floor',tr:1,drop:'iron_ingot',dropCh:.25,noItem:1,tx:['rail']});
D('old_minecart',{n:'Old Minecart',solid:false,h:.8,deco:'floor',tr:1,noItem:1,drop:'iron_ingot',dropN:[1,2],tx:['minecart']});
D('cobweb',{n:'Cobweb',solid:false,h:.05,tr:1,web:1,noItem:1,drop:'string',dropCh:.6,tx:['cobweb']});
// the Undergrowth Barrier: a tunnel of roots between the stone caverns and the slate depths. Alive, its roots can't be
// broken; once four Undergrowth Hearts are destroyed it withers, and the dead roots break like any wood
D('barrier_roots',{n:'Barrier Roots',h:999,p:99,light:.2,tint:'#ff9a3a',noItem:1,deny:'Your wrists ache, the roots are too dense.',tx:['broots',0]});
// packed ice: denser and bluer than ice; it cools the air around it, and in the heat it slowly melts back to ice
D('packed_ice',{n:'Packed Ice',h:.8,p:1,tr:.35,tx:['ice','#6aa2e0','#5288cc','#a4ccf2']});
// the barrier glows the colour of the Undergrowth above it
for(const f of UGFLAV)if(f.k&&f.k!=='heart')D('barrier_roots_'+f.k,{n:'Barrier Roots',h:999,p:99,light:.2,tint:f.g,noItem:1,base:'barrier_roots',deny:'Your wrists ache, the roots are too dense.',tx:['broots',0,f.g]});
D('withered_roots',{n:'Withered Roots',h:1.4,tool:'axe',noItem:1,drop:'plant_fiber',dropN:[1,2],tx:['broots',1]});
// when an Undergrowth Heart dies its whole hall withers: every living plant there turns to a grey, lightless twin
export const WITHER=new Uint16Array(1024);
{const WB=['moss_block','moss_carpet','vine','hanging_roots','root_bulb','lumi_vine','glow_kelp','glow_kelp_pods','glowcap','glowcap_stem','ember_bloom','spore_puff','glow_coral','seagrass','lily_pad','duckweed','fern','fern_low','fern_top','glowshroom','thornbloom','bog_lantern','frost_lily'];
 for(const k of WB){const b=B[BID[k]];if(!b)continue;const o={};for(const q in b)if(q!=='id'&&q!=='k')o[q]=b[q];o.n='Withered '+b.n;o.filt='grayscale(1) sepia(.35) brightness(.48)';o.base=k;o.light=0;delete o.tint;delete o.thorn;delete o.hue;
  if(b.solid){o.drop=null}else{o.noItem=1;o.drop='plant_fiber';o.dropCh=.4;delete o.dropN}for(const q of['lower','upper'])if(typeof o[q]==='string')o[q]='withered_'+o[q];D('withered_'+k,o)}
 for(const b of B){const base=b.base||b.k;if(WB.includes(base)&&BID['withered_'+base]&&!b.k.startsWith('withered_'))WITHER[b.id]=BID['withered_'+base]}}
// raw ore: mining a metal ore gives raw chunks to smelt; nine pack into a block you can place
export const RAWS=[['copper','Copper','#c8703c','#8a4622','#f0a070'],['tin','Tin','#a8adb6','#6e737c','#dfe3ea'],['lead','Lead','#5e6878','#3a4250','#8e98a8'],['iron','Iron','#c8a084','#8a6648','#ead2bc'],['silver','Silver','#c6cfd8','#8a949e','#f4f8fc'],['gold','Gold','#e8bf3a','#a8821a','#fff07a'],['cobalt','Cobalt','#2f6fd0','#1a4290','#72b4ff'],['mythril','Mythril','#3ccf9e','#1e8a66','#a4ffe2'],['adamant','Adamant','#d02c4e','#8a1830','#ff7896'],['celestium','Celestium','#ffe070','#c8a030','#fffbe0'],['infernite','Infernite','#ff6a1a','#a8380a','#ffd040']];
for(const[m,N,a,d,l]of RAWS)D('raw_'+m+'_block',{n:'Block of Raw '+N,h:1.4,p:Math.max(1,B[BID[m+'_ore']].p),light:m==='infernite'?.4:0,tx:['rawblock',a,d,l]});
// items that were removed or renamed: old saves turn them into these
export const ITEM_ALIAS={gunpowder:'black_powder'};
export const BLOCK_KEYS=B.map(b=>b.k);
// block orders used by saves made before saves carried their own list
const V2=BLOCK_KEYS.slice(0,BLOCK_KEYS.indexOf('door_open')+1);
export const LEGACY_ORDERS={v1:V2.filter(k=>k!=='lead_ore'),v2:V2,leadAddedAt:Date.UTC(2026,11,12,6,8,55)};
// blocks are stored 16 bits wide, so there is room for up to 1024 kinds
export const MAXB=1024;export const WETOK=new Uint8Array(MAXB),SOLID=new Uint8Array(MAXB),PLAT=new Uint8Array(MAXB),TRANS=new Float32Array(MAXB),EMIT=new Float32Array(MAXB),OPAQUE=new Uint8Array(MAXB);
// blocks that sit in water without pushing it out: anything not a full cube (chests, stations, doors, fences, beds, platforms, plants...)
for(const b of B)WETOK[b.id]=b.id&&(!b.solid||b.station||b.chest||b.door||b.fence||b.bed||b.plat||b.dock)?1:0;
for(const b of B){if(b.crop)b.cropOf=b.crop.t;SOLID[b.id]=b.solid?1:0;PLAT[b.id]=b.plat?1:0;TRANS[b.id]=b.solid?(b.tr||0):b.tr;EMIT[b.id]=b.light;OPAQUE[b.id]=b.solid&&b.tr<.5?1:0}
PLAT[BID.platform]=1;

// ---------------- WALLS ----------------
export const WL=[null],WID={};
function Wl(k,n,tx,nat){const o={k,n,id:WL.length,tx,nat};WL.push(o);WID[k]=o.id;return o}
Wl('dirt_wall','Dirt Wall',['noise','#4a3220','#3e2a1a','#553a26'],1);
Wl('stone_wall','Stone Wall',['noise','#55585c','#4a4d51','#606367'],1);
Wl('slate_wall','Slate Wall',['noise','#3a3e44','#32363b','#44484e'],1);
Wl('basalt_wall','Basalt Wall',['noise','#2a282c','#222024','#343236'],1);
Wl('abyssal_wall','Abyssal Wall',['noise','#1e1a28','#18141f','#262131'],1);
Wl('hell_wall','Hellrock Wall',['noise','#3e1a14','#33140f','#4a221a'],1);
Wl('sandstone_wall','Sandstone Wall',['noise','#9a8456','#8a754a','#a89262'],1);
Wl('mud_wall','Mud Wall',['noise','#3e2e22','#33251b','#48362a'],1);
Wl('ice_wall','Ice Wall',['noise','#7a96aa','#6a8698','#88a6ba'],1);
Wl('wood_wall','Oak Wood Wall',['plank','#6e5030','#4e3820','#7e5c38']);
Wl('stone_brick_wall','Stone Brick Wall',['brick','#5a5d61','#3e4145','#66696d']);
Wl('brick_wall','Brick Wall',['brick','#6a3428','#4a2218','#7a3e30']);
Wl('glass_wall','Glass Wall',['glasswall','#8ab0c0']);
Wl('adobe_wall','Adobe Wall',['brick','#8a5e3c','#6a4428','#9a6a46']);
Wl('catacomb_wall','Catacomb Wall',['brick','#3e3322','#2a2216','#4a3d29'],1).dark=1;
Wl('ruin_wall','Ancient Wall',['brick','#6a5a3c','#4e4028','#76653f'],1).dark=1;
Wl('skystone_brick_wall','Skystone Brick Wall',['brick','#7e8cac','#5e6a88','#8c9aba']);
const dkn=(h,f)=>'#'+[1,3,5].map(i=>Math.round(parseInt(h.slice(i,i+2),16)*f).toString(16).padStart(2,'0')).join('');for(const[w,N,a,d,l]of WOODS)Wl(w+'_wood_wall',N+' Wood Wall',['plank',dkn(a,.66),dkn(d,.66),dkn(l,.66)]);for(const[w,N,a,d,l]of WOODS2)Wl(w+'_wood_wall',N+' Wood Wall',['plank',dkn(a,.66),dkn(d,.66),dkn(l,.66)]);
Wl('moss_wall','Mossy Stone Wall',['noise','#2a3e26','#22341f','#33492d'],1);
Wl('frost_moss_wall','Frosted Stone Wall',['noise','#26364a','#1e2c3e','#2e4258'],1);
Wl('prairie_moss_wall','Dusty Stone Wall',['noise','#3e2a22','#33221c','#4a342a'],1);
Wl('bog_moss_wall','Mire Stone Wall',['noise','#141c12','#10160e','#1a2416'],1);
Wl('ember_moss_wall','Overgrown Stone Wall',['noise','#22261a','#1a1d14','#2a2c1e'],1);

// ---------------- ITEMS ----------------
export const IT={};
function I(k,o){o.k=k;if(!o.stack)o.stack=999;IT[k]=o;return o}
for(const b of B){if(b.id===0||b.noItem)continue;I(b.k,{n:b.n,type:'block',place:b.id,icon:{blk:b.id}})}
IT.warp_pillar.type='pillar';IT.warp_pillar.stack=99;
for(const k of['planks','birch_planks','pine_planks','palm_planks','jungle_planks','mangrove_planks'])IT[k].plank=1;IT.fence.icon={blk:BID.fence,v:3};B[BID.door_closed].pair=BID.door_open;B[BID.door_open].pair=BID.door_closed;
for(const[w]of WOODS2)IT[w+'_planks'].plank=1;
for(const[w,N,a,d,l]of WOODS2){IT[w+'_fence'].icon={blk:BID[w+'_fence'],v:3};B[BID[w+'_door_closed']].pair=BID[w+'_door_open'];B[BID[w+'_door_open']].pair=BID[w+'_door_closed'];I(w+'_door',{n:N+' Door',type:'door',doorB:BID[w+'_door_closed'],icon:{shape:'door',cols:[a,d,l]}})}
for(const[w,N,a,d,l]of WOODS){IT[w+'_fence'].icon={blk:BID[w+'_fence'],v:3};B[BID[w+'_door_closed']].pair=BID[w+'_door_open'];B[BID[w+'_door_open']].pair=BID[w+'_door_closed']}
export const ANYNAME={LOGS:'Logs (any wood)',planks:'Planks (any wood)',oak_planks:'Oak Planks',WATER:'Water Bucket',SALTWATER:'Salt Water Bucket'};
for(const w of WL){if(!w)continue;I(w.k,{n:w.n,type:'wall',wall:w.id,icon:{wall:w.id}})}
I('door',{n:'Oak Door',type:'door',doorB:BID.door_closed,icon:{shape:'door',cols:['#b0804a','#7e5a30','#c4945a']}});for(const[w,N,a,d,l]of WOODS)I(w+'_door',{n:N+' Door',type:'door',doorB:BID[w+'_door_closed'],icon:{shape:'door',cols:[a,d,l]}});
const tri=c=>[c,shade(c,.68),shade(c,1.3)];
const M=(k,n,shape,c,o={})=>I(k,Object.assign({n,type:'mat',icon:{shape,cols:Array.isArray(c)?c:tri(c)}},o));
M('coal','Coal','lump',['#2c2c2c','#151515','#555555']);
M('flint','Flint','shard',['#4a4a52','#2e2e34','#80808a']);
M('stick','Stick','stick','#9a6b3f');
M('plant_fiber','Plant Fiber','fiber','#7ab84a');
M('gel','Gel','gel','#5ad65a');
M('blue_gel','Blue Gel','gel','#6ab8f0');M('flame_gel','Flame Gel','gel','#ff8a2a');
M('bone','Bone','bone',['#e8e2d0','#b2ac9a','#ffffff']);
M('string','Spider Silk','string',['#e8e8e8','#a8a8a8','#ffffff']);
M('feather','Feather','feather',['#f0f4ff','#a8b6d6','#ffffff']);
M('leather','Leather','hide','#9a6a3a');
M('ember','Ember','gem',['#ff7a1a','#c04608','#ffe070']);
M('sulfur','Sulfur','lump','#d8c83a');
M('saltpeter','Saltpeter','lump',['#e8e8e0','#b4b4aa','#ffffff']);
M('charcoal','Charcoal','lump',['#3a2c24','#1e1612','#5e4a3a']);
M('black_powder','Black Powder','pile',['#2e2c30','#151417','#55525a']);
I('round_shot',{n:'Round Shot',type:'ammo',stack:999,icon:{shape:'shot',cols:['#6e7684','#3e444e','#b4bcc8']}});
I('mini_ball',{n:'Mini-Ball',type:'ammo',stack:999,icon:{shape:'miniball',cols:['#6e7684','#3e444e','#b4bcc8']}});
for(const[k,n,c]of[['amethyst','Amethyst','#a060e8'],['quartz','Quartz','#efeae0'],['topaz','Topaz','#f0a030'],['emerald','Emerald','#2cc070'],['ruby','Ruby','#e02c3e'],['sapphire','Sapphire','#2c5ee0'],['diamond','Diamond','#9aeeff']])M(k,n,'gem',c);
export const METALS=[['copper','Copper','#d27d46'],['tin','Tin','#b8bcc4'],['lead','Lead','#68727f'],['bronze','Bronze','#c8903e'],['iron','Iron','#a8aeb6'],['steel','Steel','#7a8696'],['silver','Silver','#dfe6ee'],['gold','Gold','#f0c840'],['cobalt','Cobalt','#2f6fd0'],['mythril','Mythril','#3ccf9e'],['adamant','Adamant','#d02c4e'],['celestium','Celestium','#ffe070'],['infernite','Infernite','#ff6a1a']];
for(const[k,n,c]of METALS)M(k+'_ingot',n+' Bar','ingot',c);
for(const[m,N,a,d,l]of RAWS){M('raw_'+m,'Raw '+N,'rawore',[a,d,l]);B[BID[m+'_ore']].drop='raw_'+m}
const F=(k,n,shape,c,food,heal,o={})=>I(k,Object.assign({n,type:'food',food,heal,stack:99,icon:{shape,cols:Array.isArray(c)?c:tri(c)}},o));
F('berries','Berries','berry','#d03050',8,2);F('mango','Mango','mango',['#f0a020','#d06a10','#ffd070'],14,5,{icon:{shape:'mango',cols:['#f0a020','#d06a10','#ffd070'],pal:{g:'#4a9a3a'}}});F('pear','Pear','pear',['#c8d040','#98a428','#e8f070'],12,4,{icon:{shape:'pear',cols:['#c8d040','#98a428','#e8f070'],pal:{g:'#4a9a3a'}}});
F('apple','Apple','apple','#d83a2a',12,4);
F('mushroom','Mushroom','mushroom','#c84a3a',6,1,{icon:{shape:'mushroom',cols:tri('#c84a3a'),pal:{w:'#efe6d6'}}});
F('raw_meat','Raw Meat','meat','#d0606a',10,0,{icon:{shape:'meat',cols:tri('#d0606a'),pal:{w:'#efe6d6'}}});
F('cooked_meat','Cooked Meat','meat','#9a5a2e',35,10,{icon:{shape:'meat',cols:tri('#9a5a2e'),pal:{w:'#efe6d6'}}});
F('goat_meat','Raw Goat Meat','chop','#c8706a',10,0,{icon:{shape:'chop',cols:tri('#c8706a'),pal:{w:'#efe6d6',f:'#f2dcd2'}}});
F('cooked_goat','Roast Goat','chop','#8a4e26',38,10,{icon:{shape:'chop',cols:tri('#8a4e26'),pal:{w:'#efe6d6',f:'#e6c48a'}}});
F('flesh','Rotten Flesh','meat','#7a8a5a',5,0,{icon:{shape:'meat',cols:tri('#7a8a5a'),pal:{w:'#c8c0a8'}}});
// ---- farming & cooking ----
const SEED=(k,n,crop,c)=>I(k,{n,type:'seed',crop,stack:999,icon:{shape:'seeds',cols:tri(c)}});
SEED('wheat_seeds','Wheat Seeds','wheat','#c8b060');SEED('hemp_seeds','Hemp Seeds','hemp','#8a7a4a');SEED('onion_seeds','Onion Seeds','onion','#6a4a7a');SEED('carrot_seeds','Carrot Seeds','carrot','#d0a060');
F('wheat','Wheat','wheat','#e0b84a',2,0,{stack:999,icon:{shape:'wheat',cols:tri('#e0b84a'),pal:{w:'#b89040'}}});
F('onion','Onion','onion','#a066c8',3,0,{stack:999});F('dried_seaweed','Dried Seaweed','kelp',['#4a5a2a','#34421c','#6a7a3a'],5,0,{stack:999});
M('hemp','Hemp','hempleaf',['#5aa83a','#3e7a2a','#8ac85a']);M('cloth','Cloth','cloth','#d8c8a0');I('skystone_key',{n:'Skystone Key',type:'key',stack:1,icon:{shape:'skykey',cols:['#b4c2e0','#7e8eb0','#e4ecfa'],pal:{f:'#ffe070'}}});I('canoe',{n:'Canoe',type:'canoe',stack:1,icon:{shape:'canoe',cols:['#8a5a30','#5e3a1c','#b07a48'],pal:{w:'#c8a46a'}}});I('jar',{n:'Jar',type:'jar',stack:16,icon:{shape:'jar',cols:['#cfe4ee','#8aa8b8','#ffffff'],pal:{w:'#8a5a30'}}});M('sea_shell','Sea Shell','shell',['#f0d0c0','#c89888','#fff0e8']);M('seaweed','Seaweed','kelp',['#6a8a32','#4a6224','#8aaa46']);
I('backpack',{n:'Backpack',type:'equip',stack:1,icon:{shape:'backpack',cols:['#8a5a30','#5e3c1e','#a8743e']}});
I('parachute',{n:'Parachute',type:'equip',stack:1,icon:{shape:'chute',cols:['#d8483a','#8a2a20','#f0ece0']}});
I('bandage',{n:'Bandage',type:'bandage',heal:12,stack:4,icon:{shape:'bandage',cols:['#ece6d6','#b8ae96','#ffffff'],pal:{r:'#c84a3a'}}});F('carrot','Carrot','carrot','#f08a2a',4,1,{stack:999});
F('raw_rabbit','Raw Rabbit','drumstick','#e08a8a',6,0,{icon:{shape:'drumstick',cols:tri('#e08a8a'),pal:{w:'#efe6d6'}}});
F('cooked_rabbit','Cooked Rabbit','drumstick','#a86a3a',25,6,{icon:{shape:'drumstick',cols:tri('#a86a3a'),pal:{w:'#efe6d6'}}});
M('flour','Flour','pile',['#f2eee4','#c8c2b4','#ffffff']);
F('dough','Dough','lump','#e8d6a8',4,0);
F('bread','Bread','bread','#c88a40',20,4,{icon:{shape:'bread',cols:['#c88a40','#8a5a24','#e8b870']}});
I('wooden_bowl',{n:'Wooden Bowl',type:'mat',stack:99,icon:{shape:'bowl',cols:tri('#a0703e'),pal:{s:'#3a2414'}}});
F('onion_soup','Onion Soup','bowl','#a0703e',45,6,{bowl:1,nourish:10800,icon:{shape:'bowl',cols:tri('#a0703e'),pal:{s:'#d8b060'}}});
F('rabbit_stew','Rabbit Stew','bowl','#a0703e',62,10,{bowl:1,nourish:21600,icon:{shape:'bowl',cols:tri('#a0703e'),pal:{s:'#a8582a'}}});
F('hearty_meal','Hearty Meal','bowl','#7a4e2a',100,20,{bowl:1,nourish:36000,icon:{shape:'bowl',cols:tri('#7a4e2a'),pal:{s:'#8a3a1a'}}});
// lead-tainted versions: same food, poisons for 15 seconds
for(const k of['dough','bread','onion_soup','rabbit_stew','hearty_meal']){const o=IT[k];I(k+'_tainted',Object.assign({},o,{poison:900,tainted:1}))}
I('SALTWATER',{n:'Salt Water Bucket',type:'virtual',icon:{shape:'bucket',cols:tri('#a8aeb6'),pal:{s:'#4a9ac0'}}});
I('WATER',{n:'Water Bucket',type:'virtual',icon:{shape:'bucket',cols:tri('#a8aeb6'),pal:{s:'#3a7ad8'}}});
F('prickly_pear','Prickly Pear','apple','#d0407a',6,2,{icon:{shape:'apple',cols:['#d0407a','#9a2a56','#f080a8'],pal:{g:'#4a9a3a'}}});
F('dates','Dates','berry','#8a4a22',5,1,{stack:999,icon:{shape:'berry',cols:['#8a4a22','#5e3014','#b06a3a']}});
M('aloe','Aloe','fiber',['#7ab88a','#4e8a5e','#a8dcb4']);
M('salt','Salt','pile',['#f4f2ee','#c8c4bc','#ffffff']);
I('amber',{n:'Amber',type:'mat',stack:999,icon:{shape:'gem',cols:['#e8902a','#a85a10','#ffd070']}});
F('jerky','Jerky','jstrip','#7a3e22',48,10,{icon:{shape:'jstrip',cols:tri('#7a3e22'),pal:{}}});
F('goat_jerky','Goat Jerky','jcross','#6e3a20',52,10,{icon:{shape:'jcross',cols:tri('#6e3a20'),pal:{}}});
F('rabbit_jerky','Rabbit Jerky','jcurl','#86482a',38,8,{icon:{shape:'jcurl',cols:tri('#86482a'),pal:{}}});
F('buffalo_meat','Raw Buffalo','steak','#c05a5a',10,0,{icon:{shape:'steak',cols:tri('#c05a5a'),pal:{w:'#efe6d6',f:'#f2dcd2'}}});
F('cooked_buffalo','Buffalo Steak','steak','#8a4a28',42,12,{icon:{shape:'steak',cols:tri('#8a4a28'),pal:{w:'#efe6d6',f:'#dcb478'}}});
F('buffalo_jerky','Buffalo Jerky','jbundle','#6a3420',56,12,{icon:{shape:'jbundle',cols:tri('#6a3420'),pal:{r:'#d8c8a8'}}});
F('alligator_meat','Raw Alligator','tailcut','#d89a8a',9,0,{icon:{shape:'tailcut',cols:tri('#d89a8a'),pal:{w:'#efe6d6',s:'#4e6e3c'}}});
F('cooked_alligator','Cooked Alligator','tailcut','#a8784a',36,10,{icon:{shape:'tailcut',cols:tri('#a8784a'),pal:{w:'#efe6d6',s:'#3e5a2e'}}});
F('alligator_jerky','Alligator Jerky','jwavy','#7e5232',50,10,{icon:{shape:'jwavy',cols:tri('#7e5232'),pal:{}}});
// ---- fishing ----
export const FISH={bluegill:['Bluegill','#5a8aa8','#e8b040','#3a5a78',10,6,.8,5],bass:['Bass','#5a7a3a','#d8d8a8','#3a5a2a',14,7,1.6,7],perch:['Perch','#b8a840','#f0e8c0','#3a5a2a',12,6,.9,5],gar:['Gar','#7a8a5a','#d8dcc0','#4a5a3a',22,5,2,7],
 trout:['Trout','#8a9a8a','#e8a8a0','#5a6a5a',14,6,1.4,6],crappie:['Crappie','#a8b0a8','#e8ece0','#3a4a3a',11,7,.9,5],piranha:['Piranha','#6a7480','#d84030','#3a4048',10,7,1.2,4],catfish:['Catfish','#6a5a4a','#c8b898','#3e3428',18,7,1.8,8],
 cod:['Cod','#a89a7a','#ece4d0','#6a5e48',16,7,1.6,7],seabass:['Sea Bass','#4a5a6a','#e0e4e8','#2e3a48',18,8,1.9,8],tuna:['Tuna','#2a3a5a','#c8d0d8','#e8c040',26,10,3,12],swordfish:['Swordfish','#3a4a6a','#d8dde4','#2a3448',32,9,3.6,14],
 nibbler:['Nibbler','#e8862a','#ffd890','#8a4416',8,5,.7,4],longeye:['Longeye','#c8743a','#ffe2b0','#6a3418',26,5,2.4,9],striker:['Striker','#a85a2a','#f0c080','#4e2812',22,11,3,11],flounder:['Flounder','#8a7a5a','#d8ccb0','#5a4e38',16,5,1.3,6],
 sardine:['Sardine','#6a8eb0','#e8eef4','#3e5e80',8,4,.5,3],mackerel:['Mackerel','#2e7a6a','#e0e8e0','#1a3a36',14,5,1.2,6],reef_wrasse:['Reef Wrasse','#2ab0c8','#f0d040','#d04a8a',10,6,.8,4],parrotfish:['Parrotfish','#3ac890','#f08ab0','#2a6a8a',16,8,1.5,7],
 lanternfish:['Lanternfish','#2a3a5a','#9ad8ff','#101828',9,4,.8,4],hatchetfish:['Hatchetfish','#a8b4c4','#e8f0ff','#4a5868',8,7,.7,4],anglerfish:['Anglerfish','#3a2e34','#6a5a60','#1a1418',18,12,2.4,9],small_fry:['Small Fry','#a8b8b0','#e0e8e0','#7a8a80',5,3,0,0]};
for(const k in FISH){const[n,a,b,c,w,h,str,food]=FISH[k];if(k!=='small_fry')F('raw_'+k,'Raw '+n,'fish',a,food,0,{stack:99,icon:{shape:'fish',cols:[a,c,b],pal:{w:'#ffffff'}}})}
// fillets: every fish cuts into its own fillets, more of them the bigger the fish
const FLESH={tuna:'#c84a4a',trout:'#f0a080',swordfish:'#e8b0a0',gar:'#e8d8c0',catfish:'#ecdcc8',piranha:'#e8a0a0'};
export const FILLETS={};for(const k in FISH){if(k==='small_fry')continue;const[n,a,b,c,w]=FISH[k],fl=FLESH[k]||'#f2e2d4',cnt=Math.max(1,Math.round((w-8)/4));FILLETS[k]=cnt;
 F(k+'_fillet',n+' Fillet','fillet',fl,Math.max(4,Math.round(FISH[k][7]*1.2)),0,{stack:99,icon:{shape:'fillet',cols:tri(fl),pal:{s:a,r:shade(fl,.82)}}});
 const ck=shade(k==='tuna'||k==='swordfish'?'#b07850':'#d8a060',1);F('cooked_'+k+'_fillet','Cooked '+n+' Fillet','fillet',ck,18,7,{stack:99,icon:{shape:'fillet',cols:tri(ck),pal:{s:shade(a,.7),r:shade(ck,.75)}}})}
F('cooked_fish','Cooked Fish','fish','#c8884a',24,8,{icon:{shape:'fish',cols:['#c8884a','#8a5a2a','#e8b070'],pal:{w:'#2a1a10'}}});
F('fish_jerky','Fish Jerky','fillet','#9a6a3a',34,8,{icon:{shape:'fillet',cols:['#9a6a3a','#6a4224','#c89060'],pal:{s:'#5a3a22',r:'#7a5030'}}});
I('swordfish_sword',{n:'Swordfish Sword',type:'mat',stack:10,icon:{shape:'bill',cols:['#c8ccd4','#8a909a','#5a6070']}});
I('fishing_rod',{n:'Fishing Pole',type:'tool',tool:'rod',dmg:2,stack:1,icon:{shape:'rod',cols:['#c8a46a','#8a6a3a','#e0c890'],pal:{s:'#e8e8e8'}}});
I('fishsword',{n:'Fishsword',type:'tool',tool:'sword',dmg:30,swing:16,reach:40,stack:1,tier:6,icon:{shape:'sword',cols:['#9aa8c0','#5a6880','#d8e0ec'],pal:{w:'#5a3a22'}}});
F('venison','Raw Venison','haunch','#b85048',10,0,{icon:{shape:'haunch',cols:tri('#b85048'),pal:{w:'#efe6d6'}}});
F('cooked_venison','Cooked Venison','haunch','#8a4a2a',38,10,{icon:{shape:'haunch',cols:tri('#8a4a2a'),pal:{w:'#efe6d6'}}});
F('raw_wolf','Raw Wolf Meat','ribs','#b8585e',10,0,{icon:{shape:'ribs',cols:tri('#b8585e'),pal:{w:'#efe6d6'}}});
F('cooked_wolf','Cooked Wolf Ribs','ribs','#8e5232',36,10,{icon:{shape:'ribs',cols:tri('#8e5232'),pal:{w:'#efe6d6'}}});
F('wolf_jerky','Wolf Jerky','jchunks','#6a3a26',50,10,{icon:{shape:'jchunks',cols:tri('#6a3a26')}});
F('raw_shark','Raw Shark Fillet','fillet','#e8a0a0',10,0,{icon:{shape:'fillet',cols:tri('#e8a0a0'),pal:{s:'#6a7a8a',r:'#c87878'}}});
F('cooked_shark','Shark Steak','fillet','#c89a6a',40,10,{icon:{shape:'fillet',cols:tri('#c89a6a'),pal:{s:'#4e5a66',r:'#9a6a40'}}});
F('shark_jerky','Shark Jerky','jfin','#8a6248',54,10,{icon:{shape:'jfin',cols:tri('#8a6248')}});
F('venison_jerky','Venison Jerky','jslab','#6e3822',52,10,{icon:{shape:'jslab',cols:tri('#6e3822'),pal:{}}});
I('antler',{n:'Antler',type:'mat',stack:99,icon:{shape:'antler',cols:['#d8c8a0','#a8946a','#efe4c8']}});
I('boomerang',{n:'Boomerang',type:'boomerang',dmg:9,stack:1,icon:{shape:'boomerang',cols:['#c8a46a','#8a6a3a','#e8d4a0'],pal:{s:'#c87838'}}});
I('buffalo_hide',{n:'Buffalo Hide',type:'mat',stack:99,icon:{shape:'hide',cols:['#6a4428','#4a2e18','#8a5c38']}});
for(const[k,n,sl,def,w,col,shape]of[['leather_cap','Leather Cap',0,1,.5,'#9a6a40','helmet'],['leather_tunic','Leather Tunic',1,2,.5,'#9a6a40','chestplate'],['leather_pants','Leather Pants',2,1,.5,'#9a6a40','leggings'],
 ['buffalo_hood','Buffalo Hood',0,2,.8,'#5e3e24','helmet'],['buffalo_cloak','Buffalo Cloak',1,3,.8,'#5e3e24','chestplate'],['buffalo_leggings','Buffalo Leggings',2,2,.8,'#5e3e24','leggings']])
 I(k,{n,type:'armor',slot:sl,def,warmth:w,stack:1,tier:0,col,icon:{shape,cols:tri(col)}});
// the desert: Nomad gear keeps you cooler (a full set means you never get past Hot), and waterskins carry water to drink
for(const[k,n,sl,def,shape]of[['nomad_turban','Nomad Turban',0,1,'turban'],['nomad_cloak','Nomad Cloak',1,2,'cloak'],['nomad_pants','Nomad Pants',2,1,'baggy']])
 I(k,{n,type:'armor',slot:sl,def,warmth:0,cool:1,stack:1,tier:0,col:'#e2d2a8',turban:sl===0,icon:{shape,cols:['#e2d2a8','#b8a478','#f4ead0'],pal:{r:'#b04a2a'}}});
I('waterskin',{n:'Waterskin',type:'waterskin',skin:5,stack:1,icon:{shape:'waterskin',cols:['#a8743e','#7a5028','#c8945a'],pal:{r:'#5a3a1e'}}});
I('large_waterskin',{n:'Large Waterskin',type:'waterskin',skin:7,stack:1,icon:{shape:'waterskin',cols:['#6a4428','#4a2e18','#8a5c38'],pal:{r:'#d8c8a0'}}});
I('fire_res_potion',{n:'Potion of Fire Resistance',type:'potion',heal:0,fireRes:7200,stack:30,icon:{shape:'potion',cols:tri('#f07a20')}});
I('healing_potion',{n:'Healing Potion',type:'potion',heal:70,stack:30,icon:{shape:'potion',cols:tri('#e0304a')}});
I('regen_potion',{n:'Potion of Regeneration',type:'potion',heal:8,regen:600,stack:30,icon:{shape:'potion',cols:tri('#e868a8')}});
I('forgotten_essence',{n:'Forgotten Essence',type:'essence',stack:99,icon:{shape:'orb',cols:['#c8c0e8','#6a5a9a','#ffffff'],pal:{r:'#e8323a'}}});
M('goat_horn','Goat Horn','horn','#b8a47a');
I('herders_horn',{n:"Herder's Horn",type:'horn',stack:1,icon:{shape:'horn',cols:['#c8b07a','#7a6440','#f0e0b0']}});
I('mini_bomb',{n:'Mini-Bomb',type:'throw',mini:1,stack:99,icon:{shape:'bomb',cols:['#3e3a34','#1e1c18','#6a645a'],pal:{f:'#ff9a2a'}}});
const GUNPAL={a:'#4a4e56',b:'#2a2c32',c:'#8a909a',w:'#8a5a30',W:'#5e3c1e',f:'#ff8a2a'};
I('blunderbuss',{n:'Blunderbuss',type:'gun',ammo:'round_shot',pel:5,dmg:9,spread:.2,spd:11,life:26,reload:110,delay:12,recoil:2.6,bonus:.6,boom:.55,hold:[3.5,8],stack:1,icon:{shape:'blunderbuss',cols:[GUNPAL.a,GUNPAL.b,GUNPAL.c],pal:GUNPAL}});
I('flintlock',{n:'Flintlock Pistol',type:'gun',ammo:'mini_ball',pel:1,dmg:34,spread:.015,spd:17,life:55,reload:85,delay:12,recoil:1.2,boom:1,hold:[3.5,9.5],stack:1,icon:{shape:'flintlock',cols:[GUNPAL.a,GUNPAL.b,GUNPAL.c],pal:GUNPAL}});
// admin-only: given with /give, never crafted or found. Chromatic, and far beyond anything else
const HYP=['#ff4a8a','#4a6aff','#ffe04a'],HYPAL={a:'#ff4a8a',b:'#4a6aff',c:'#ffe04a',w:'#3affc0',W:'#b04aff',f:'#ffffff'};
I('hyperbomb',{n:'Hyperbomb',type:'throw',hyper:1,chroma:1,rate:12,stack:1,icon:{shape:'bomb',cols:HYP}});
I('hyper_pickaxe',{n:'Hyper Pick',type:'tool',tool:'pick',p:98,spd:999,dmg:20,hyper:1,chroma:1,stack:1,icon:{shape:'pick',cols:HYP,pal:{w:'#3affc0'}}});
I('hyper_sword',{n:'Hyper Sword',type:'tool',tool:'sword',dmg:1e6,swing:12,reach:48,hyper:1,chroma:1,stack:1,icon:{shape:'sword',cols:HYP,pal:{w:'#3affc0'}}});
I('hyper_flintlock',{n:'Hyper Flintlock',type:'gun',hyper:1,chroma:1,rate:6,pel:1,dmg:34,spread:.02,spd:17,life:55,reload:0,delay:0,recoil:.15,boom:.5,hold:[3.5,9.5],stack:1,icon:{shape:'flintlock',cols:HYP,pal:HYPAL}});
I('hyper_blunderbuss',{n:'Hyper Blunder',type:'gun',hyper:1,chroma:1,rate:10,pel:5,dmg:9,spread:.2,spd:11,life:26,reload:0,delay:0,recoil:.3,bonus:.6,boom:.4,hold:[3.5,8],stack:1,icon:{shape:'blunderbuss',cols:HYP,pal:HYPAL}});
for(const[k,n,liq,s]of[['hyper_bucket','Hyper Bucket',0,'#26222a'],['hyper_bucket_water','Hyper Bucket of Water','water','#3a7ad8'],['hyper_bucket_lava','Hyper Bucket of Lava','lava','#ff6a1a']])I(k,{n,type:'hyperbucket',liq,hyper:1,chroma:1,stack:1,icon:{shape:'bucket',cols:HYP,pal:{s}}});
I('matchlock',{n:'Matchlock Rifle',type:'gun',ammo:'mini_ball',pel:1,pierce:2,dmg:46,spread:.006,spd:24,life:65,reload:135,delay:0,recoil:1.8,boom:1.4,ranged:1,hold:[4,8],stack:1,icon:{shape:'matchlock',cols:[GUNPAL.a,GUNPAL.b,GUNPAL.c],pal:GUNPAL}});
I('bomb',{n:'Bomb',type:'throw',stack:99,icon:{shape:'bomb',cols:tri('#2e2e36')}});
I('flint_arrow',{n:'Flint Arrow',type:'ammo',dmg:6,stack:999,icon:{shape:'arrow',cols:tri('#6a6a72')}});
I('wooden_hammer',{n:'Wooden Hammer',type:'tool',tool:'hammer',spd:1.2,dmg:4,stack:1,icon:{shape:'hammer',cols:tri('#b0804a')}});
for(const[k,n,dmg,cd,vel,c]of[['wooden_bow','Wooden Bow',8,26,8.5,'#b0804a'],['iron_bow','Iron Bow',15,22,10.5,'#a8aeb6'],['mythril_bow','Mythril Bow',26,17,12.5,'#3ccf9e'],['celestial_bow','Celestial Bow',40,12,15,'#ffe070']])
 I(k,{n,type:'tool',tool:'bow',dmg,cd,vel,stack:1,icon:{shape:'bow',cols:tri(c),pal:{s:'#f0f0f0'}}});

// tool tiers
export const TIERS=[
 {k:'wooden',n:'Wooden',p:1,spd:1,dmg:6,bar:'planks',st:'workbench',c:'#b0804a'},
 {k:'stone',n:'Stone',p:2,spd:1.25,dmg:8,bar:'cobblestone',st:'workbench',c:'#8a8d91'},
 {k:'copper',n:'Copper',p:3,spd:1.5,dmg:10,def:2,bar:'copper_ingot',st:'anvil',c:'#d27d46'},
 {k:'bronze',n:'Bronze',p:4,spd:1.75,dmg:12,def:3,bar:'bronze_ingot',st:'anvil',c:'#c8903e'},
 {k:'iron',n:'Iron',p:5,spd:2,dmg:14,def:4,bar:'iron_ingot',st:'anvil',c:'#a8aeb6'},
 {k:'gold',n:'Gold',p:5,spd:2.6,dmg:15,def:5,bar:'gold_ingot',st:'anvil',gem:'topaz',c:'#f0c840'},
 {k:'steel',n:'Steel',p:6,spd:2.3,dmg:18,def:6,bar:'steel_ingot',st:'forge',c:'#7a8696'},
 {k:'cobalt',n:'Cobalt',p:7,spd:2.8,dmg:21,def:7,bar:'cobalt_ingot',st:'forge',gem:'emerald',c:'#2f6fd0'},
 {k:'mythril',n:'Mythril',p:8,spd:3.2,dmg:25,def:9,bar:'mythril_ingot',st:'forge',gem:'sapphire',c:'#3ccf9e'},
 {k:'adamant',n:'Adamant',p:9,spd:3.6,dmg:30,def:11,bar:'adamant_ingot',st:'forge',gem:'ruby',c:'#d02c4e'},
 {k:'celestium',n:'Celestium',p:10,spd:4.3,dmg:36,def:13,bar:'celestium_ingot',st:'star_altar',gem:'diamond',c:'#ffe070'},
 {k:'infernite',n:'Infernite',p:11,spd:5,dmg:44,def:16,bar:'infernite_ingot',st:'star_altar',gem:'ember',c:'#ff6a1a'}];
TIERS.forEach((t,i)=>{const cols=tri(t.c),pal={w:'#8a5a30'};
 I(t.k+'_pickaxe',{n:t.n+' Pickaxe',type:'tool',tool:'pick',p:t.p,spd:t.spd,dmg:Math.round(t.dmg*.55),stack:1,tier:i,icon:{shape:'pick',cols,pal}});
 I(t.k+'_axe',{n:t.n+' Axe',type:'tool',tool:'axe',spd:t.spd*1.1,dmg:Math.round(t.dmg*.75),stack:1,tier:i,icon:{shape:'axe',cols,pal}});
 I(t.k+'_hoe',{n:t.n+' Hoe',type:'tool',tool:'hoe',spd:t.spd,dmg:Math.round(t.dmg*.4),stack:1,tier:i,icon:{shape:'hoe',cols,pal}});
 I(t.k+'_sword',{n:t.n+' Sword',type:'tool',tool:'sword',dmg:t.dmg,swing:Math.max(12,24-i),reach:30+i*1.5,stack:1,tier:i,icon:{shape:'sword',cols,pal:{w:'#5a3a22'}}});
 if(t.def){
  I(t.k+'_helmet',{n:t.n+' Helmet',type:'armor',slot:0,def:Math.max(1,Math.round(t.def*.8)),stack:1,tier:i,col:t.c,icon:{shape:'helmet',cols}});
  I(t.k+'_chestplate',{n:t.n+' Chestplate',type:'armor',slot:1,def:Math.round(t.def*1.3),stack:1,tier:i,col:t.c,icon:{shape:'chestplate',cols}});
  I(t.k+'_leggings',{n:t.n+' Leggings',type:'armor',slot:2,def:Math.round(t.def),stack:1,tier:i,col:t.c,icon:{shape:'leggings',cols}});}});
// shields, iron and up: worn in the equipment slot, raised with right click while holding a tool
const SHIELD_BLOCK={iron:.45,gold:.5,steel:.55,cobalt:.6,mythril:.67,adamant:.74,celestium:.82,infernite:.9};
TIERS.forEach((t,i)=>{if(!SHIELD_BLOCK[t.k])return;I(t.k+'_shield',{n:t.n+' Shield',type:'equip',shield:1,block:SHIELD_BLOCK[t.k],stack:1,tier:i,col:t.c,icon:{shape:'shield',cols:tri(t.c),pal:{w:'#6a4a2a'}}})});
export const HAND={tool:'hand',p:0,spd:.5,dmg:3};
export const BUCKETS=[['wooden','Wooden','#b0804a','planks','workbench'],['lead','Lead','#68727f','lead_ingot','anvil'],...TIERS.filter(t=>t.def).map(t=>[t.k,t.n,t.c,t.bar,t.st])];
I('flint_and_steel',{n:'Flint and Steel',type:'igniter',stack:1,icon:{shape:'flintsteel',cols:['#9aa0a8','#5a5e66','#d8dce2'],pal:{f:'#4a4a52',F:'#7a7a84'}}});
I('saddle',{n:'Saddle',type:'saddle',stack:1,icon:{shape:'saddle',cols:['#9a6234','#5e3a1c','#c8955a'],pal:{w:'#a8aeb6'}}});
for(const[k,n,c]of BUCKETS){I(k+'_bucket_milk',{n:n+' Bucket of Milk',type:'milk',mat:k,stack:1,icon:{shape:'bucket',cols:tri(c),pal:{s:'#f4f2ec'}}});I(k+'_bucket',{n:n+' Bucket',type:'bucket',mat:k,stack:16,icon:{shape:'bucket',cols:tri(c),pal:{s:'#26222a'}}});I(k+'_bucket_water',{n:n+' Bucket of Water',type:'bucket',mat:k,water:1,stack:1,icon:{shape:'bucket',cols:tri(c),pal:{s:'#3a7ad8'}}});I(k+'_bucket_salt',{n:n+' Bucket of Salt Water',type:'bucket',mat:k,water:1,salt:1,stack:1,icon:{shape:'bucket',cols:tri(c),pal:{s:'#4a9ac0'}}});I(k+'_bucket_ice',{n:n+' Ice Bucket',type:'bucket',mat:k,ice:1,stack:1,icon:{shape:'bucket',cols:tri(c),pal:{s:'#d4ecfa'}}})}

// ---------------- RECIPES ----------------
export const STATIONS=['workbench','furnace','anvil','forge','star_altar','shipwright_table','engineering_table'];
export const R=[];
const rc=(out,n,inp,st='none')=>R.push({out,n,inp,st});
rc('campfire',1,{LOGS:3,coal:2});rc('campfire',1,{LOGS:3,charcoal:2});rc('campfire',1,{LOGS:3,gel:5});rc('flint_and_steel',1,{flint:1,iron_ingot:1});rc('saddle',1,{leather:4,rope:2,copper_ingot:2,iron_ingot:1},'anvil');rc('planks',4,{oak_log:1});rc('mangrove_planks',4,{mangrove_log:1});rc('charcoal',1,{mangrove_log:1},'furnace');for(const w of['birch','pine','palm','jungle'])rc(w+'_planks',4,{[w+'_log']:1});rc('fence',3,{oak_planks:4,stick:2},'workbench');
rc('stick',4,{planks:2});rc('workbench',1,{planks:10});
rc('blue_torch',2,{stick:1,blue_gel:1});rc('flame_torch',2,{stick:1,flame_gel:1});rc('torch',4,{stick:1,coal:1});rc('torch',4,{stick:1,charcoal:1});rc('torch',2,{stick:1,gel:1});
rc('wooden_hammer',1,{planks:8},'workbench');
rc('platform',2,{oak_planks:1},'workbench');rc('chest',1,{planks:8},'workbench');rc('door',1,{oak_planks:6},'workbench');
for(const[w]of WOODS2){const P=w+'_planks';rc(P,4,{[w+'_log']:1});rc('charcoal',1,{[w+'_log']:1},'furnace');rc(w+'_door',1,{[P]:6},'workbench');rc(w+'_fence',3,{[P]:4,stick:2},'workbench');rc(w+'_platform',2,{[P]:1},'workbench');rc(w+'_wood_wall',4,{[P]:1},'workbench');rc(w+'_dock',4,{[P]:3,stick:2},'workbench')}
rc('bed',1,{planks:10,leather:3},'workbench');rc('wood_wall',4,{oak_planks:1},'workbench');for(const[w]of WOODS){const P=w+'_planks';rc(w+'_door',1,{[P]:6},'workbench');rc(w+'_fence',3,{[P]:4,stick:2},'workbench');rc(w+'_platform',2,{[P]:1},'workbench');rc(w+'_wood_wall',4,{[P]:1},'workbench')}
rc('rope',4,{plant_fiber:3},'none');rc('rope',8,{cloth:1},'none');rc('cloth',1,{hemp:3},'workbench');rc('bandage',2,{cloth:1,aloe:1},'workbench');rc('backpack',1,{leather:6,rope:4,cloth:4,copper_ingot:3,iron_ingot:2},'workbench');rc('parachute',1,{leather:3,cloth:10,rope:8,steel_ingot:2},'workbench');rc('dried_seaweed',3,{seaweed:3,salt:1},'prep_table');rc('limestone_bricks',4,{limestone:4},'workbench');rc('skystone_bricks',4,{skystone:4},'workbench');rc('jar',2,{glass:2,planks:1},'workbench');rc('canoe',1,{planks:10,stick:4,leather:2,copper_ingot:2,rope:3},'workbench');rc('dock',4,{oak_planks:3,stick:2},'workbench');for(const[w]of WOODS)rc(w+'_dock',4,{[w+'_planks']:3,stick:2},'workbench');for(const t of TIERS)if(IT[t.k+'_shield'])rc(t.k+'_shield',1,{[t.bar]:6,leather:2},t.st);rc('carved_skystone',2,{skystone_bricks:2},'workbench');rc('skystone_brick_wall',4,{skystone_bricks:1},'workbench');rc('silver_brazier',1,{silver_ingot:3,blue_gel:2},'anvil');
rc('furnace',1,{cobblestone:20,torch:2},'workbench');
rc('anvil',1,{copper_ingot:8,cobblestone:6},'workbench');
rc('stone_bricks',4,{cobblestone:4},'workbench');rc('stone_brick_wall',4,{stone_bricks:1},'workbench');
rc('sandstone_bricks',4,{sandstone:4},'workbench');rc('slate_bricks',4,{slate:4},'workbench');rc('marble_bricks',4,{marble:4},'workbench');
rc('brick_wall',4,{bricks:1},'workbench');rc('glass_wall',4,{glass:1},'workbench');
rc('wooden_bow',1,{planks:10,plant_fiber:6},'workbench');
rc('flint_arrow',10,{flint:1,stick:2},'workbench');
rc('black_powder',2,{sulfur:1,charcoal:2},'workbench');rc('mini_bomb',2,{black_powder:5,iron_ingot:2},'workbench');rc('bomb',3,{black_powder:2,plant_fiber:1},'workbench');
rc('healing_potion',1,{glass:1,glowshroom:1,gel:2},'workbench');rc('prep_table',1,{planks:8},'workbench');rc('wooden_bowl',1,{planks:3});
for(const[k,n,c,bar,st]of BUCKETS)rc(k+'_bucket',1,{[bar]:3},st);
rc('salt',3,{SALTWATER:1},'furnace');
// an ice bucket thaws back into a bucket of water at a furnace
for(const[k]of BUCKETS)rc(k+'_bucket_water',1,{[k+'_bucket_ice']:1},'furnace');rc('flour',1,{wheat:3},'prep_table');rc('dough',1,{flour:1,WATER:1});rc('bread',2,{dough:1},'furnace');rc('bread_tainted',2,{dough_tainted:1},'furnace');
rc('onion_soup',1,{wooden_bowl:1,onion:3,WATER:1},'prep_table');
rc('rabbit_stew',1,{wooden_bowl:1,carrot:3,WATER:1,cooked_rabbit:1},'prep_table');
rc('hearty_meal',1,{cooked_goat:1,cooked_rabbit:1,carrot:1,onion:1,wooden_bowl:1,WATER:1},'prep_table');
rc('cooked_rabbit',1,{raw_rabbit:1},'furnace');
rc('leather_cap',1,{leather:4,rope:2},'workbench');rc('leather_tunic',1,{leather:7,rope:3},'workbench');rc('leather_pants',1,{leather:5,rope:2},'workbench');
rc('buffalo_hood',1,{buffalo_hide:3,leather:2,rope:2},'workbench');rc('buffalo_cloak',1,{buffalo_hide:5,leather:3,rope:3},'workbench');rc('nomad_turban',1,{cloth:4,rope:1,plant_fiber:4},'workbench');rc('nomad_cloak',1,{cloth:6,rope:2,plant_fiber:6},'workbench');rc('nomad_pants',1,{cloth:5,rope:2,plant_fiber:5},'workbench');rc('waterskin',1,{leather:3,rope:2},'workbench');rc('large_waterskin',1,{buffalo_hide:2,rope:2,cloth:2},'workbench');rc('packed_ice',1,{ice:4},'workbench');rc('buffalo_leggings',1,{buffalo_hide:4,leather:2,rope:2},'workbench');
rc('salt',2,{saltpeter:1},'workbench');rc('cooked_venison',1,{venison:1},'furnace');rc('venison_jerky',1,{venison:1,salt:1},'prep_table');rc('cooked_wolf',1,{raw_wolf:1},'furnace');rc('wolf_jerky',1,{raw_wolf:1,salt:1},'prep_table');rc('cooked_shark',1,{raw_shark:1},'furnace');rc('shark_jerky',1,{raw_shark:1,salt:1},'prep_table');rc('boomerang',1,{antler:2,copper_ingot:2,rope:2,planks:2},'workbench');rc('fishing_rod',1,{planks:3,rope:3,copper_ingot:1,iron_ingot:1,feather:1},'workbench');rc('grappler',1,{trap_jaw_vine:2,stick:3,string:4,iron_ingot:2},'workbench');rc('bio_oil',1,{glow_pod:3,jar:1},'workbench');rc('bio_oil',1,{giant_kelp_seed:2,jar:1},'workbench');rc('cooked_crab',1,{crab_meat:1},'furnace');F('cooked_sardine','Cooked Sardine','fish',['#c8884a','#8a5a2a','#e8b070'],10,4,{icon:{shape:'fish',cols:['#b89060','#7a5a30','#e0c080'],pal:{w:'#2a1a10'}}});F('dried_sardine','Dried Sardine','fish',['#a89068','#6e5838','#d0bc90'],14,3,{icon:{shape:'fish',cols:['#a89068','#6e5838','#d0bc90'],pal:{w:'#3a2a18'}}});rc('cooked_sardine',1,{raw_sardine:1},'furnace');rc('dried_sardine',2,{raw_sardine:2,salt:1},'prep_table');if(IT.weathered_planks)IT.weathered_planks.plank=1;rc('molotov',1,{bio_oil:1,cloth:1});rc('fishsword',1,{planks:2,rope:2,iron_ingot:3,swordfish_sword:1},'anvil');
for(const k in FISH){if(k==='small_fry')continue;rc('cooked_'+k+'_fillet',1,{[k+'_fillet']:1},'furnace');rc('fish_jerky',1,{[k+'_fillet']:1,salt:1},'prep_table');rc('cooked_fish',FISH[k][4]>=24?2:1,{['raw_'+k]:1},'furnace');rc('fish_jerky',1,{['raw_'+k]:1,salt:1},'prep_table')}rc('cooked_buffalo',1,{buffalo_meat:1},'furnace');rc('buffalo_jerky',1,{buffalo_meat:1,salt:1},'prep_table');rc('cooked_alligator',1,{alligator_meat:1},'furnace');rc('alligator_jerky',1,{alligator_meat:1,salt:1},'prep_table');rc('jerky',1,{raw_meat:1,salt:1},'prep_table');rc('goat_jerky',1,{goat_meat:1,salt:1},'prep_table');rc('rabbit_jerky',1,{raw_rabbit:1,salt:1},'prep_table');
rc('fire_res_potion',1,{glass:1,aloe:2,sulfur:1},'workbench');rc('adobe_bricks',4,{sand:2,clay:1,wheat:1},'workbench');rc('adobe_wall',4,{adobe_bricks:1},'workbench');
rc('regen_potion',1,{glass:1,mushroom:1,blue_gel:2},'workbench');
rc('crystal_lamp',1,{amethyst:2,glass:1},'workbench');
rc('pearl_charm',1,{pearl:4,gold_ingot:2,string:1},'engineering_table');
rc('engineering_table',1,{iron_ingot:8,steel_ingot:3,cloth:4,glass:4},'workbench');
DIVE.forEach((t,ti)=>{const cols=[t.c,shade(t.c,.7),'#cfe8f4'];
 I(t.k+'_dive_helmet',{n:t.n+' Dive Helmet',type:'armor',slot:0,def:ti+1,stack:1,tier:ti,col:t.c,dive:{t:ti,air:t.air,depth:t.depth},icon:{shape:'helmet',cols}});
 I(t.k+'_dive_suit',{n:t.n+' Dive Suit',type:'armor',slot:1,def:ti+2,stack:1,tier:ti,col:'#8a7a5a',dive:{t:ti,depth:t.depth},icon:{shape:'chestplate',cols:['#8a7a5a','#5e5238',t.c]}});
 I(t.k+'_dive_leggings',{n:t.n+' Dive Leggings',type:'armor',slot:2,def:ti+1,stack:1,tier:ti,col:'#8a7a5a',dive:{t:ti,depth:t.depth},icon:{shape:'leggings',cols:['#8a7a5a','#5e5238',t.c]}});
 rc(t.k+'_dive_helmet',1,{[t.m]:6,glass:3,rope:2},'engineering_table');rc(t.k+'_dive_suit',1,{[t.m]:5,cloth:8,rope:4},'engineering_table');rc(t.k+'_dive_leggings',1,{[t.m]:4,cloth:5,rope:2},'engineering_table')});
I('dive_light',{n:'Dive Light',type:'mat',stack:1,offhand:1,icon:{shape:'orb',cols:['#ffe680','#c8a030','#ffffff']}});
I('flare',{n:'Flare',type:'flare',stack:30,icon:{shape:'stick',cols:['#e83a2a','#a01a10','#ffb080']}});
I('dive_weight',{n:'Dive Weight',type:'mat',stack:1,offhand:1,icon:{shape:'lump',cols:['#5a5e66','#3a3e44','#8a8e96']}});rc('dive_weight',1,{lead_ingot:6,rope:1},'engineering_table');
I('compass',{n:'Compass',type:'mat',stack:1,icon:{shape:'orb',cols:['#e8c050','#a07a20','#f4f0e0']}});
rc('dive_light',1,{iron_ingot:2,glass:1,bio_oil:1},'engineering_table');rc('flare',4,{black_powder:1,cloth:1,bio_oil:1},'engineering_table');rc('compass',1,{gold_ingot:2,iron_ingot:1,glass:1},'engineering_table');
rc('air_pump',1,{iron_ingot:6,steel_ingot:2,leather:2},'engineering_table');rc('air_hose',8,{leather:2,rope:2,iron_ingot:1},'engineering_table');rc('beacon',1,{iron_ingot:2,glass:2,bio_oil:2},'engineering_table');
rc('shipwright_table',1,{planks:10,iron_ingot:2,gold_ingot:1},'workbench');
rc('shipwright_hammer',1,{iron_ingot:3,stick:2},'shipwright_table');rc('nails',8,{iron_ingot:1},'shipwright_table');rc('chain',2,{iron_ingot:1},'shipwright_table');
rc('sail_block',2,{cloth:3,rope:1},'shipwright_table');rc('plate_hull',4,{iron_ingot:1,planks:2,nails:2},'shipwright_table');rc('treated_planks',4,{planks:4,bio_oil:1},'shipwright_table');
rc('cargo_hold',1,{planks:4,nails:2,chest:1},'shipwright_table');rc('mast',2,{oak_log:1,rope:1},'shipwright_table');for(const w of WOODS.concat(WOODS2))if(IT[w[0]+'_log'])rc('mast_'+w[0],2,{[w[0]+'_log']:1,rope:1},'shipwright_table');rc('lantern_mount',1,{iron_ingot:1,chain:1},'shipwright_table');
rc('helm_wheel',1,{stick:4,rope:1,planks:2},'shipwright_table');rc('helm_stand',1,{LOGS:1,planks:2},'shipwright_table');rc('helm',1,{helm_wheel:1,helm_stand:1},'shipwright_table');
rc('anchor',1,{iron_ingot:8,chain:6},'shipwright_table');rc('capstan',1,{planks:4,iron_ingot:2,rope:2},'shipwright_table');rc('moth_lamp',1,{moth_dust:3,glass:1},'workbench');
rc('herders_horn',1,{goat_horn:1,leather:1},'workbench');
// smelting
rc('glass',1,{sand:2},'furnace');rc('bricks',1,{clay:2},'furnace');rc('cooked_meat',1,{raw_meat:1},'furnace');rc('cooked_goat',1,{goat_meat:1},'furnace');
for(const l of['oak_log','birch_log','pine_log','palm_log','jungle_log','date_palm_log'])rc('charcoal',1,{[l]:1},'furnace');rc('palm_planks',4,{date_palm_log:1});
for(const m of['copper','tin','lead','iron','silver','gold'])rc(m+'_ingot',1,{['raw_'+m]:3},'furnace');
// ore blocks picked up before raw ore existed still smelt
for(const m of['copper','tin','lead','iron','silver','gold'])rc(m+'_ingot',1,{[m+'_ore']:3},'furnace');
for(const[m]of RAWS){rc('raw_'+m+'_block',1,{['raw_'+m]:9});rc('raw_'+m,9,{['raw_'+m+'_block']:1})}
rc('bronze_ingot',3,{copper_ingot:2,tin_ingot:1},'furnace');rc('steel_ingot',1,{iron_ingot:2,coal:2},'furnace');rc('steel_ingot',1,{iron_ingot:2,charcoal:3},'furnace');
rc('cobalt_ingot',1,{raw_cobalt:4},'forge');rc('mythril_ingot',1,{raw_mythril:4},'forge');rc('adamant_ingot',1,{raw_adamant:5},'forge');
rc('celestium_ingot',1,{raw_celestium:5,feather:1},'forge');rc('infernite_ingot',1,{raw_infernite:5,ember:2},'forge');
rc('cobalt_ingot',1,{cobalt_ore:4},'forge');rc('mythril_ingot',1,{mythril_ore:4},'forge');rc('adamant_ingot',1,{adamant_ore:5},'forge');
rc('celestium_ingot',1,{celestium_ore:5,feather:1},'forge');rc('infernite_ingot',1,{infernite_ore:5,ember:2},'forge');
rc('lantern',1,{iron_ingot:2,torch:1},'anvil');rc('round_shot',5,{lead_ingot:1},'anvil');rc('mini_ball',3,{lead_ingot:1},'anvil');
rc('blunderbuss',1,{planks:10,rope:3,iron_ingot:6},'anvil');rc('flintlock',1,{planks:6,iron_ingot:4,flint:1,rope:2},'anvil');rc('matchlock',1,{planks:12,rope:3,copper_ingot:4,steel_ingot:4},'anvil');rc('gold_block',1,{gold_ingot:4},'anvil');rc('iron_bow',1,{iron_ingot:8,string:4},'anvil');
rc('forge',1,{steel_ingot:8,cobblestone:20,coal:10},'anvil');
rc('obsidian_bricks',4,{obsidian:4},'forge');rc('mythril_bow',1,{mythril_ingot:10,string:6},'forge');
rc('star_altar',1,{adamant_ingot:10,diamond:3,obsidian:10,luminite:5},'forge');
rc('celestial_bow',1,{celestium_ingot:12,feather:6},'star_altar');
TIERS.forEach(t=>{const bar=t.bar,g=t.gem;const add=(o,n)=>{if(g)o[g]=n;return o};
 if(t.k==='wooden'){rc('wooden_hoe',1,{planks:6},'workbench');rc('wooden_pickaxe',1,{planks:12},'workbench');rc('wooden_axe',1,{planks:10},'workbench');rc('wooden_sword',1,{planks:8},'workbench');return}
 rc(t.k+'_hoe',1,t.k==='stone'?{cobblestone:4,stick:2}:{[bar]:4,stick:2},t.st);rc(t.k+'_pickaxe',1,add({[bar]:12,stick:4},1),t.st);rc(t.k+'_axe',1,add({[bar]:10,stick:3},1),t.st);rc(t.k+'_sword',1,add({[bar]:9,stick:1},2),t.st);
 if(t.def){rc(t.k+'_helmet',1,add({[bar]:12},1),t.st);rc(t.k+'_chestplate',1,add({[bar]:20},2),t.st);rc(t.k+'_leggings',1,add({[bar]:16},1),t.st)}});

// ---------------- MOBS ----------------
export const MOB={
 slime:{n:'Slime',hp:22,dmg:8,def:0,w:16,h:12,ai:'hop',spd:2.2,drops:[['gel',1,3,1]],col:'#5ad65a'},
 zombie:{n:'Zombie',hp:50,dmg:14,def:2,w:12,h:38,ai:'walk',spd:.85,drops:[['flesh',1,2,.8],['leather',1,1,.15]]},
 frostbitten:{n:'Frostbitten',hp:90,dmg:16,def:4,w:12,h:38,ai:'walk',spd:.55,drops:[['flesh',1,2,.8],['leather',1,1,.2],['ice',1,2,.3]]},
 stranded:{n:'Stranded',hp:30,dmg:11,def:1,w:12,h:38,ai:'walk',spd:1.3,drops:[['flesh',1,2,.7],['cloth',1,1,.25]]},
 rabbit:{animal:1,n:'Rabbit',hp:8,dmg:0,w:10,h:10,ai:'critter',spd:1.8,passive:1,prey:1,drops:[['raw_rabbit',1,1,1],['leather',1,1,.35]]},
 bat:{animal:1,n:'Cave Bat',hp:16,dmg:10,w:14,h:10,ai:'fly',spd:2.1,drops:[['leather',1,1,.3]]},
 skeleton:{n:'Skeleton',hp:80,dmg:22,def:6,w:12,h:38,ai:'walk',spd:1.1,drops:[['bone',1,3,1],['flint_arrow',3,8,.3]]},
 spider:{animal:1,n:'Cave Spider',hp:110,dmg:26,def:6,w:22,h:12,ai:'climb',spd:1.9,drops:[['string',1,3,1]]},
 scorpion:{animal:1,n:'Scorpion',hp:55,dmg:18,def:4,w:20,h:12,ai:'scorp',spd:.85,drops:[['leather',1,1,.4]]},
 wolf:{animal:1,n:'Wolf',hp:80,dmg:22,def:4,w:28,h:19,ai:'walk',spd:2.1,drops:[['raw_wolf',1,2,1],['leather',1,2,.6]]},
 sentinel:{n:'Sentinel',hp:90,dmg:24,def:6,w:20,h:22,ai:'flyshoot',spd:1.6,shot:'skybolt',drops:[['feather',1,3,1],['cloud',1,3,.5]]},
 fairy:{n:'Fairy',passive:1,animal:1,hp:4,w:8,h:8,ai:'fairy',spd:.9,drops:[]},
 golem:{n:'Skystone Golem',hp:240,dmg:26,def:10,w:22,h:34,ai:'golem',spd:.8,drops:[['skystone_bricks',2,5,1],['celestium_ingot',1,1,.06]]},
 wraith:{n:'Abyss Wraith',hp:200,dmg:40,def:12,w:16,h:30,ai:'ghost',spd:1.4,drops:[['luminite',1,2,.5],['healing_potion',1,1,.12]]},
 imp:{n:'Fire Imp',hp:180,dmg:38,def:14,w:16,h:20,ai:'flyshoot',spd:1.6,shot:'fireball',drops:[['ember',1,3,1]]},
 lava_slime:{n:'Lava Slime',hp:130,dmg:34,def:10,w:16,h:12,ai:'hop',spd:2.6,col:'#ff7a2a',glow:1,drops:[['ember',1,1,.5],['gel',1,3,1]]},
 missing:{n:'The Missing',hp:160,dmg:32,def:6,w:10,h:46,ai:'missing',spd:.55,chase:3.05,col:'#e8e4dc',drops:[['forgotten_essence',1,1,.35],['bone',1,2,.5]]},
 goat:{animal:1,n:'Mountain Goat',hp:40,dmg:9,def:2,w:22,h:18,ai:'goat',spd:1.3,passive:1,col:'#e6e0d4',drops:[['goat_meat',1,2,1]]},
 desert_slime:{n:'Desert Slime',hp:42,dmg:15,def:2,w:16,h:12,ai:'hop',spd:2.3,col:'#e8963a',desert:1,drops:[['flame_gel',1,3,1],['sulfur',1,3,1],['ember',1,1,.25]]},
 ice_slime:{n:'Ice Slime',hp:30,dmg:10,def:1,w:16,h:12,ai:'hop',spd:1.7,col:'#7ac8f0',drops:[['blue_gel',1,3,1],['ice',1,2,.3]]},
 deer:{animal:1,n:'Deer',hp:40,dmg:16,def:2,w:22,h:22,ai:'deer',spd:2.6,passive:1,drops:[['venison',1,3,1],['leather',0,1,.5]]},
 buffalo:{animal:1,n:'Plains Buffalo',hp:150,dmg:28,def:4,w:47,h:34,ai:'buffalo',spd:.9,passive:1,drops:[['buffalo_meat',3,5,1],['buffalo_hide',1,2,1],['leather',0,2,.6]]},
 alligator:{animal:1,n:'Alligator',hp:80,dmg:22,def:5,w:38,h:11,ai:'gator',spd:.45,passive:1,drops:[['alligator_meat',2,3,1],['leather',1,2,.6]]},
 mummy:{n:'Mummy',hp:110,dmg:20,def:6,w:12,h:38,ai:'walk',spd:.55,drops:[['string',1,3,.8],['bone',1,2,.5],['amber',1,1,.06]]},
 shark:{animal:1,n:'Shark',hp:150,dmg:34,def:5,w:50,h:16,ai:'swim',spd:1.5,drops:[['raw_shark',2,4,1]]},
 castaway:{n:'Castaway',hp:55,dmg:15,def:2,w:12,h:38,ai:'castaway',spd:.75,drops:[['flesh',1,2,.8],['cloth',1,2,.35],['sea_shell',1,2,.3]]},
 jellyfish:{animal:1,n:'Jellyfish',hp:6,dmg:6,w:12,h:16,ai:'jelly',spd:.3,drops:[['gel',1,1,.4]]},
 // birds: kind = small (flits about), scav (soars), prey (hunts rabbits, tame with raw meat), jungle (tame with fruit)
 sparrow:{animal:1,n:'Sparrow',hp:4,dmg:0,w:8,h:6,ai:'bird',kind:'small',spd:1.6,passive:1,bird:1,pal:['#8a6a4a','#5e4630','#d8c8a8','#7a5a3c','#3a3028'],drops:[['feather',0,1,.5]]},
 cardinal:{animal:1,n:'Cardinal',hp:4,dmg:0,w:8,h:7,ai:'bird',kind:'small',spd:1.6,passive:1,bird:1,crest:1,pal:['#d02a2a','#a01e1e','#e04040','#d02a2a','#e8a020','#1a1010'],drops:[['feather',0,1,.5]]},
 blue_jay:{animal:1,n:'Blue Jay',hp:4,dmg:0,w:9,h:7,ai:'bird',kind:'small',spd:1.6,passive:1,bird:1,crest:1,pal:['#3a6ad0','#2a4a9a','#eef2f8','#3a6ad0','#2a2a2a'],drops:[['feather',0,1,.5]]},
 crow:{animal:1,n:'Crow',hp:6,dmg:0,w:10,h:7,ai:'bird',kind:'small',spd:1.7,passive:1,bird:1,pal:['#22222a','#141418','#2e2e38','#22222a','#3a3a40'],drops:[['feather',1,2,.8]]},
 vulture:{animal:1,n:'Vulture',hp:20,dmg:0,w:18,h:10,ai:'bird',kind:'scav',spd:1.2,passive:1,bird:1,pal:['#3e3028','#2a201a','#5a4a3a','#c86a5a','#d8c8a8'],drops:[['feather',1,3,1]]},
 hawk:{animal:1,n:'Hawk',hp:18,dmg:12,w:14,h:9,ai:'bird',kind:'prey',spd:2.2,passive:1,bird:1,pal:['#8a5a32','#5e3c20','#e8d8b8','#8a5a32','#e8b020'],drops:[['feather',1,3,1]]},
 eagle:{animal:1,n:'Eagle',hp:26,dmg:16,w:18,h:10,ai:'bird',kind:'prey',guard:1,spd:2.4,passive:1,bird:1,pal:['#4a3020','#30200f','#5a3a24','#f4f2ea','#f0b820'],drops:[['feather',2,3,1]]},
 snowy_owl:{animal:1,n:'Snowy Owl',hp:16,dmg:11,w:12,h:11,ai:'bird',kind:'prey',owl:1,spd:2,passive:1,bird:1,pal:['#f4f6f8','#c8ccd2','#ffffff','#f4f6f8','#2a2a2a','#f0c020'],drops:[['feather',1,3,1]]},
 barn_owl:{animal:1,n:'Barn Owl',hp:16,dmg:11,w:12,h:11,ai:'bird',kind:'prey',owl:1,spd:2,passive:1,bird:1,pal:['#c8a070','#9a7448','#f4ece0','#f8f4ec','#d8b090','#1a1010'],drops:[['feather',1,3,1]]},
 toucan:{animal:1,n:'Toucan',hp:10,dmg:0,w:12,h:8,ai:'bird',kind:'jungle',spd:1.7,passive:1,bird:1,bill:1,pal:['#1a1a20','#101014','#f4f0e0','#1a1a20','#f08a20'],drops:[['feather',1,2,1]]},
 macaw:{animal:1,n:'Macaw',hp:10,dmg:0,w:12,h:10,ai:'bird',kind:'jungle',spd:1.7,passive:1,bird:1,tail:1,pal:['#d82a2a','#2a5ad0','#f0c020','#d82a2a','#e8e0d0'],drops:[['feather',1,2,1]]},
 seagull:{animal:1,n:'Seagull',hp:6,dmg:0,w:11,h:8,ai:'bird',kind:'gull',spd:1.6,passive:1,bird:1,pal:['#f4f6f8','#9aa4b2','#ffffff','#f4f6f8','#f0c020'],drops:[['feather',1,2,.8]]},
 osprey:{animal:1,n:'Osprey',hp:22,dmg:14,w:16,h:10,ai:'bird',kind:'prey',fisher:1,guard:1,spd:2.4,passive:1,bird:1,pal:['#5a4030','#3a2818','#f4f2ea','#f4f2ea','#2a2a2a'],drops:[['feather',1,3,1]]},
 cockatoo:{animal:1,n:'Cockatoo',hp:10,dmg:0,w:11,h:10,ai:'bird',kind:'jungle',spd:1.6,passive:1,bird:1,crest:2,pal:['#f8f8f4','#d8dce0','#ffffff','#f8f8f4','#3a3a3a'],drops:[['feather',1,2,1]]},
 red_fox:{animal:1,n:'Red Fox',hp:24,dmg:0,w:20,h:12,ai:'fox',spd:2.1,passive:1,fox:1,drops:[['leather',0,1,.5]]},
 tundra_fox:{animal:1,n:'Tundra Fox',hp:24,dmg:0,w:20,h:12,ai:'fox',spd:2.1,passive:1,fox:1,drops:[['leather',0,1,.5]]},
 cream_fox:{animal:1,n:'Cream Fox',hp:24,dmg:0,w:20,h:12,ai:'fox',spd:2.1,passive:1,fox:1,drops:[['leather',0,1,.5]]}};

for(const k in FISH){const f=FISH[k];MOB[k]={animal:1,n:f[0],hp:k==='small_fry'?2:6,dmg:k==='piranha'?8:0,w:f[4],h:f[5],ai:'fish',spd:k==='small_fry'?1:.9,passive:k!=='piranha',fish:1,str:f[6],fry:k==='small_fry',pal:[f[1],f[2],f[3]],drops:k==='small_fry'?[]:[[k+'_fillet',FILLETS[k],FILLETS[k]+(f[4]>=20?2:1),1]].concat(k==='swordfish'?[['swordfish_sword',1,1,1]]:[])}}
// the Undergrowth's creatures: glowing fish, lantern flies, ammonites and the trap jaw
for(const k of['nibbler','longeye','striker'])MOB[k].glow='#ff9a3a';MOB.longeye.wary=1;MOB.striker.dmg=14;MOB.striker.passive=false;MOB.striker.noTouch=1;MOB.striker.hp=40;MOB.striker.spd=.7;MOB.nibbler.spd=1.1;
// the Ocean's creatures
MOB.lanternfish.glow='#7ad8ff';MOB.flounder.ai='bottom';MOB.flounder.flat=1;MOB.hatchetfish.glow='#a8c8ff';MOB.anglerfish.glow='#c8ff70';MOB.anglerfish.dmg=12;MOB.anglerfish.passive=false;MOB.anglerfish.hp=30;MOB.anglerfish.spd=.6;MOB.sardine.spd=1.2;MOB.mackerel.spd=1.15;
MOB.krill={animal:1,n:'Krill Swarm',hp:4,dmg:0,w:220,h:110,ai:'krill',spd:.3,passive:1,invuln:1,noTouch:1,drops:[]};MOB.sardine.drops=[['raw_sardine',1,1,1]];
MOB.whale={animal:1,n:'Great Whale',hp:9999,dmg:0,w:360,h:104,ai:'whale',spd:.75,passive:1,invuln:1,noTouch:1,drops:[]};
MOB.great_white={animal:1,n:'Great White',hp:320,dmg:46,def:7,w:78,h:24,ai:'swim',spd:1.75,drops:[['raw_shark',4,7,1],['shark_tooth',1,3,.8]]};
MOB.sea_turtle={animal:1,n:'Sea Turtle',hp:40,dmg:0,w:26,h:12,ai:'turtle',spd:.45,passive:1,drops:[['sea_shell',1,2,.5]]};
MOB.crab={animal:1,n:'Crab',hp:8,dmg:2,w:12,h:8,ai:'crab',spd:.6,passive:1,drops:[['sea_shell',1,1,.6],['crab_meat',1,1,.8]]};
M('pearl','Pearl','gem',['#f4f0f8','#c8c0d0','#ffffff']);M('black_pearl','Black Pearl','gem',['#3a3448','#1e1a28','#8a80a0']);M('conch_shell','Conch Shell','shell',['#f0b8a0','#c08070','#fff0e0']);
F('sea_grapes','Sea Grapes','berry',['#6a3a8a','#4a2468','#9a6ab8'],6,1);F('coconut','Coconut','lump',['#8a5a30','#5e3c1e','#e8dcc8'],8,2);
I('pearl_charm',{n:"Pearl Diver's Charm",type:'equip',stack:1,icon:{shape:'orb',cols:['#f4f0f8','#c8a040','#ffffff']}});
F('krill','Krill','pile',['#f0908a','#b8585a','#ffc8c0'],3,0);F('crab_meat','Crab Meat','meat','#e8a890',6,0);F('cooked_crab','Cooked Crab','meat','#e86a4a',16,6);M('shark_tooth','Shark Tooth','horn',['#f4f2ea','#c8c4b4','#ffffff']);
for(const[k,n,col]of[['blue_crab','Blue Crab','#3a6ad8'],['hermit_crab','Hermit Crab','#d88a4a']])MOB[k]={animal:1,n,hp:8,dmg:2,w:12,h:9,ai:'crab',spd:.6,passive:1,col,drops:[['sea_shell',1,2,.7],['crab_meat',1,1,.8]]};
MOB.conch={animal:1,n:'Queen Conch',hp:10,dmg:0,w:14,h:10,ai:'crab',spd:.12,slow:1,passive:1,drops:[['conch_shell',1,1,1]]};
MOB.stingray={animal:1,n:'Stingray',hp:30,dmg:10,w:30,h:8,ai:'bottom',spd:.6,passive:1,sting:1,drops:[['raw_shark',1,2,.6]]};
MOB.nurse_shark={animal:1,n:'Nurse Shark',hp:120,dmg:16,def:3,w:54,h:16,ai:'bottom',spd:.5,passive:1,rest:1,drops:[['raw_shark',2,3,1],['shark_tooth',0,1,.4]]};
MOB.iguana={animal:1,n:'Green Iguana',hp:16,dmg:0,w:22,h:8,ai:'crab',spd:.7,passive:1,lizard:1,drops:[['leather',0,1,.5]]};
MOB.frigatebird={animal:1,n:'Frigatebird',hp:10,dmg:0,w:16,h:9,ai:'bird',kind:'gull',spd:1.9,passive:1,bird:1,tail:1,pal:['#1e1e24','#141418','#e83a3a','#1e1e24','#8a8a90'],drops:[['feather',1,3,1]]};
MOB.tropicbird={animal:1,n:'Tropicbird',hp:8,dmg:0,w:13,h:8,ai:'bird',kind:'gull',spd:1.7,passive:1,bird:1,tail:1,pal:['#f8f8f4','#2a2a2a','#ffffff','#f8f8f4','#e8402a'],drops:[['feather',1,2,1]]};
MOB.lantern_fly={animal:1,n:'Lantern Fly',hp:10,dmg:0,w:16,h:10,ai:'lfly',spd:.45,passive:1,glow:'#ffb050',drops:[]};
MOB.ammonite={animal:1,n:'Glow Ammonite',hp:10,dmg:0,w:12,h:11,ai:'ammo',spd:.25,passive:1,glow:'#ff9a40',drops:[['sea_shell',1,1,.6]]};
MOB.glow_moth={animal:1,n:'Glow Moth',hp:8,dmg:0,w:14,h:10,ai:'lfly',spd:.6,passive:1,glow:'#ff9a3a',moth:1,drops:[['moth_dust',1,1,.7]]};
MOB.bloom_mother={n:'Bloom Mother',hp:1200,dmg:16,def:4,w:64,h:88,ai:'bloom',spd:0,noTouch:1,boss:1,glow:'#ff6ad8',drops:[['bloom_heart',1,1,1],['lumi_fruit',8,12,1],['trap_jaw_vine',4,8,1],['moth_dust',3,6,1]]};
MOB.spore_pod={n:'Spore Pod',hp:4,dmg:0,w:8,h:8,ai:'pod',spd:0,noTouch:1,glow:'#ff6ad8',drops:[]};
// the Undergrowth Heart and the creatures it sends to defend it
MOB.ug_heart={n:'Undergrowth Heart',hp:900,dmg:0,def:0,w:56,h:68,ai:'uheart',spd:0,noTouch:1,boss:1,heart:1,glow:'#ff9a3a',col:'#7a5a2a',drops:[]};
MOB.seeker={n:'Seeker',hp:22,dmg:7,w:14,h:12,ai:'seeker',spd:2.2,noTouch:1,glow:'#ff9a3a',col:'#ffb050',drops:[['moth_dust',1,2,.85]]};
MOB.enforcer={n:'Enforcer',hp:170,dmg:14,def:3,w:22,h:46,ai:'enforcer',spd:.55,noTouch:1,glow:'#ff9a3a',col:'#4e6a2a',drops:[['glow_pod',1,3,.9],['plant_fiber',2,4,1]]};
MOB.trap_jaw={n:'Trap Jaw',hp:45,dmg:9,def:2,w:16,h:9,ai:'trap',spd:0,noTouch:1,glow:'#ff9a30',drops:[['trap_jaw_vine',1,2,1]]};
M('moth_dust','Glow Moth Dust','pile',['#ffd0a0','#c08060','#fff4e0']);
M('nails','Nails','nails',['#a8acb4','#6a6e76','#d8dce2']);
M('chain','Chain','chain',['#9a9ea6','#5e6268','#cfd3da']);
I('helm_wheel',{n:'Helm Wheel',type:'mat',icon:{shape:'wheel',cols:['#a0703a','#6a4422','#c8945a']}});
I('helm_stand',{n:'Helm Stand',type:'mat',icon:{shape:'stand',cols:['#8a5e30','#5a3a1c','#b07a42']}});
I('shipwright_hammer',{n:"Shipwright's Hammer",type:'shiphammer',stack:1,icon:{shape:'mallet',cols:['#8a8e96','#5e626a','#c8ccd4'],pal:{w:'#8a5e30',n:'#3a3e44'}}});
I('bloom_heart',{n:'Bloom Heart',type:'heart',stack:5,icon:{shape:'lumifruit',cols:['#ff6ad8','#a02a80','#ffd0f0'],pal:{g:'#3e7a2a'}}});
F('lumi_fruit','Lumi Fruit','lumifruit',['#ffa030','#c0601a','#ffe8a0'],10,4,{lumi:4*3600,icon:{shape:'lumifruit',cols:['#ffa030','#c0601a','#ffe8a0'],pal:{g:'#3e7a2a'}}});
M('trap_jaw_vine','Trap Jaw Vine','trapvine',['#6ab83a','#2e6a1e','#a8e070'],{icon:{shape:'trapvine',cols:['#6ab83a','#2e6a1e','#a8e070'],pal:{o:'#ff9a30',w:'#f4f0e0'}}});
M('glow_pod','Glowweed Seed Pod','glowpod',['#ff9a30','#b0541a','#ffe08a']);
M('bio_oil','Bio-Oil','biooil',['#cfe4ee','#8aa8b8','#ffffff'],{icon:{shape:'biooil',cols:['#cfe4ee','#8aa8b8','#ffffff'],pal:{o:'#ff9a30',f:'#ffd070',w:'#8a5a30'}}});
I('molotov',{n:'Molotov',type:'throw',molotov:1,stack:20,icon:{shape:'molotov',cols:['#cfe4ee','#8aa8b8','#ffffff'],pal:{o:'#ff9a30',f:'#ffd070',w:'#d8c8a0',r:'#ff5a1a'}}});
I('grappler',{n:'Grappler',type:'grapple',stack:1,range:13.75,icon:{shape:'grappler',cols:['#6ab83a','#2e6a1e','#a8e070'],pal:{w:'#9a6b3f',W:'#6e4a2a',s:'#c8ced6',S:'#8a929c',o:'#ff9a30'}}});
// fish in a bucket: small and medium fish scooped up alive (a lead bucket slowly poisons them)
export const BUCKET_FISH=Object.keys(FISH).filter(k=>k!=='small_fry'&&k!=='tuna'&&k!=='swordfish');
// glowing Undergrowth fish bred in tanks: orange is the wild colour, each later one rarer than the last
export const UGVAR=[{n:'orange',g:'#ff9a3a',pal:null},{n:'red',g:'#ff3a2a',pal:['#c83a2a','#ffb0a0','#6a1a12']},{n:'yellow',g:'#ffe03a',pal:['#e0b82a','#fff0a0','#806010']},{n:'green',g:'#5aff5a',pal:['#4aa83a','#c8f0a0','#1e5a18']},{n:'blue',g:'#3aa8ff',pal:['#3a7ac8','#b0d8ff','#1a3a6a']},{n:'purple',g:'#b05aff',pal:['#8a4ac8','#dcb8ff','#40206a']},{n:'pink',g:'#ff6ad8',pal:['#e86ab8','#ffd0ec','#7a2a5a']},{n:'white',g:'#f4f8ff',pal:['#e4ecf4','#ffffff','#9aa6b4']}];
for(const k of BUCKET_FISH){const f=FISH[k];I('bucketed_'+k,{n:'Bucket of '+f[0],type:'fishbucket',fish:k,stack:1,icon:{shape:'fishbucket',cols:[f[1],f[3],f[2]],pal:{s:'#3a7ad8',w:'#8a8e96',W:'#5a5e66'}}});rc('cooked_'+k+'_fillet',2,{['bucketed_'+k]:1},'prep_table')}
// ---------------- LOOT ----------------
export const LOOT={
 mine:[['raw_copper',3,8],['raw_tin',3,8],['raw_iron',2,5],['coal',4,12],['torch',4,12],['bread',1,3],['jerky',1,3],['rope',8,20],['bandage',1,3,.5],['healing_potion',1,1,.4],['lantern',1,1,.3],['raw_gold',1,3,.18],['bronze_pickaxe',1,1,.16],['iron_pickaxe',1,1,.08]],
 shallow:[['torch',4,10],['rope',10,25],['copper_ingot',3,8],['iron_ingot',2,6],['healing_potion',1,2],['flint_arrow',10,25],['wooden_bow',1,1,.25],['bomb',1,3],['amethyst',1,3],['berries',2,5],['glowshroom',1,3]],
 deep:[['torch',8,15],['silver_ingot',3,8],['gold_ingot',3,6],['healing_potion',2,3],['bomb',2,5],['ruby',1,2],['sapphire',1,2],['cobalt_ingot',2,5,.4],['iron_bow',1,1,.25],['steel_ingot',3,6],['string',3,6]],
 abyss:[['mythril_ingot',3,6],['diamond',1,2],['healing_potion',3,5],['bomb',4,8],['adamant_ingot',2,4,.4],['luminite',3,8],['obsidian',4,10]],
 ruins:[['gold_ingot',3,8],['ruby',1,3],['sapphire',1,3],['topaz',1,3],['emerald',1,2],['diamond',1,2,.35],['amber',1,3],['healing_potion',2,3],['fire_res_potion',1,2],['iron_ingot',4,8],['black_powder',4,10],['round_shot',10,20],['torch',8,16],['rope',10,25]],
 tomb:[['gold_ingot',4,10],['silver_ingot',4,8],['diamond',1,3,.5],['ruby',2,4],['emerald',2,4],['amber',2,5],['healing_potion',2,4],['regen_potion',1,2],['fire_res_potion',1,2],['bomb',3,6],['jerky',3,6],['mini_ball',10,20]],
 derelict:[['rope',8,20],['cloth',4,10],['nails',6,16],['chain',2,6],['iron_ingot',3,8],['gold_ingot',2,5,.6],['bio_oil',1,3],['round_shot',8,20],['black_powder',4,10],['healing_potion',1,3],['jerky',2,5],['sea_shell',2,8],['treated_planks',6,16,.5],['lantern',1,1,.4]],
 island:[['gold_ingot',3,8],['silver_ingot',3,6],['ruby',1,3],['sapphire',1,3],['emerald',1,2],['diamond',1,2,.4],['sea_shell',4,10],['healing_potion',2,3],['black_powder',4,10],['mini_ball',10,20],['flintlock',1,1,.15]],
 sunken:[['gold_ingot',4,10],['silver_ingot',4,8],['pearl',2,5],['black_pearl',1,1,.35],['diamond',1,3,.6],['ruby',1,3],['sapphire',1,3],['emerald',1,2],['pearl_charm',1,1,.2],['healing_potion',2,3],['flare',2,6]],
 wreck:[['torch',4,10],['rope',8,20],['cloth',3,8],['leather',2,5],['copper_ingot',3,8],['iron_ingot',2,5],['gold_ingot',1,3,.5],['round_shot',8,16],['black_powder',3,8],['healing_potion',1,2],['jerky',2,5],['sea_shell',2,6],['planks',8,20]],
 sky:[['feather',3,8],['silver_ingot',2,6],['gold_ingot',1,4],['healing_potion',1,3],['crystal_lamp',1,2],['cloud',10,30],['skystone_bricks',8,20],['diamond',1,1,.25],['celestium_ore',1,1,.15],['celestium_ingot',1,1,.07]]};

WOODS.push(...WOODS2.map(a=>a.slice(0,5)));

// items that can be held in the off-hand slot
for(const k of['torch','blue_torch','flame_torch','lantern','glowshroom','bandage','dive_light'])if(IT[k])IT[k].offhand=1;
for(const k in IT)if(IT[k].tool==='rod'||k.startsWith('fairy_jar_'))IT[k].offhand=1;
