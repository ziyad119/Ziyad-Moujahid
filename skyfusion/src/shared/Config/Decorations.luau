--[[
	Décoration des bases.
	Un thème définit toutes les catégories ; chaque catégorie peut ensuite être remplacée par une option achetée.
]]
local Rarities = require(script.Parent.Rarities)
local Creatures = require(script.Parent.Creatures)

local Decorations = {}

local function rgb(hex)
	return Color3.fromHex(hex)
end

Decorations.Categories = {
	{ id = "floor", name = "Sols" },
	{ id = "wall", name = "Murs" },
	{ id = "stairs", name = "Escaliers" },
	{ id = "platform", name = "Plateformes" },
	{ id = "trim", name = "Couleurs" },
	{ id = "light", name = "Lumières" },
	{ id = "statue", name = "Statues" },
	{ id = "particles", name = "Particules" },
}

local M = Enum.Material

-- unlock : voir Util/Unlocks
Decorations.Themes = {
	{
		id = "sky", name = "Base des nuages", desc = "Le style d'origine, clair et aérien.",
		floor = { rgb("DCEBFA"), M.SmoothPlastic }, wall = { rgb("F7FBFF"), M.SmoothPlastic }, stairs = { rgb("9CCBF2"), M.SmoothPlastic },
		platform = { rgb("2E4A8C"), M.SmoothPlastic }, trim = { rgb("35B7FF"), M.Neon }, light = { rgb("BFE8FF") }, statue = "none", particles = "none",
	},
	{
		id = "volcanic", name = "Base volcanique", desc = "Basalte, lave et braises.", unlock = { kind = "stat", stat = "machineSeconds", goal = 900, text = "S'entraîner 15 minutes sur les machines" },
		floor = { rgb("3A2A2C"), M.Basalt }, wall = { rgb("4A3033"), M.Slate }, stairs = { rgb("2B1D1F"), M.Basalt },
		platform = { rgb("1F1416"), M.Basalt }, trim = { rgb("FF5A1F"), M.Neon }, light = { rgb("FF8A3D") }, statue = "volcano", particles = "embers",
	},
	{
		id = "glacial", name = "Base glaciaire", desc = "Glace bleue et flocons.", unlock = { kind = "stat", stat = "crystals", goal = 150, text = "Récolter 150 cristaux" },
		floor = { rgb("CFEFFF"), M.Ice }, wall = { rgb("E9F8FF"), M.Glacier }, stairs = { rgb("A6DCFA"), M.Ice },
		platform = { rgb("3E86C6"), M.Ice }, trim = { rgb("7FE3FF"), M.Neon }, light = { rgb("B8F0FF") }, statue = "crystal", particles = "snow",
	},
	{
		id = "galactic", name = "Base galactique", desc = "Un morceau de galaxie privé.", unlock = { kind = "stat", stat = "fusions", goal = 50, text = "Réussir 50 fusions" },
		floor = { rgb("1B1744"), M.SmoothPlastic }, wall = { rgb("2A2266"), M.SmoothPlastic }, stairs = { rgb("3D33A0"), M.SmoothPlastic },
		platform = { rgb("110E30"), M.SmoothPlastic }, trim = { rgb("B14DFF"), M.Neon }, light = { rgb("A48BFF") }, statue = "star", particles = "stars",
	},
	{
		id = "celestial", name = "Base céleste", desc = "Marbre blanc et dorures.", unlock = { kind = "rebirth", goal = 5, text = "Atteindre le Rebirth 5" },
		floor = { rgb("FFFDF5"), M.Marble }, wall = { rgb("FFFFFF"), M.Marble }, stairs = { rgb("F3E3B5"), M.Marble },
		platform = { rgb("E8C55F"), M.Foil }, trim = { rgb("FFD76A"), M.Neon }, light = { rgb("FFF1C4") }, statue = "obelisk", particles = "feathers",
	},
	{
		id = "radioactive", name = "Base radioactive", desc = "Attention, ça brille dans le noir.", unlock = { kind = "stat", stat = "blocksOpened", goal = 300, text = "Ouvrir 300 Lucky Blocks" },
		floor = { rgb("2F3A2A"), M.DiamondPlate }, wall = { rgb("46553C"), M.CorrodedMetal }, stairs = { rgb("E0C72E"), M.DiamondPlate },
		platform = { rgb("20281C"), M.Metal }, trim = { rgb("9CFF2E"), M.Neon }, light = { rgb("B6FF5A") }, statue = "barrel", particles = "toxic",
	},
	{
		id = "cyber", name = "Base cybernétique", desc = "Néons et circuits.", unlock = { kind = "stat", stat = "upgrades", goal = 60, text = "Acheter 60 améliorations" },
		floor = { rgb("14182B"), M.DiamondPlate }, wall = { rgb("1E2440"), M.Metal }, stairs = { rgb("2A3260"), M.Metal },
		platform = { rgb("0B0E1C"), M.Metal }, trim = { rgb("00F0FF"), M.Neon }, light = { rgb("FF3D9A") }, statue = "antenna", particles = "cyber",
	},
	{
		id = "divine", name = "Base divine", desc = "Une lumière douce et dorée.", unlock = { kind = "rarity", rarity = "Divine", text = "Posséder une créature Divine" },
		floor = { rgb("FFF4D1"), M.Marble }, wall = { rgb("FFFBEF"), M.Marble }, stairs = { rgb("FFD86B"), M.Foil },
		platform = { rgb("FFFFFF"), M.Marble }, trim = { rgb("FFC93C"), M.Neon }, light = { rgb("FFE9A8") }, statue = "trophy", particles = "feathers",
	},
	{
		id = "secret", name = "Base Secret", desc = "Personne ne sait qui l'a construite.", unlock = { kind = "rarity", rarity = "Secret", text = "Posséder une créature Secret" },
		floor = { rgb("0E0B1C"), M.Slate }, wall = { rgb("171230"), M.Slate }, stairs = { rgb("241B4A"), M.Slate },
		platform = { rgb("07050F"), M.SmoothPlastic }, trim = { rgb("7A3DFF"), M.Neon }, light = { rgb("8A5CFF") }, statue = "obelisk", particles = "toxic",
	},
	{
		id = "og", name = "Base OG", desc = "Le signe des légendes de SKYFUSION.", unlock = { kind = "rarity", rarity = "OG", text = "Posséder une créature OG" },
		floor = { rgb("0B3B40"), M.Marble }, wall = { rgb("0F5359"), M.Marble }, stairs = { rgb("26E2BE"), M.Foil },
		platform = { rgb("062226"), M.Marble }, trim = { rgb("26E2BE"), M.Neon }, light = { rgb("7DFFE4") }, statue = "trophy", particles = "stars",
	},
}

