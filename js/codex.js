// Pixlz — recipe categories, recipe unlocks, and the Index (creature log + tech tree)
import {IT,R,MOB,B,ANYNAME,TS,TIERS,UGFLAV,UGGLOW} from './data.js';
import {iconURL,blockIconURL,treeIconURL} from './textures.js';
import {BID} from './data.js';
import {G} from './entities.js';
import {drawMobPortrait} from './render.js';
import {sfx} from './music.js';

const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// ---------------- recipe tabs ----------------
export const CATS=[['all','All'],['tools','Tools'],['weapons','Weapons'],['armor','Armor & Gear'],['blocks','Blocks'],['walls','Walls'],['furniture','Furniture & Lights'],['materials','Materials'],['food','Food & Farming'],['potions','Potions & Medicine']];
export function catOf(k){const it=IT[k];if(!it)return'materials';const t=it.type;
 if(t==='tool')return it.tool==='sword'||it.tool==='bow'?'weapons':'tools';
 if(t==='gun'||t==='throw'||t==='ammo'||t==='boomerang')return'weapons';
 if(t==='armor'||t==='equip')return'armor';
 if(t==='bucket'||t==='horn')return'tools';
 if(t==='food'||t==='seed')return'food';
 if(t==='potion'||t==='essence'||t==='bandage')return'potions';
 if(t==='wall')return'walls';if(t==='door')return'furniture';
 if(t==='block'){const b=B[it.place];if(!b)return'blocks';if(b.station||b.chest||b.light||b.door||b.fence||b.bed||b.solid===false)return'furniture';return'blocks'}
 return'materials'}

// ---------------- unlocks ----------------
// a recipe unlocks once every ingredient has been held at least once
let known=null;
function knownSet(){if(!G.stats)G.stats={kills:0};if(!G.stats.known)return null;if(!known||known._src!==G.stats.known){known=new Set(G.stats.known);known._src=G.stats.known}return known}
function has(k){const K=knownSet();if(!K)return false;if(k==='oak_planks')return K.has('planks');if(k==='planks')return[...K].some(x=>IT[x]&&IT[x].plank)||K.has('planks');if(k==='LOGS')return[...K].some(x=>x.endsWith('_log'));if(k==='WATER')return[...K].some(x=>IT[x]&&IT[x].type==='bucket'&&/water/.test(x));if(k==='SALTWATER')return[...K].some(x=>IT[x]&&IT[x].salt);return K.has(k)}
export const isKnownItem=has;
export function recipeUnlocked(r){for(const k in r.inp)if(!has(k))return false;return true}
function countUnlocked(){let n=0;for(const r of R)if(recipeUnlocked(r))n++;return n}
// record items as acquired; returns how many recipes that newly unlocked
export function markKnown(keys,quiet){if(!G.stats)return 0;if(!G.stats.known)G.stats.known=[];const K=knownSet();const fresh=[];for(const k of keys)if(k&&IT[k]&&!K.has(k)){K.add(k);G.stats.known.push(k);fresh.push(k)}
 if(!fresh.length)return 0;const before=G._unlCount??countUnlockedWithout(fresh);const now=countUnlocked();G._unlCount=now;const gained=now-before;
 if(gained>0&&!quiet){toast('!',`${gained} recipe${gained>1?'s':''} unlocked!`,'unl');sfx('pickup')}return gained}
function countUnlockedWithout(fresh){const K=knownSet();for(const k of fresh)K.delete(k);const n=countUnlocked();for(const k of fresh)K.add(k);return n}
function invKeys(p){const out=[];for(const s of p.inv)if(s)out.push(s.k);for(const s of p.armor)if(s)out.push(s.k);return out}
// called every few frames: picks up new items and creatures near the player
export function codexTick(cursor){const p=G.player,W=G.world;if(!p||!W)return;
 if(!G.stats.known){// older saves: start from what the player already owns
  const keys=invKeys(p);for(const slots of W.chests.values())for(const s of slots)if(s)keys.push(s.k);G.stats.known=[];markKnown(keys,true);G._unlCount=countUnlocked()}
 if(G._unlCount==null)G._unlCount=countUnlocked();
 const keys=invKeys(p);if(cursor)keys.push(cursor.k);markKnown(keys,G.tick<60);
 if(!G.stats.seen)G.stats.seen=[];const seen=G.stats.seen;
 if(G.tick%60===0)floraScan();
 for(const m of G.mobs){if(m.dead||seen.includes(m.type)||!MOB[m.type])continue;if(Math.hypot(m.x+m.w/2-(p.x+p.w/2),m.y+m.h/2-(p.y+p.h/2))>12*TS)continue;seen.push(m.type);toast('book',`New Index entry: ${MOB[m.type].n}`,'mob')}}

import {setJournalToast} from './journal.js';
setJournalToast(t=>toast('journal',t,'mob'));
// ---------------- side notices ----------------
let tbox=null;
export function toast(icon,text,kind){if(!tbox){tbox=document.createElement('div');tbox.id='toasts';document.body.appendChild(tbox)}
 const el=document.createElement('div');el.className='toast '+kind;el.innerHTML=`<span class=ti>${icon==='book'?BOOK:icon==='journal'?JBOOK:'!'}</span><span>${esc(text)}</span>`;tbox.appendChild(el);
 setTimeout(()=>el.classList.add('out'),3600);setTimeout(()=>el.remove(),4200);while(tbox.children.length>4)tbox.firstChild.remove()}
export const JBOOK=`<svg class=bookico viewBox="0 0 12 12" aria-hidden="true"><rect x="2" y="1" width="8" height="10" fill="#7a4a2a"/><rect x="2" y="1" width="2" height="10" fill="#4a2a14"/><rect x="9" y="2" width="1" height="8" fill="#efe0b6"/><rect x="5" y="3" width="3" height="1" fill="#c8955a"/><rect x="5" y="5" width="3" height="1" fill="#c8955a"/><rect x="7" y="8" width="1" height="4" fill="#a82a2a"/><rect x="2" y="10" width="8" height="1" fill="#2e1a0a"/></svg>`;
export const BOOK=`<svg class=bookico viewBox="0 0 12 12" aria-hidden="true"><rect x="2" y="1" width="8" height="10" fill="#2e7a3a"/><rect x="2" y="1" width="2" height="10" fill="#1e5a28"/><rect x="4" y="2" width="5" height="1" fill="#6ac87a"/><rect x="9" y="2" width="1" height="8" fill="#e8e0c8"/><rect x="5" y="5" width="3" height="2" fill="#ffd23a"/><rect x="2" y="10" width="8" height="1" fill="#143e1c"/></svg>`;

