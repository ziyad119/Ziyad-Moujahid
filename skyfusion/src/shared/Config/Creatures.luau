--[[
	Catalogue des créatures (toutes originales, brainrots compris).
	Chaque ligne : { id, nom, morphologie, couleur principale, secondaire, accent, { détails } }
	Morphologies et détails : voir CreatureFactory.
	Le revenu et la force viennent de la rareté, avec +4 % par position dans la liste.
]]
local Rarities = require(script.Parent.Rarities)

local Creatures = {}

local raw = {
	Common = {
		{ "nuagin", "Nuagin", "blob", "FFFFFF", "CFE9FF", "5CC8FF", { "ears", "tail" } },
		{ "pouflon", "Pouflon", "bird", "FFE9B8", "FFFFFF", "FF9A3C", { "tuft" } },
		{ "cailloupi", "Cailloupi", "golem", "A7AEB8", "838B97", "6FD36B", { "leaf" } },
		{ "mousselin", "Mousselin", "quad", "8FD66B", "C9F2A0", "4E9A3A", { "ears", "leaf" } },
		{ "gouttalo", "Gouttalo", "blob", "5DB9FF", "BFE6FF", "2A6FD6", { "tuft" } },
		{ "brindillo", "Brindillo", "bug", "9A6B43", "7FC75A", "F6D55C", { "antenna", "leaf" } },
		{ "plumiche", "Plumiche", "bird", "FFD84D", "FFF3B0", "FF7A45", { "tail" } },
		{ "champidou", "Champidou", "shroom", "F2594B", "FFF1DC", "FFFFFF", {} },
		{ "sablinou", "Sablinou", "quad", "E8C583", "FFE9BF", "B5793A", { "ears", "tail" } },
		{ "coquillon", "Coquillon", "fish", "FF9E80", "FFD9C7", "FF5E7A", {} },
		{ "vermicel", "Vermicel", "serpent", "FF9EC4", "FFD3E4", "E2528C", { "antenna" } },
		{ "tournebille", "Tournebille", "blob", "FFA23F", "FFD9A0", "D9541E", { "antenna" } },
		{ "ventolin", "Ventolin", "wisp", "BFF3EE", "FFFFFF", "49C9C0", {} },
		{ "grelotin", "Grelotin", "bug", "FFCF33", "3B3350", "FFFFFF", { "antenna" } },
		{ "feuillard", "Feuillard", "quad", "D9772E", "FFD9A8", "6FA83A", { "leaf", "tail" } },
		{ "bullotin", "Bullotin", "jelly", "A8E4FF", "E3F8FF", "5FA8FF", {} },
		{ "argilou", "Argilou", "golem", "C9744A", "E6A27C", "7A3E23", { "tuft" } },
		{ "pepinot", "Pépinot", "shroom", "7BC950", "F4FFE0", "D8F06A", { "leaf" } },
		{ "zephyrin", "Zéphyrin", "bird", "4FD0C5", "D2FFF7", "FFCB45", { "tuft", "tail" } },
		{ "lanternin", "Lanternin", "wisp", "FFD37A", "FFF3CF", "FF8A2B", { "flame" } },
	},
	Rare = {
		{ "braisille", "Braisille", "quad", "FF6B35", "FFD166", "FFE66D", { "ears", "flame" } },
		{ "givrinou", "Givrinou", "quad", "9ADCFF", "FFFFFF", "3F8CFF", { "horns", "tail" } },
		{ "corallix", "Corallix", "fish", "FF5D8F", "FFD1DC", "FFE66D", { "spikes" } },
		{ "electroude", "Électroude", "blob", "FFE03A", "FFF6A8", "3A4BFF", { "horns", "shards" } },
		{ "mentholiane", "Mentholiane", "serpent", "52E3A4", "D3FFE9", "0E8F6A", { "leaf" } },
		{ "scarabrille", "Scarabrille", "bug", "2FBF9B", "FFC93C", "FFFFFF", { "horns", "gem" } },
		{ "ombrelune", "Ombrelune", "jelly", "7C5CFF", "C9BBFF", "FFE27A", { "gem" } },
		{ "turbinet", "Turbinet", "drone", "7F95B5", "D5E1F2", "33D1FF", { "antenna" } },
		{ "rocafleur", "Rocafleur", "golem", "8792A5", "FF86B3", "FFE27A", { "leaf", "gem" } },
		{ "pyroplume", "Pyroplume", "bird", "FF4B3E", "FFB347", "FFF07C", { "tuft", "flame" } },
		{ "nacrelin", "Nacrelin", "fish", "F2E6FF", "BFD9FF", "FF9ECF", { "gem" } },
		{ "ronceval", "Ronceval", "quad", "3F7D4B", "8BCB63", "FF5E7A", { "spikes", "tail" } },
		{ "bouldefoudre", "Bouldefoudre", "wisp", "5B8CFF", "E0EBFF", "FFF04D", { "shards" } },
		{ "mycolux", "Mycolux", "shroom", "28C7B7", "E5FFFB", "B5FF5A", { "antenna" } },
		{ "tourbillard", "Tourbillard", "serpent", "4BA3FF", "CDE6FF", "FFFFFF", { "horns" } },
		{ "cuivrelin", "Cuivrelin", "drone", "C97B3D", "FFD09B", "4DF0C0", { "gem" } },
		{ "pollenia", "Pollénia", "bug", "FF9EDB", "FFF3B0", "FFC93C", { "antenna", "tail" } },
		{ "glacipic", "Glacipic", "golem", "7FC8F8", "E8F7FF", "2D6BFF", { "spikes" } },
	},
	Epic = {
		{ "volcanard", "Volcanard", "quad", "43303A", "FF5A1F", "FFC53A", { "spikes", "flame" } },
		{ "aurorion", "Aurorion", "bird", "3EE6B0", "8B7CFF", "FFFFFF", { "tail", "halo" } },
		{ "obsidor", "Obsidor", "golem", "2B2440", "5C4B8A", "FF4FD8", { "horns", "gem" } },
		{ "mantareve", "Mantarêve", "fish", "4B3FA8", "9ED8FF", "FF9EF5", { "antenna", "tail" } },
		{ "viperuni", "Viperuni", "serpent", "A33BFF", "F0B8FF", "62FF8A", { "horns", "spikes" } },
		{ "hexabeille", "Hexabeille", "bug", "FFB81F", "2D2A4A", "66F0FF", { "crown", "antenna" } },
		{ "spectralin", "Spectralin", "wisp", "B9A7FF", "FFFFFF", "6C3CFF", { "mask", "shards" } },
		{ "draconuee", "Draconuée", "dragon", "D9F1FF", "FFFFFF", "49B6FF", { "horns" } },
		{ "pulsatron", "Pulsatron", "drone", "30364F", "8A93B8", "FF3D81", { "antenna", "ring" } },
		{ "sporalia", "Sporalia", "shroom", "B03BD9", "FFE0FF", "8DFF6A", { "shards" } },
		{ "medusoleil", "Médusoleil", "jelly", "FFB02E", "FFF0B8", "FF5C5C", { "halo" } },
		{ "cristallion", "Cristallion", "quad", "7DE3FF", "D9FAFF", "FF7BE5", { "crystal", "gem" } },
		{ "tempestral", "Tempestral", "bird", "3C4E80", "A9C0FF", "FFF04D", { "horns", "shards" } },
		{ "magmatique", "Magmatique", "blob", "FF4A1C", "FFB13D", "4A1F24", { "horns", "flame" } },
		{ "asterion", "Astérion", "golem", "394B9E", "FFD86B", "FFFFFF", { "crown", "shards" } },
		{ "sirocobra", "Sirocobra", "serpent", "E0A84A", "FFF0C4", "E2483D", { "mask", "gem" } },
	},
	Legendary = {
		{ "solarion", "Solarion", "dragon", "FF9F1C", "FFE08A", "FF3D2E", { "horns", "flame" } },
		{ "leviaciel", "Léviaciel", "serpent", "1E78E6", "9FE3FF", "FFE27A", { "horns", "tail", "ring" } },
		{ "titanite", "Titanite", "golem", "55607A", "B7C6E5", "FFB02E", { "spikes", "gem", "ring" } },
		{ "phosphenix", "Phosphénix", "bird", "FF5B2E", "FFD54A", "FFFFFF", { "crown", "flame", "tail" } },
		{ "krakelune", "Krakelune", "jelly", "3D2C8D", "B8A6FF", "FFF2A8", { "crown", "shards" } },
		{ "chronobot", "Chronobot", "drone", "D8A53B", "FFF1C7", "2CE0FF", { "ring", "antenna" } },
		{ "foudralion", "Foudralion", "quad", "FFD23F", "FFF8D0", "4358FF", { "mane", "shards" } },
		{ "abyssaure", "Abyssaure", "fish", "0E4C78", "46C7E8", "FFEF6B", { "spikes", "horns" } },
		{ "scaravolt", "Scaravolt", "bug", "2E2F6E", "5D7CFF", "F8FF3D", { "horns", "shards" } },
		{ "flametoile", "Flamétoile", "wisp", "FF7A2E", "FFE9A8", "FF3D7F", { "flame", "crown" } },
		{ "borealynx", "Boréalynx", "quad", "C8F4FF", "7CF2C8", "8A6BFF", { "ears", "crystal", "tail" } },
		{ "gravitome", "Gravitome", "golem", "3A3358", "8D7BE0", "FF9F43", { "ring", "shards" } },
		{ "mycelarque", "Mycélarque", "shroom", "D9363E", "FFE9CF", "FFD23F", { "crown", "ring" } },
		{ "tempodrake", "Tempodrake", "dragon", "3D6CB9", "CFE4FF", "FFE84D", { "horns", "shards" } },
	},
	Mythic = {
		{ "ragnebule", "Ragnébule", "dragon", "6A1B9A", "FF6EC7", "7DF9FF", { "horns", "spikes", "shards" } },
		{ "eclipsor", "Éclipsor", "quad", "1C1B3A", "FFB84D", "FF5A36", { "mane", "halo" } },
		{ "hydrastre", "Hydrastre", "serpent", "0FA3B1", "B5FFE9", "FF5DA2", { "crown", "spikes", "ring" } },
		{ "nemesolaire", "Némésolaire", "bird", "FFB400", "FFF3C2", "D7263D", { "crown", "flame", "halo" } },
		{ "colosseve", "Colossève", "golem", "2E7D4F", "A8E063", "FFD166", { "leaf", "crystal", "ring" } },
		{ "singularion", "Singularion", "blob", "0B0B1E", "7A5CFF", "FF8A3D", { "ring", "shards", "horns" } },
		{ "oniropode", "Oniropode", "jelly", "FF7AC6", "FFE3F4", "6EF3FF", { "crown", "shards", "halo" } },
		{ "prismadon", "Prismadon", "dragon", "62E8FF", "FFFFFF", "FF6BD6", { "crystal", "gem" } },
		{ "necrolume", "Nécrolume", "wisp", "24364A", "B6FFCE", "3DFF8C", { "mask", "crown", "flame" } },
		{ "astrocerus", "Astrocérus", "quad", "3B2C85", "D6C9FF", "FFD86B", { "horns", "crystal", "shards" } },
		{ "mechanova", "Méchanova", "drone", "E8ECF5", "4C5879", "FF2E63", { "ring", "gem", "shards" } },
		{ "abyssombre", "Abyssombre", "fish", "141B34", "3E5C9A", "35FFD2", { "horns", "antenna", "tail" } },
	},
	Divine = {
		{ "seraphion", "Séraphion", "bird", "FFFFFF", "FFE9A8", "FFC93C", { "halo", "crown", "tail" } },
		{ "celestaure", "Célestaure", "quad", "F4F7FF", "BFD9FF", "FFD86B", { "horns", "halo", "mane" } },
		{ "aureolis", "Auréolis", "wisp", "FFF6D6", "FFFFFF", "FFB700", { "halo", "ring", "shards" } },
		{ "empyrion", "Empyrion", "dragon", "FFD86B", "FFFFFF", "FF7A45", { "horns", "halo", "flame" } },
		{ "solarchonte", "Solarchonte", "golem", "E9B949", "FFF5D1", "FFFFFF", { "halo", "crown", "gem" } },
		{ "lunadeesse", "Lunadéesse", "jelly", "DDE6FF", "FFFFFF", "9BB0FF", { "halo", "crown", "shards" } },
		{ "ethernion", "Éthernion", "serpent", "E6FFFB", "9AF5E5", "FFD86B", { "halo", "horns", "ring" } },
		{ "paradisiel", "Paradisiel", "bird", "FF9ECF", "FFF0F8", "FFD86B", { "halo", "tail", "shards" } },
		{ "zenithar", "Zénithar", "titan", "FFF3CF", "FFD86B", "5CC8FF", { "halo", "gem" } },
		{ "oraculis", "Oraculis", "drone", "FFFFFF", "D9C7FF", "8A6BFF", { "halo", "ring", "gem" } },
	},
	Secret = {
		{ "voidrake", "Voidrake", "dragon", "0C0A1E", "2C1E57", "B14DFF", { "horns", "spikes", "shards", "ring" } },
		{ "anomalie_zero", "Anomalie-Zéro", "blob", "101014", "F5F5F5", "FF004D", { "mask", "ring", "shards" } },
		{ "le_veilleur", "Le Veilleur", "wisp", "1A1A2E", "0F3460", "FFE600", { "mask", "halo", "shards" } },
		{ "nullosaure", "Nullosaure", "quad", "16161F", "3A3A52", "00F0FF", { "spikes", "crystal", "ring" } },
		{ "cryptolithe", "Cryptolithe", "golem", "1E2A2E", "34525B", "4DFFB8", { "crystal", "mask", "ring" } },
		{ "ombromega", "Ombroméga", "serpent", "120B1F", "43206B", "FF3DF2", { "horns", "crown", "shards" } },
		{ "paradoxon", "Paradoxon", "drone", "0E1224", "FFFFFF", "FF7B00", { "ring", "shards", "mask" } },
		{ "silencieux", "Silencieux", "jelly", "0A1628", "1F4E79", "A8F7FF", { "mask", "crown", "ring" } },
	},
	OG = {
		{ "skyfusion_prime", "Skyfusion Prime", "titan", "2BB3FF", "FFFFFF", "FF4F8B", { "wings", "crown", "ring", "shards" } },
		{ "roi_nuagin", "Roi Nuagin", "titan", "FFFFFF", "BFE3FF", "FFC93C", { "crown", "cape", "halo" } },
		{ "magmagor", "Magmagor Originel", "titan", "2A1519", "FF4A1C", "FFC53A", { "horns", "spikes", "flame", "wings" } },
		{ "cryomonarque", "Cryomonarque", "titan", "BDEBFF", "FFFFFF", "2F7BFF", { "crown", "crystal", "cape", "shards" } },
		{ "astrogenese", "Astrogenèse", "titan", "1A1446", "7C5CFF", "FFE27A", { "ring", "halo", "shards", "wings" } },
		{ "chromagnus", "Chromagnus Zéro", "titan", "FFFFFF", "1C1B3A", "FF2E9F", { "horns", "ring", "mask", "cape" } },
	},
}