-- Un thème complet pour chaque créature OG, avec sa statue géante.
local ogParticles = { magmagor = "embers", cryomonarque = "snow", roi_nuagin = "feathers", chromagnus = "cyber" }
for _, creature in ipairs(Creatures.List) do
	if creature.rarity == "OG" then
		local dark = creature.primary:Lerp(Color3.new(0, 0, 0), 0.35)
		table.insert(Decorations.Themes, {
			id = "og_" .. creature.id,
			name = "Domaine de " .. creature.name,
			desc = "Base entièrement décorée par " .. creature.name .. ".",
			unlock = { kind = "creature", creature = creature.id, text = "Posséder " .. creature.name },
			floor = { creature.primary:Lerp(creature.secondary, 0.25), M.Marble },
			wall = { creature.secondary:Lerp(creature.primary, 0.3), M.Marble },
			stairs = { creature.accent, M.Foil },
			platform = { dark, M.Marble },
			trim = { creature.accent, M.Neon },
			light = { creature.accent:Lerp(Color3.new(1, 1, 1), 0.4) },
			statue = "creature:" .. creature.id,
			particles = ogParticles[creature.id] or "stars",
		})
	end
end

-- Options à l'unité, achetées avec des SkyCoins.
Decorations.Options = {
	floor = {
		{ id = "floor_wood", name = "Parquet clair", price = 5_000, value = { rgb("C99A62"), M.WoodPlanks } },
		{ id = "floor_grass", name = "Pelouse", price = 12_000, value = { rgb("6CC24A"), M.Grass } },
		{ id = "floor_tiles", name = "Carrelage corail", price = 60_000, value = { rgb("FF8E7A"), M.Marble } },
		{ id = "floor_neon", name = "Piste néon", price = 4_000_000, value = { rgb("4D5BFF"), M.Neon } },
	},
	wall = {
		{ id = "wall_brick", name = "Briques", price = 5_000, value = { rgb("C4694C"), M.Brick } },
		{ id = "wall_mint", name = "Menthe", price = 12_000, value = { rgb("A8F0D4"), M.SmoothPlastic } },
		{ id = "wall_glass", name = "Verre", price = 250_000, value = { rgb("BFE8FF"), M.Glass, 0.45 } },
		{ id = "wall_gold", name = "Or", price = 50_000_000, value = { rgb("FFCB3D"), M.Foil } },
	},
	stairs = {
		{ id = "stairs_wood", name = "Bois", price = 4_000, value = { rgb("9A6B43"), M.WoodPlanks } },
		{ id = "stairs_rainbow", name = "Magenta", price = 90_000, value = { rgb("FF4F8B"), M.SmoothPlastic } },
		{ id = "stairs_light", name = "Lumière", price = 6_000_000, value = { rgb("FFF3B0"), M.Neon } },
	},
	platform = {
		{ id = "platform_gold", name = "Socles dorés", price = 150_000, value = { rgb("FFC93C"), M.Foil } },
		{ id = "platform_ice", name = "Socles de glace", price = 150_000, value = { rgb("8FDCFF"), M.Ice } },
		{ id = "platform_void", name = "Socles du vide", price = 9_000_000, value = { rgb("0A0814"), M.SmoothPlastic } },
	},
	trim = {
		{ id = "trim_red", name = "Rouge vif", price = 8_000, value = { rgb("FF3B4E"), M.Neon } },
		{ id = "trim_orange", name = "Orange", price = 8_000, value = { rgb("FF9A2E"), M.Neon } },
		{ id = "trim_green", name = "Vert pomme", price = 8_000, value = { rgb("5CE65C"), M.Neon } },
		{ id = "trim_pink", name = "Rose bonbon", price = 8_000, value = { rgb("FF6BC9"), M.Neon } },
		{ id = "trim_white", name = "Blanc pur", price = 8_000, value = { rgb("FFFFFF"), M.Neon } },
	},
	light = {
		{ id = "light_warm", name = "Chaude", price = 6_000, value = { rgb("FFC27A") } },
		{ id = "light_pink", name = "Rose", price = 6_000, value = { rgb("FF8AD0") } },
		{ id = "light_green", name = "Verte", price = 6_000, value = { rgb("8CFF9E") } },
	},
	statue = {
		{ id = "statue_star", name = "Étoile", price = 40_000, value = "star" },
		{ id = "statue_crystal", name = "Grand cristal", price = 120_000, value = "crystal" },
		{ id = "statue_obelisk", name = "Obélisque", price = 900_000, value = "obelisk" },
		{ id = "statue_trophy", name = "Trophée", price = 75_000_000, value = "trophy" },
	},
	particles = {
		{ id = "part_snow", name = "Flocons", price = 30_000, value = "snow" },
		{ id = "part_embers", name = "Braises", price = 30_000, value = "embers" },
		{ id = "part_stars", name = "Étoiles", price = 400_000, value = "stars" },
		{ id = "part_feathers", name = "Plumes", price = 400_000, value = "feathers" },
	},
}

Decorations.ThemeById = {}
for _, theme in ipairs(Decorations.Themes) do
	Decorations.ThemeById[theme.id] = theme
end

Decorations.OptionById = {}
for category, options in pairs(Decorations.Options) do
	for _, option in ipairs(options) do
		option.category = category
		Decorations.OptionById[option.id] = option
	end
end

-- Style final d'une base : le thème, puis les options choisies par-dessus.
function Decorations.resolve(decor)
	local theme = Decorations.ThemeById[decor.theme] or Decorations.ThemeById.sky
	local style = { theme = theme.id }
	for _, category in ipairs(Decorations.Categories) do
		local option = Decorations.OptionById[decor[category.id] or ""]
		if option and option.category == category.id then
			style[category.id] = option.value
		else
			style[category.id] = theme[category.id]
		end
	end
	return style
end

Decorations.RarityCount = #Rarities.List

return Decorations