// ---------------- creature lore ----------------
const LORE={
 slime:['Surface, forests and plains','A wobbling lump of green goo that bounces toward anything warm. Slimes come out by day as well as night, but keep away from torchlight. Their gel lights a good torch.'],
 frostbitten:['Tundra and mountains at night, cold caves','A zombie frozen through by the northern cold. It plods slowly, but its icy hide shrugs off blows that would fell an ordinary zombie.'],
 stranded:['Deserts at night, desert caves','A sun-dried zombie of the dunes. Frail and quick to fall, but it closes distance fast. Keep moving.'],
 zombie:['Surface at night, caves','The restless dead of the old villages, shuffling out after sunset. They climb small ledges and never stop following once they have your scent. Dawn sends them back into the soil.'],
 rabbit:['Most surface biomes','Skittish and quick, rabbits bolt at the first footstep. Their coats change with the land: brown in the forest, white in the snow, sandy hares in the desert.'],
 bat:['Caves','Cave bats roost in the dark just below the surface and swarm anyone who wanders in with a light. More nuisance than threat, but they rarely come alone.'],
 skeleton:['Slate layer','Miners who went too deep and never climbed back out. Their bones still remember the way to swing a pick.'],
 spider:['Slate and basalt layers','Long-legged hunters that scale any wall and drop from cave ceilings. Their silk is prized for bowstrings.'],
 scorpion:['Desert, catacombs','Armored desert stingers that burrow in warm sand. Slow to anger, painful to argue with.'],
 wolf:['Tundra and mountains','Grey hunters of the cold places that travel in pairs and circle their prey before lunging. Their hides keep out the worst of the frost.'],
 sentinel:['Sky islands','Cloud-wrought guardians with feathered wings, set above the world to watch over the sky castles. Legend says they were made to serve whoever carried celestium, and they still let its bearers pass in peace. Strike one, and the old oath is broken.'],
 fairy:['Sky islands','Little orbs of living light on butterfly wings that drift just above the island grass. They are shy, harmless, and gone the moment you reach for one.'],
 golem:['Sky castles','Skystone given purpose by the castle builders. Each golem was carved to guard one hall, and it will walk those grounds until it crumbles. Its eyes still burn with the gold of the builders\' old magic.'],
 wraith:['The abyss','Shapes of pale smoke that pass through rock as if it were air. Some say they are the echoes of everything the deep has swallowed.'],
 imp:['The underworld','Small horned fire spirits that hurl flame and cackle as they do it. They breed in the lava light and hate the cold.'],
 lava_slime:['The underworld','A slime that wandered too close to the lava and kept the heat. It splashes molten rock with every bounce.'],
 missing:['Far below the surface','No one who has met The Missing can say what it looks like. Explorers who go very deep sometimes find their lights flickering and hear footsteps that stop when theirs do. Do not stand still.'],
 goat:['Mountains','Sure-footed climbers of the high slopes. Males grow curling horns and are not afraid to use them on anything that crowds them.'],
 desert_slime:['Deserts','A slime baked orange by the desert sun. It leaves a trail of ash and embers when it hops and hits harder than its cooler cousins. Rain makes it tremble and hiss steam, and water is the end of it.'],
 ice_slime:['Tundra and mountains','A slime with frost in its core, slick and cold to the touch. It leaves a chill wherever it lands.'],
 deer:['Forests','Graceful forest grazers that flee at the first sign of trouble. Pursue a buck too far and he will lower his antlers and charge.'],
 buffalo:['Plains','Huge, shaggy grazers that roam the prairie in herds. Harm one and the whole herd remembers.'],
 alligator:['Swamps','Patient ambushers that lie still at the water\'s edge looking like a log. They bite once, hard, then slip back into the murk.'],
 mummy:['Desert ruins and catacombs','The kings and priests of the desert, wrapped and buried with their treasure. Disturb a cursed chest and they rise to take it back.'],
 shark:['Open ocean','The ocean\'s great hunter. Sharks circle swimmers from below and strike without warning, though they are rarer than the old sailors claim.'],
 castaway:['Shipwrecks, ocean','Sailors lost with their ships, still drifting near the wrecks they went down with. Their eyes glow red in the deep water, and they guard the cargo they never delivered.'],
 jellyfish:['Shore','Drifting bells of pink, blue or orange that rise and sink with their own slow pulse. They never chase you, but brush against one and you will feel the sting.'],
 sparrow:['Forests and plains','A small brown songbird that flits between the treetops in loose flocks.'],
 cardinal:['Forests','Bright red and easy to spot, the cardinal\'s whistle carries across the woods at dawn.'],
 blue_jay:['Forests','A loud, clever blue bird that scolds anything that comes near its trees.'],
 crow:['Plains, swamps and coasts','Black-feathered and watchful. Crows gather wherever there is something to scavenge.'],
 vulture:['Deserts','Broad-winged scavengers that ride the desert heat in slow circles, waiting.'],
 eagle:['Mountains','The largest raptor in the skies, nesting on the highest peaks and hunting the slopes below. A tamed eagle will fight anything that attacks you.'],
 snowy_owl:['Tundra','A white owl of the frozen lands, silent in flight and nearly invisible against the snow.'],
 barn_owl:['Forests at night','A pale-faced night hunter whose screech echoes through the dark woods.'],
 toucan:['Jungles','Its huge, colourful bill is lighter than it looks. Toucans hop between the jungle branches looking for fruit.'],
 macaw:['Jungles','Brilliant red, blue or green, macaws are the loudest birds in the jungle and can be tamed with patience.'],
 seagull:['Ocean coasts and beaches','Noisy white seabirds that glide over the waves and land on the beach to strut about and peck at the sand for anything edible.'],
 osprey:['Shore','A fish hawk with a white head and dark wings. It watches from high above and plunges to snatch fish swimming near the surface. Offer it raw fish and, with patience, it will trust you and defend you in a fight.'],
 hawk:['Plains and deserts','A keen-eyed raptor that dives on rabbits from high above. A tamed hawk will follow you around and perch on command.'],
 cockatoo:['Jungles','A crested white parrot that raises its yellow crown when it is excited or alarmed.'],
 red_fox:['Forests and plains','A clever russet hunter. Feed one berries or meat and it may follow you home. Two tame foxes can raise kits.'],
 tundra_fox:['Tundra and mountains','The white fox of the snowfields, its thick coat perfect for the cold. Breed one with a red fox and the kits may come out cream.'],
 cream_fox:['Bred only','A rare pale fox born only from a red and a tundra parent. No one has ever found one in the wild.'],
 bluegill:['Forest and plains lakes','A small, round panfish that bites eagerly. A beginner\'s catch.'],
 bass:['Forest, plains and swamp waters','A strong fighter that hits a lure hard and pulls harder.'],
 perch:['Forest lakes and cold water','Striped and spiny, perch school together in cool, clear lakes.'],
 gar:['Forest lakes and jungle rivers','A long, toothy fish with armored scales that has barely changed in a million years.'],
 trout:['Plains, tundra and mountain water','A speckled cold-water fish that favours clear, fast streams.'],
 crappie:['Plains lakes','A flat, silvery panfish that gathers around sunken branches.'],
 piranha:['Jungle rivers','Small, fearless and full of teeth. Piranhas will bite a swimmer, so it is best to fish for them from the bank.'],
 catfish:['Jungle and swamp waters','A whiskered bottom-dweller that grows huge in muddy water.'],
 cod:['Shore','A common ocean fish found in great numbers along the coasts. Kept cod feed and breed on raw meat or raw fish.'],
 seabass:['Shore','A prized ocean fish with firm white flesh. Kept sea bass feed and breed on raw meat or raw fish.'],
 tuna:['Deep ocean','Fast, powerful and heavy. Landing a tuna takes a steady hand and a strong line.'],
 swordfish:['Deep ocean','The rarest catch in the sea. Its long bill can be forged into a blade.'],
 flounder:['Sand Flats and Seagrass Meadows','A flat fish that lies on the sand, both eyes on its upper side, all but invisible until it bolts.'],
 blue_crab:['The Shallows and Sand Flats','A quick blue crab with sharp pinchers. It scuttles off sideways when anything comes near.'],
 hermit_crab:['Islands, the Shallows and Sand Flats','A small crab living in a borrowed shell, which it trades up for a bigger one as it grows.'],
 conch:['Sand Flats and Seagrass Meadows','A slow sea snail in a heavy pink-lipped shell. It grazes the seagrass and never hurries.'],
 stingray:['Sand Flats and the Shallows','A flat ray that glides low over the sand. Harmless if left alone, but step on one and its barbed tail strikes.'],
 nurse_shark:['Sand Flats and the Shallows','A sleepy brown shark that rests on the bottom by day. Leave it in peace; provoked, it bites and holds on.'],
 iguana:['Islands','A green lizard that basks on the warm sand and scrubby grass of the islands, and bolts for cover if disturbed.'],
 frigatebird:['Islands','A black seabird with long, angled wings and a red throat pouch, soaring high over the islands.'],
 tropicbird:['Islands','A white seabird with two long tail streamers, nesting on the islands far out at sea.'],
 sardine:['The Ocean, sunlit waters','Small silver fish that travel in tight, flashing schools. Where you see one, there are a dozen more.'],
 mackerel:['The Ocean, sunlit waters','Fast, striped and always hungry. Mackerel hunt in the open water above the kelp and the hills.'],
 reef_wrasse:['The Shallows','A small, brightly banded fish that darts in and out of the coral.'],
 parrotfish:['The Shallows and Seagrass Meadows','A plump, beaked reef fish that grazes the coral. Much of the white sand in the Shallows passed through a parrotfish first.'],
 lanternfish:['The Ocean, twilight zone','Tiny fish dotted with blue lights. They rise toward the surface at night and sink back into the dim water by day.'],
 hatchetfish:['The Ocean, twilight zone','A flat, mirror-sided fish whose glowing belly hides its shadow from the hunters below.'],
 anglerfish:['The Ocean, midnight zone','A lure of green light dangles over a mouth full of needles. In the black water, anything that swims toward a light is food.'],
 krill:['Open Sea','Vast clouds of tiny pink shrimp drifting in the open water. Blades pass straight through them: scoop them up with a bucket instead. Nearly everything in the sea eats them, the great whales most of all.'],
 whale:['Open Sea and Sargasso Drift','The largest creature in the sea, often with a calf at its side. Great whales cruise far below, rise to blow at the surface, and dive again. Nothing you carry can harm one.'],
 great_white:['Open Sea and Stone Hills','The terror of the open water. A great white hunts swimmers, and will ram the hull of a ship passing over it.'],
 sea_turtle:['The Shallows, Seagrass Meadows and Sargasso Drift','An old, patient swimmer that grazes the seagrass and paddles up for air now and then.'],
 crab:['Island beaches and the shallow seafloor','A small red crab that scuttles sideways and pinches if cornered. Its meat is good cooked.'],
 small_fry:['Desert oases and shallow pools','Tiny fish, caught with a jar. Release one into water and it is yours: feed it dates and two will have young, more often than other fish and often in rare colours.'],
 nibbler:['Undergrowth pools','A small orange fish that glows softly in the murky water. Nibblers gather in loose shoals and make easy prey for strikers. Wild ones glow the colour of their hall: orange, red, yellow, green or blue. Kept fish feed and breed on lumi fruit. Their young mix their parents\' colours the way paint does: red and yellow make orange, yellow and blue make green. Purple, pink and, rarest of all, white only ever come from mixing, and a few pairs of opposite colours are said to cancel out into white.'],
 longeye:['Undergrowth pools','A long, gar-like fish with a single stretched eye along its head. It sees a swimmer coming from far off and is quick to spit out a hook. Kept longeyes feed and breed on lumi fruit, and can glow in the same rare colours as nibblers.'],
 striker:['Undergrowth pools','A stubby ambush hunter that dims its glow and hides in the weed, then shoots up to bite whatever passes. It will even bite a swimmer, then realise its mistake and dart away. A kept striker will eat nothing you drop in: put a live nibbler in its tank and it will ambush it, and a striker that has fed is ready to breed.'],
 lantern_fly:['The Undergrowth','A huge, slow moth-like insect with a glowing abdomen. It coasts through the dark and rests hanging beneath the vines.'],
 ammonite:['Undergrowth pools','A coiled shellfish that glows orange as it drifts along the bottom, puffing itself forward with little jets.'],
 glow_moth:['The Undergrowth','A soft-winged moth that glows the same colour as the hall it lives in. Catch the dust from its wings to make a Moth Lamp.'],
 bloom_mother:['The Heart of the Undergrowth','An enormous flower rooted in a pink-lit chamber beside the largest Undergrowth hall. She spits spore pods, lashes with her vines and grows trap jaws. Cut her down for a Bloom Heart, which permanently raises your health.'],
 ug_heart:['Every Undergrowth hall','A huge glowing seed core hanging from the ceiling of each Undergrowth hall. Blades glance off it: burn it with a Molotov (best, as it keeps burning), blast it with a bomb or shoot it. Kill it and its whole hall withers. Destroy four to wither the Undergrowth Barrier below.'],
 seeker:['Undergrowth halls and the Barrier','A glowing insect sent by an Undergrowth Heart. It drops from the ceiling, hovers out of reach, then darts in to sting. Drops Glow Moth Dust.'],
 enforcer:['Undergrowth halls and the Barrier','A slow, tough knot of vines and glowing seed pods that rises out of the ground to defend an Undergrowth Heart. It lashes with vine whips up close and hurls root spikes at anyone out of reach. Drops seed pods and plant fiber, or charcoal if burned.'],
 spore_pod:['The Heart of the Undergrowth','A pink pod spat by the Bloom Mother. It bursts on landing in a cloud of poisonous spores.'],
 trap_jaw:['The Undergrowth','A carnivorous plant shaped like a bear trap. Step on one and it snaps shut on your feet, then lashes at you with its vines until you cut it down. Its vines are tough enough to make a Grappler.'],
};
// ---------------- flora ----------------
// [key, name, kind, blocks that reveal it, found in, description]
const FLORA=[
 ['oak','Oak Tree','tree',['oak_log','oak_leaves'],'Forests and plains','The everyday tree of the temperate lands. Its logs make oak planks, and its leaves now and then drop an apple or a sapling.'],
 ['birch','Birch Tree','tree',['birch_log','birch_leaves'],'Forests','A slender white-barked tree with bright leaves. Birch planks are pale and smooth, good for bright rooms.'],
 ['pine','Pine Tree','tree',['pine_log','pine_leaves'],'Tundra and mountains','A tall evergreen that keeps its needles through the worst winters. Its planks are a warm, darker brown.'],
 ['palm','Palm Tree','tree',['palm_log','palm_leaves'],'Beaches and deserts','A leaning trunk topped with broad fronds. Its wood makes palm planks.'],
 ['date_palm','Date Palm','tree',['date_palm_log','date_fronds','date_fronds_up','date_fronds_dl','date_fronds_dr','date_cluster'],'Desert oases','A tall, scaly trunk crowned with long arching fronds. Clusters of ripe dates hang beneath the crown, the only place dates grow. A sapling takes root only in sand right beside water. Its wood makes palm planks.'],
 ['jungle','Jungle Tree','tree',['jungle_log','jungle_leaves'],'Jungles','A towering hardwood that forms the jungle canopy. Its reddish planks make striking floors and doors.'],
 ['mangrove','Mangrove Tree','tree',['mangrove_log','mangrove_leaves'],'Swamps','A tree that stands in the water on tangled roots. Its dark planks are tough, and its wood burns into good charcoal.'],
 ['grass','Tall Grass','plant',['tall_grass'],'Forests and plains','Ordinary grass, swaying in the breeze. Cut it for plant fiber, the start of rope and string.'],
 ['prairie','Prairie Grass','plant',['prairie_tallgrass'],'Plains','Long golden grass that ripples across the prairie where the buffalo graze.'],
 ['swampgrass','Swamp Grass','plant',['swamp_tallgrass'],'Swamps','Coarse, dark grass that crowds the muddy banks of the swamp.'],
 ['beachgrass','Dried Beach Grass','plant',['beach_grass'],'Beaches','Sun-bleached tufts that cling to the sand along the coast.'],
 ['flowers','Wildflowers','plant',['flower_red','flower_yellow','flower_blue'],'Forests and plains','Red, yellow and blue blooms scattered through the meadows. Pretty, and handy for dyes and decoration.'],
 ['berry','Berry Bush','plant',['berry_bush'],'Forests','A low bush heavy with red berries, a quick snack and a fox\'s favourite treat.'],
 ['mushroom','Mushroom','plant',['mushroom_plant'],'Forests and caves','A red-capped mushroom that grows in the shade. Edible, and useful in stews and potions.'],
 ['glowshroom','Glowshroom','plant',['glowshroom'],'Deep caves','A mushroom that glows soft blue in the dark. Carry one for a little light, even underwater.'],
 ['apple_tree','Apple Tree','tree',['apple_log','apple_leaves'],'Forests','A short, round orchard tree. Its leaves often shake loose an apple, and its reddish wood makes apple planks.'],
 ['mango_tree','Mango Tree','tree',['mango_log','mango_leaves'],'Jungles','A broad jungle tree hung with golden mangoes, sweeter and more filling than an apple.'],
 ['pear_tree','Pear Tree','tree',['pear_log','pear_leaves'],'Jungles','A tall, narrow fruit tree. Pears fall from its leaves, and its pale wood makes pear planks.'],
 ['fern','Fern','plant',['fern'],'Jungles','Feathery fronds that carpet the jungle floor. Cut them for plant fibre.'],
 ['orchid','Orchid','plant',['orchid'],'Jungles','A rare violet bloom hidden among the ferns.'],
 ['lily_pad','Lily Pad','plant',['lily_pad'],'Jungle ponds','Round leaves floating on still jungle water, some with a pink flower.'],
 ['cave_bloom','Cave Bloom','plant',['cave_bloom'],'Jungle caves','A violet flower that glows faintly in the lush caves under the jungle.'],
 ['moss','Moss','plant',['moss_carpet','moss_block'],'Jungle caves','Soft green moss covering the floors and walls of jungle caves.'],
 ['vine','Vine','plant',['vine'],'Jungles','Green creepers hanging from the jungle canopy. Cut them for plant fiber.'],
 ['cactus','Cactus','plant',['cactus'],'Deserts','A spiny column that stores water in the driest places. Mind the needles.'],
 ['deadbush','Dead Bush','plant',['dead_bush'],'Deserts','A dry, twiggy shrub. Break it for sticks.'],
 ['pear','Prickly Pear','plant',['prickly_pear_plant'],'Deserts','A paddle-shaped cactus that bears sweet fruit, if you can get past the spines.'],
 ['aloe','Aloe','plant',['aloe_plant'],'Deserts and oases','A fleshy desert plant whose soothing sap is brewed into the fire resistance potion.'],
 ['onion','Wild Onion','plant',['wild_onion','onion_crop_0','onion_crop_1','onion_crop_2','onion_crop_3'],'Plains and forests','A wild onion with round purple flower heads. Pick it for onion seeds to grow your own.'],
 ['carrot','Wild Carrot','plant',['wild_carrot','carrot_crop_0','carrot_crop_1','carrot_crop_2','carrot_crop_3'],'Plains and forests','Feathery leaves over a thin wild root. Its seeds grow into proper carrots on farmland.'],
 ['wheat','Wheat','plant',['wheat_crop_0','wheat_crop_1','wheat_crop_2','wheat_crop_3'],'Farmland','A golden grain grown from wheat seeds on tilled soil. Grind it into flour for dough and bread.'],
 ['hemp','Hemp','plant',['wild_hemp','hemp_crop_0','hemp_crop_1','hemp_crop_2','hemp_crop_3'],'Jungles','A tall plant with fan-shaped leaves. Its fibers spin into cloth, and its seeds grow on farmland.'],
 ['cattail','Cattail','plant',['cattail'],'Swamps','Tall reeds with brown, sausage-shaped heads that grow at the water\'s edge.'],
 ['swamp_reeds','Tall Swamp Grass','plant',['swamp_reeds_low','swamp_reeds_top'],'Swamps','Dark olive sedge that grows taller than a person, topped with brown seed spikes. Cut it for plant fiber.'],
 ['pitcher','Pitcher Plant','plant',['pitcher_plant'],'Swamps','A meat-eating plant: insects slip into its red, cup-shaped leaves and drown in the liquid inside. Pick it to plant elsewhere.'],
 ['marigold','Marsh Marigold','plant',['marsh_marigold'],'Swamps','Bright yellow flowers that thrive in wet, muddy ground, among the first to bloom in the swamp.'],
 ['smoss','Hanging Moss','plant',['spanish_moss'],'Swamps','Grey-green strands that trail from mangrove branches like old beards. Sometimes gives plant fiber.'],
 ['dry_grass','Dry Grass','plant',['dry_grass'],'Oases','Sun-bleached tufts on the sand around desert pools. Sometimes gives plant fiber.'],
 ['dry_fern','Dry Fern','plant',['dry_fern'],'Oases','Tough, sun-browned ferns that grow right at the water\'s edge. Sometimes gives plant fiber.'],
 ['duckweed','Duckweed','plant',['duckweed'],'Swamp pools','Tiny floating leaves that spread into a green skin over still swamp water.'],
 ['seagrass','Seagrass','plant',['seagrass'],'Ocean floor','Short green blades that carpet the shallow seafloor and sway with the current.'],
 ['kelp','Tall Seaweed','plant',['kelp','kelp_top'],'Ocean floor','Long ribbons of seaweed rising from the seabed. Salt and dry it at a prep table for a plentiful, if unfilling, snack.'],
 ['coral','Coral','plant',['coral_red','coral_pink','coral_yellow','coral_purple'],'Ocean floor','Branch, brain, fan and tube corals in bright colours. Collect them to decorate your own reef.'],
 ['lumi_vine','Lumi Fruit','plant',['lumi_vine'],'The Undergrowth','A rare glowing orange fruit hanging from the Undergrowth vines. Eating one lets you see further in the dark for a few minutes.'],
 ['glow_kelp','Glowweed','plant',['glow_kelp','glow_kelp_pods'],'Undergrowth pools','Dense weed on the pool floors. Some stalks carry clusters of oily, glowing seed pods; three pods and a jar make Bio-Oil.'],
 ['ember_bloom','Ember Bloom','plant',['ember_bloom'],'The Undergrowth','A small flower that glows like a coal. It lights the mossy ground between the Undergrowth pools.'],
 ['glowcap','Giant Glowcap','plant',['glowcap','glowcap_stem'],'The Undergrowth','A towering mushroom with a pale stem and a wide violet cap freckled with glowing spots. You can stand on the cap.'],
 ['hanging_roots','Hanging Roots','plant',['hanging_roots','root_bulb'],'The Undergrowth','Roots that dangle from the Undergrowth ceiling, some ending in a glowing bulb.'],
 ['spore_puff','Spore Puff','plant',['spore_puff'],'The Undergrowth','A cluster of glowing puffballs. The orange motes drifting through the Undergrowth air come from these.'],
 ['reef_corals','Reef Coral','plant',['brain_coral_block','tube_coral_block','fire_coral_block','star_coral_block','sea_fan','sea_fan_red','staghorn','tube_sponge','tube_sponge_yellow','anemone','anemone_green'],'The Shallows','The living reefs of the Shallows: mounds of brain, tube, fire and star coral, crowned with sea fans, staghorn, sponges and anemones.'],
['giant_clam','Giant Clam','plant',['giant_clam'],'Reefs and the deep floor','A huge clam that lies open on the seafloor. Break it for the pearl inside.'],
['vent','Hydrothermal Vent','plant',['vent','tube_worms'],'Open Sea and Stone Hills, deep floor','Hot chimneys of black rock on the deep floor, ringed with red-plumed tube worms and veins of sulphur.'],
['island_plants','Island Plants','plant',['beach_grass','hibiscus','hibiscus_yellow','sea_grape_bush','coconut_cluster'],'Islands','Beach grass, hibiscus, sea grape bushes and coconuts hanging under the palms. Sea grapes and coconuts are good to eat.'],
['giant_kelp','Giant Kelp','plant',['giant_kelp','giant_kelp_top','giant_kelp_red','giant_kelp_red_top','giant_kelp_yellow','giant_kelp_yellow_top'],'Kelp Forest','Towering stalks that climb from the seafloor almost to the surface. About one in thirty grows red, and as many golden.'],
['kelp_pod','Giant Kelp Pod','plant',['kelp_pod','giant_kelp_seed'],'Kelp Forest','A glowing amber float on a Giant Kelp stalk. Break it for a Giant Kelp Seed: plant it on the seafloor and a new stalk climbs toward the surface, or press two into a jar at a workbench for Bio-Oil.'],
['bleached_coral','Bleached Coral','plant',['bleached_coral','bleached_brain'],'Coral Graveyard','Coral that died long ago and turned white as bone. Whole fields of it lie in the Coral Graveyard.'],
['sargassum','Sargassum','plant',['sargassum'],'Sargasso Drift','Mats of golden weed floating on the surface, thick enough to stand on. Ships that drift into it are often never seen again.'],
['glow_coral','Glow Coral','plant',['glow_coral'],'Undergrowth pools','A branching coral that glows teal on the gravel at the bottom of the Undergrowth pools.'],
 ['thornbloom','Thornbloom','plant',['thornbloom'],'The Tangled Undergrowth','A spiny shrub with dim green-glowing buds. Walking through one tears at your legs.'],
 ['bog_lantern','Bog Lantern','plant',['bog_lantern'],'The Mire Undergrowth','A swollen pod on a short stalk, glowing a dim red over the black mud.'],
 ['frost_lily','Frost Lily','plant',['frost_lily'],'The Frozen Undergrowth','A pale blue lily that blooms on snow and ice, cold to the touch.'],
 ['heart_bloom','Heartbloom','plant',['heart_bloom'],'The Heart of the Undergrowth','A pink flower that grows only in the Bloom Mother\'s chamber.'],
];
// the recoloured plants of each kind of Undergrowth count as the same plant
for(const f of FLORA)for(const k of f[3].slice())if(UGGLOW.includes(k))for(const fl of UGFLAV)if(fl.k)f[3].push(k+'_'+fl.k);
const FLORA_BY=new Map();for(const f of FLORA)for(const k of f[3])if(BID[k]!=null)FLORA_BY.set(BID[k],f);
function floraIcon(f){return f[2]==='tree'?treeIconURL(BID[f[3][0]],BID[f[3][1]]):blockIconURL(BID[f[3].length>1&&/crop/.test(f[3][f[3].length-1])&&!/wild/.test(f[3][0])?f[3][3]:f[3][0]])}
function floraScan(){const p=G.player,W=G.world;if(!G.stats.flora)G.stats.flora=[];const seen=G.stats.flora;const cx=Math.floor((p.x+6)/TS),cy=Math.floor((p.y+20)/TS);
 for(let y=cy-12;y<=cy+12;y++)for(let x=cx-20;x<=cx+20;x++){const f=FLORA_BY.get(W.get(x,y));if(f&&!seen.includes(f[0])){seen.push(f[0]);toast('book',`New Index entry: ${f[1]}`,'mob')}}}