-- Les brainrots : des objets absurdes avec des jambes. Ils sortent des Lucky Blocks comme les autres.
local brainrots = {
	Common = {
		{ "tostino", "Tostino Pattino", "toast", "C98B4B", "FFE3AE", "FF4B3E", {} },
		{ "cactino", "Cactino Pianino", "pianocactus", "4DB964", "E8FFD8", "FF5C9B", {} },
	},
	Rare = { { "fromagio", "Fromagio Turbino", "cheese", "FFC93A", "FFF0A8", "2F7BFF", {} } },
	Epic = {
		{ "pasteco", "Pasteco Robotto", "melon", "35B45B", "FF6476", "FFE14D", {} },
		{ "croissanto", "Croissanto Motoro", "croissant", "E59A3E", "FFC471", "7A3BFF", {} },
	},
	Legendary = { { "lumako", "Lumako Volkano", "volcanosnail", "7A4A3A", "B7E36B", "FF5A2B", {} } },
	Mythic = { { "burgerello", "Burgerello Spaziale", "burger", "F0A54A", "FFF1CF", "3BF0FF", {} } },
	Divine = { { "pizzarino", "Pizzarino Angelino", "pizza", "FFD65C", "D9873C", "E8352E", { "halo", "wings" } } },
	Secret = { { "lavatrico", "Lavatrico Tornado", "washer", "F4F7FF", "C9D3EA", "28C8FF", { "ring" } } },
	OG = { { "ananasso", "Ananasso Galattico", "pineapple", "FFB52E", "5CE07A", "FF3EA5", { "ring", "shards" } } },
}