const PORT=new Map();function portrait(type){if(!PORT.has(type)){let url='';try{url=drawMobPortrait(type)}catch(e){url=''}PORT.set(type,url)}return PORT.get(type)}

// ---------------- tech tree ----------------
let TREE=null;
function buildTree(){const byOut=new Map();R.forEach(r=>{if(!byOut.has(r.out))byOut.set(r.out,[]);byOut.get(r.out).push(r)});
 const depth=new Map(),busy=new Set();
 const dep=k=>{if(k==='WATER'||k==='SALTWATER')return 0;if(depth.has(k))return depth.get(k);const rs=byOut.get(k);if(!rs||busy.has(k)){depth.set(k,0);return 0}busy.add(k);let d=0;for(const i in rs[0].inp)if(i!==k)d=Math.max(d,dep(i));busy.delete(k);depth.set(k,d+1);return d+1};
 for(const k of byOut.keys())dep(k);
 const kids=new Map(),addKid=(p,c)=>{if(!kids.has(p))kids.set(p,[]);if(!kids.get(p).includes(c))kids.get(p).push(c)};
 for(const[k,rs]of byOut){const inp=Object.keys(rs[0].inp).map(i=>i==='oak_planks'?'planks':i).filter(i=>i!=='WATER'&&i!=='SALTWATER'&&i!==k);if(!inp.length)continue;
  inp.sort((a,b)=>(dep(b)-dep(a))||((a==='planks'||a==='rope')-(b==='planks'||b==='rope')));addKid(inp[0],k)}
 const size=k=>(kids.get(k)||[]).reduce((n,c)=>n+1+size(c),0);
 const roots=[...kids.keys()].filter(k=>!byOut.has(k)||dep(k)===0).sort((a,b)=>size(b)-size(a));
 TREE={byOut,kids,roots}}
function nodeHTML(k,lvl){const kids=(TREE.kids.get(k)||[]).slice().sort((a,b)=>(IT[a]?.n||a).localeCompare(IT[b]?.n||b));
 const rs=TREE.byOut.get(k),unl=rs?rs.some(recipeUnlocked)||has(k):has(k);const name=unl?(ANYNAME[k]||IT[k]?.n||k):'???';
 let tipT;if(rs){const r=rs[0];const parts=Object.entries(r.inp).map(([i,n])=>has(i)?`${n} ${esc(ANYNAME[i]||IT[i]?.n||i)}`:`${n} ???`).join(', ');tipT=unl?`<b>${esc(name)}</b><br>Made from ${parts}${r.st!=='none'?' at '+esc(stationName(r.st)):''}`:`<b>Locked</b><br>Needs ${parts}`}else tipT=unl?`<b>${esc(name)}</b><br>A raw material`:'<b>Not found yet</b><br>Gather it in the world to reveal it';
 const icon=`<span class="tn-ic${unl?'':' lk'}"><img src="${iconURL(IT[k]?k:'planks')}" alt="">${unl?'':'<b>?</b>'}</span>`;
 const row=`<span class="tn${unl?'':' lk'}" data-tip="${tipT.replace(/"/g,'&quot;')}">${icon}${esc(name)}</span>`;
 return`<li>${row}${kids.length?`<ul>${kids.map(c=>nodeHTML(c,lvl+1)).join('')}</ul>`:''}</li>`}