-- Gagné seulement en battant le boss.
local bossOnly = {
	Mythic = { { "skyvoleur", "Skyvoleur", "thief", "3C3A5E", "F2F4FF", "FF4B6B", {} } },
}

-- Créatures obtenues seulement avec les recettes secrètes du laboratoire.
local fusionOnly = {
	Rare = { { "vaporion", "Vaporion", "blob", "E6F4FF", "FFD3B0", "FF8A5C", { "horns", "flame", "halo" } } },
	Epic = {
		{ "bosquetor", "Bosquetor", "golem", "5B7F3A", "C6E88B", "FF86B3", { "leaf", "horns", "crown" } },
		{ "magmagivre", "Magmagivre", "quad", "FF5A36", "7FD4FF", "FFFFFF", { "horns", "crystal", "flame" } },
	},
	Legendary = { { "cyclonacre", "Cyclonacre", "serpent", "D7E8FF", "FFD3F0", "5B8CFF", { "crown", "ring", "gem" } } },
	Mythic = {
		{ "novadrake", "Novadrake", "dragon", "FF3D6E", "FFE08A", "7DF9FF", { "crown", "flame", "shards" } },
		{ "lapilion", "Lapilion", "cloudcat", "F6EEFF", "FFFFFF", "4BA3FF", { "rainbowMane", "bunnyEars", "tail" } }, -- la créature de la miniature du jeu
	},
	Divine = { { "equinoxe", "Équinoxe", "bird", "1E1B4B", "FFF7D6", "FFB84D", { "halo", "crown", "shards", "tail" } } },
	Secret = { { "omegalithe", "Omégalithe", "golem", "0F1B2D", "FFD86B", "62F5FF", { "crown", "halo", "ring", "crystal" } } },
	OG = { { "fusion_supreme", "Fusion Suprême", "titan", "140F2E", "FF4F8B", "2BE3FF", { "wings", "crown", "halo", "ring", "shards" } } },
}