function stationName(s){return{workbench:'a Workbench',furnace:'a Furnace',anvil:'an Anvil',forge:'a Forge',star_altar:'a Star Altar',prep_table:'a Prep Table'}[s]||s}

// ---------------- crafting stations and the pickaxe ladder ----------------
const STATIONS=[
 ['engineering_table','The diving bench. Makes Dive Suits in copper, iron and steel (the helmet holds your air; the whole suit sets how deep you can go), Dive Lights, Flares, the Compass, Beacons, Air Pumps and Air Hoses.'],
 ['shipwright_table','Where ships are made. Two blocks wide. Makes nails, chain, sails, masts, hull plating, treated planks, cargo holds, the helm, anchor and capstan, and the Shipwright\'s Hammer that welds a finished hull into a ship. Planks used here repair a damaged hull.'],
 ['workbench','The heart of any camp. Turns wood into planks, tools, weapons, furniture, walls, chests and doors, and builds the other stations.'],
 ['prep_table','A kitchen counter. Cooks real meals from meat, fish, vegetables and fruit, and prepares fish straight from a bucket.'],
 ['furnace','Melts raw ore into ingots, bakes clay into bricks, sand into glass, and cooks meat over the fire. It only works while lit: right click it with fuel (logs, coal, charcoal, gel, plant matter or bio-oil).'],
 ['anvil','Hammers copper, bronze, iron and gold ingots into stronger pickaxes, axes, swords and armor.'],
 ['forge','A hotter, heavier furnace. Gets more ingots out of raw ore, makes steel, and works the deep metals. Burns only coal, charcoal or bio-oil: right click it with fuel to light it.'],
 ['star_altar','An altar for the rarest materials. Shapes celestium and infernite, the strongest metals there are.']];
const MINE_SKIP=/statue|warp_pillar|chest|^raw_|bricks|carved|^obsidian_bricks|spikes|stalact|stalag|icicle|ice_spike|block$|_altar|anvil|forge|furnace/;
function stationsHTML(){
 const cards=STATIONS.map(([k,d])=>{const u=has(k),r=R.find(q=>q.out===k),n=R.filter(q=>q.st===k).length;
  const made=r?Object.entries(r.inp).map(([i,c])=>`${c} ${has(i)||u?esc(ANYNAME[i]||IT[i]?.n||i):'???'}`).join(', ')+(r.st!=='none'?' at '+esc(stationName(r.st)):''):'';
  const ex=u?R.filter(q=>q.st===k&&recipeUnlocked(q)).slice(0,6).map(q=>`<img src="${iconURL(q.out)}" alt="" title="${esc(IT[q.out]?.n||q.out)}">`).join(''):'';
  return`<div class="cx-st${u?'':' lk'}"><span class="tn-ic${u?'':' lk'}" style="width:48px;height:48px;flex:none"><img src="${iconURL(k)}" alt="" style="width:48px;height:48px">${u?'':'<b>?</b>'}</span><div><h3>${u?esc(IT[k].n):'???'}</h3>
   <p>${u?esc(d):'Not built yet. Its recipe shows here once you have the materials.'}</p><p class=mut>Built from ${made}</p>${u?`<p class=mut>${n} recipes${ex?' · '+ex:''}</p>`:''}</div></div>`}).join('');
 // which pickaxe breaks what: each tier, and the rock and ore it opens up
 const rows=TIERS.map((t,i)=>{const pk=t.k+'_pickaxe',u=has(pk),prev=i?TIERS[i-1].p:0,same=i&&t.p===prev;
  const seenN=new Set(),blocks=same?[]:B.filter(b=>b&&b.k&&b.p===t.p&&b.p>0&&!MINE_SKIP.test(b.k)&&b.n&&!seenN.has(b.n)&&seenN.add(b.n));
  const names=blocks.map(b=>`<span class=mn><img src="${blockIconURL(BID[b.k])}" alt="">${esc(b.n)}</span>`).join('');
  if(!u)return`<tr class=lk><td><span class=tn><span class="tn-ic lk"><img src="${iconURL(pk)}" alt=""><b>?</b></span>???</span></td><td>???</td><td><span class=mut>Locked: craft this pickaxe to see what it can break</span></td></tr>`;
  return`<tr><td><span class=tn><span class=tn-ic><img src="${iconURL(pk)}" alt=""></span>${esc(t.n)}</span></td><td>${esc(stationName(t.st).replace(/^an? /,''))}</td>
   <td>${same?`<span class=mut>Same as ${esc(TIERS[i-1].n)}: breaks it faster</span>`:names||(i?'<span class=mut>Nothing new: the strongest pickaxes, and the fastest digging</span>':'<span class=mut>Dirt, sand, wood and other soft blocks</span>')}</td></tr>`}).join('');
 return`<p class=mut>Every station unlocks its own recipes. Stand near one while crafting to use it.</p><div class=cx-sts>${cards}</div>
  <h2 class=cx-h>Pickaxe ladder</h2><p class=mut>A pickaxe breaks anything on its own row and every row above it. Rock that's too hard still breaks, slowly, but drops nothing. Each new pickaxe you craft reveals its row.</p>
  <table class=cx-tier><tr><th>Pickaxe</th><th>Made at</th><th>Can now mine</th></tr>${rows}</table>`}