Creatures.List = {}
Creatures.ById = {}
Creatures.ByRarity = {} -- uniquement les créatures qui sortent des Lucky Blocks et fusions classiques

-- source : "block" (Lucky Blocks et fusions), "fusion" (recette secrète) ou "boss".
local function add(rarity, row, position, source, brainrot)
	local factor = 1 + 0.04 * (position - 1)
	local creature = {
		id = row[1],
		name = row[2],
		short = if utf8.len(row[2]) >= 14 and row[1] ~= "fusion_supreme" then string.match(row[2], "^%S+") else row[2], -- pour les petites cartes
		archetype = row[3],
		primary = Color3.fromHex(row[4]),
		secondary = Color3.fromHex(row[5]),
		accent = Color3.fromHex(row[6]),
		features = row[7],
		rarity = rarity.id,
		income = math.round(rarity.income * factor),
		power = math.round(rarity.power * factor),
		source = source,
		brainrot = brainrot == true,
		order = #Creatures.List + 1,
	}
	assert(not Creatures.ById[creature.id], "Identifiant de créature en double : " .. creature.id)
	table.insert(Creatures.List, creature)
	Creatures.ById[creature.id] = creature
	return creature
end

for _, rarity in ipairs(Rarities.List) do
	local pool = {}
	for position, row in ipairs(raw[rarity.id]) do
		table.insert(pool, add(rarity, row, position, "block"))
	end
	for _, row in ipairs(brainrots[rarity.id] or {}) do
		table.insert(pool, add(rarity, row, #pool + 1, "block", true))
	end
	for offset, row in ipairs(fusionOnly[rarity.id] or {}) do
		add(rarity, row, #pool + offset + 2, "fusion")
	end
	for _, row in ipairs(bossOnly[rarity.id] or {}) do
		add(rarity, row, #pool + 5, "boss", true)
	end
	Creatures.ByRarity[rarity.id] = pool
end

return Creatures