// ---------------- the Index window ----------------
let box=null,tab='mobs',sel=null,fsel=null;
export const indexOpen=()=>!!box&&!box.classList.contains('hidden');
const CX_CSS='.cx-sts{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:10px;margin:10px 0 18px}.cx-st{display:flex;gap:12px;padding:12px;background:#211a36;border:2px solid #3a3058}.cx-st.lk{background:#17122a;color:#6a6282}.cx-st h3{margin:0 0 4px;font-size:17px}.cx-st p{margin:0 0 5px;font-size:14px;line-height:1.4}.cx-st .mut img{width:20px;height:20px;image-rendering:pixelated;vertical-align:middle;margin-right:2px}.cx-h{font-size:19px;margin:6px 0 4px}.cx-tier{width:100%;border-collapse:collapse;font-size:14px;margin-top:8px}.cx-tier th{text-align:left;color:var(--mut);font-weight:600;padding:6px 8px;border-bottom:2px solid #3a3058}.cx-tier td{padding:7px 8px;border-bottom:1px solid #2e2648;vertical-align:top}.cx-tier td:first-child{white-space:nowrap}.cx-tier tr.lk td:first-child{color:#8a82a2}.cx-tier .mn{display:inline-flex;align-items:center;gap:4px;margin:0 10px 4px 0;white-space:nowrap}.cx-tier .mn img{width:18px;height:18px;image-rendering:pixelated}';
export function openIndex(){if(!box){const st=document.createElement('style');st.textContent=CX_CSS;document.head.appendChild(st);box=document.createElement('div');box.id='codex';box.className='hidden';document.body.appendChild(box);
  box.addEventListener('mousedown',e=>{e.stopPropagation();const t=e.target.closest('[data-ct]');if(t){tab=t.dataset.ct;render();return}const m=e.target.closest('[data-mob]');if(m){sel=m.dataset.mob;render();return}const fl=e.target.closest('[data-fl]');if(fl){fsel=fl.dataset.fl;render();return}if(e.target.closest('[data-cx]'))closeIndex()});
  box.addEventListener('wheel',e=>e.stopPropagation(),{passive:true})}
 box.classList.remove('hidden');sfx('click');render()}
export function closeIndex(){if(box)box.classList.add('hidden')}
function render(){const seen=new Set(G.stats.seen||[]),types=Object.keys(MOB),found=types.filter(t=>seen.has(t)).length;
 if(!TREE)buildTree();const unl=R.filter(recipeUnlocked).length;
 let body='';
 if(tab==='mobs'){if(!sel||!seen.has(sel))sel=types.find(t=>seen.has(t))||null;
  const grid=types.map(t=>{const s=seen.has(t);return`<button class="cx-m${s?'':' lk'}${t===sel?' on':''}" ${s?`data-mob="${t}"`:''} title="${s?esc(MOB[t].n):'Undiscovered'}">${s&&portrait(t)?`<img src="${portrait(t)}" alt="">`:'<b>?</b>'}<span>${s?esc(MOB[t].n):'???'}</span></button>`}).join('');
  let det='<p class=mut>Get close to a creature to add it to the Index.</p>';
  if(sel){const d=MOB[sel],L=LORE[sel]||['Unknown',''];const kind=d.passive?'Passive':d.animal&&!d.dmg?'Passive':d.animal?'Neutral':'Hostile';
   const drops=(d.drops||[]).map(([k,a,b,ch])=>`${esc(IT[k]?.n||k)}${ch<1?` (${Math.round(ch*100)}%)`:''}`).join(', ')||'Nothing';
   det=`<div class=cx-head>${portrait(sel)?`<img src="${portrait(sel)}" alt="">`:''}<div><h2>${esc(d.n)}</h2><span class="cx-tag ${kind.toLowerCase()}">${kind}</span></div></div>
    <dl><dt>Found in</dt><dd>${esc(L[0])}</dd><dt>Health</dt><dd>${d.hp}</dd>${d.dmg?`<dt>Damage</dt><dd>${d.dmg}</dd>`:''}<dt>Drops</dt><dd>${drops}</dd></dl><p class=lore>${esc(L[1])}</p>`}
  body=`<div class=cx-mobs><div class=cx-grid>${grid}</div><div class=cx-det>${det}</div></div>`}
 else if(tab==='flora'){const fs=new Set(G.stats.flora||[]);if(!fsel||!fs.has(fsel))fsel=FLORA.find(f=>fs.has(f[0]))?.[0]||null;
  const grid=FLORA.map(f=>{const s=fs.has(f[0]);return`<button class="cx-m${s?'':' lk'}${f[0]===fsel?' on':''}" ${s?`data-fl="${f[0]}"`:''} title="${s?esc(f[1]):'Undiscovered'}">${s?`<img src="${floraIcon(f)}" alt="" class="${f[2]}">`:'<b>?</b>'}<span>${s?esc(f[1]):'???'}</span></button>`}).join('');
  let det='<p class=mut>Walk near a tree or plant to add it to the Index.</p>';const f=FLORA.find(x=>x[0]===fsel);
  if(f)det=`<div class=cx-head><img src="${floraIcon(f)}" alt="" class="${f[2]}"><div><h2>${esc(f[1])}</h2><span class="cx-tag passive">${f[2]==='tree'?'Tree':'Plant'}</span></div></div><dl><dt>Found in</dt><dd>${esc(f[4])}</dd></dl><p class=lore>${esc(f[5])}</p>`;
  body=`<div class=cx-mobs><div class=cx-grid>${grid}</div><div class=cx-det>${det}</div></div>`}
 else if(tab==='stations')body=stationsHTML();
 else body=`<p class=mut>Raw materials run down the left; follow each line right to see what they turn into. Gray entries marked ? are still locked: pick up their ingredients to reveal them. Hover an entry to see its recipe.</p><div class=htwrap><ul class=htree>${TREE.roots.map(k=>nodeHTML(k,0)).join('')}</ul></div>`;
 const sc=box.querySelector('.cx-body')?.scrollTop||0;
 box.innerHTML=`<div class=cx-top><h1>${BOOK} Index</h1><div class=tabs><button data-ct=mobs class="${tab==='mobs'?'on':''}">Creatures <small>${found}/${types.length}</small></button><button data-ct=flora class="${tab==='flora'?'on':''}">Flora <small>${(G.stats.flora||[]).length}/${FLORA.length}</small></button><button data-ct=stations class="${tab==='stations'?'on':''}">Stations <small>${STATIONS.filter(s=>has(s[0])).length}/${STATIONS.length}</small></button><button data-ct=tree class="${tab==='tree'?'on':''}">Tech Tree <small>${unl}/${R.length}</small></button></div><button class=cx-x data-cx aria-label="Close">✕</button></div><div class=cx-body>${body}</div>`;
 box.querySelector('.cx-body').scrollTop=sc}
