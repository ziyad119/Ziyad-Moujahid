--[[
	Une seule île ronde. Les bases sont alignées d'un côté, les cinq niveaux sont posés autour de la place.
	On y va à pied. Chaque niveau demande de la force et a ses propres créatures.
]]
local Zones = {}

Zones.IslandRadius = 640
Zones.Radius = 140 -- rayon d'un niveau
local DISTANCE = 450 -- du centre de l'île au centre d'un niveau

-- Les bases : leur façade est sur la ligne z = 225 et regarde la place.
Zones.Bases = { z = 225, spacing = 112 }

-- mobs : { créature, poids d'apparition }
Zones.List = {
	{
		id = "plaine", level = 1, name = "Plaine", power = 0, angle = 72, hp = 60, crystalMult = 1, chestSeconds = 900,
		chestReward = { { type = "income", seconds = 180, min = 1_000 }, { type = "block", id = "Common", amount = 2 } },
		mobs = { { "mousselin", 30 }, { "feuillard", 25 }, { "champidou", 20 }, { "pepinot", 15 }, { "scarabrille", 10 } },
	},
	{
		id = "volcan", level = 2, name = "Terres de braise", power = 2_500, angle = 126, hp = 20_000, crystalMult = 2, chestSeconds = 1200,
		chestReward = { { type = "income", seconds = 300, min = 5_000 }, { type = "block", id = "Rare", amount = 1 } },
		mobs = { { "braisille", 40 }, { "pyroplume", 30 }, { "volcanard", 18 }, { "magmatique", 12 } },
	},
	{
		id = "glacier", level = 3, name = "Toundra", power = 75_000, angle = 180, hp = 600_000, crystalMult = 4, chestSeconds = 1800,
		chestReward = { { type = "income", seconds = 600, min = 100_000 }, { type = "block", id = "Epic", amount = 1 } },
		mobs = { { "givrinou", 35 }, { "glacipic", 30 }, { "cristallion", 25 }, { "borealynx", 10 } },
	},
	{
		id = "nebula", level = 4, name = "Cratère des étoiles", power = 4_000_000, angle = 234, hp = 32_000_000, crystalMult = 8, chestSeconds = 2700,
		chestReward = { { type = "income", seconds = 900, min = 5_000_000 }, { type = "block", id = "Legendary", amount = 1 } },
		mobs = { { "asterion", 35 }, { "gravitome", 30 }, { "krakelune", 20 }, { "astrocerus", 15 } },
	},
	{
		id = "citadel", level = 5, name = "Citadelle", power = 400_000_000, angle = 288, hp = 3_200_000_000, crystalMult = 16, chestSeconds = 3600,
		chestReward = { { type = "income", seconds = 1800, min = 500_000_000 }, { type = "block", id = "Divine", amount = 1 } },
		mobs = { { "colosseve", 45 }, { "celestaure", 30 }, { "solarchonte", 20 }, { "cryptolithe", 5 } },
	},
}

-- Combat contre les créatures des niveaux.
Zones.Mob = {
	count = 6, -- créatures en même temps dans chaque niveau
	respawn = 15,
	roam = 34, -- côté du carré de promenade
	reach = 42, -- distance depuis le centre de ce carré (le serveur ne suit pas chaque pas)
	minHits = 3, -- même très fort, il faut frapper trois fois
	maxHits = 40, -- même très faible, on finit par y arriver
	incomeSeconds = 4, -- argent gagné, en secondes de revenus
	minMoney = 25, -- multiplié par 10 à chaque niveau
	-- Chance exacte de garder la créature battue, en %.
	capture = { Common = 30, Rare = 18, Epic = 10, Legendary = 6, Mythic = 3, Divine = 1.5, Secret = 0.5, OG = 0 },
}

-- gain = force gagnée par seconde en restant sur la machine. zone "bases" : une petite à côté de chaque base.
Zones.Machines = {
	{ id = "anneau", name = "Sac de frappe", zone = "bases", power = 0, gain = 1, radius = 6 },
	{ id = "gravite", name = "Haltères de pierre", zone = "plaine", power = 500, gain = 8, radius = 11 },
	{ id = "magma", name = "Enclume de lave", zone = "volcan", power = 5_000, gain = 60, radius = 11 },
	{ id = "cryo", name = "Blocs de glace", zone = "glacier", power = 100_000, gain = 900, radius = 11 },
	{ id = "orbite", name = "Poids du vide", zone = "nebula", power = 5_000_000, gain = 30_000, radius = 11 },
	{ id = "origine", name = "Salle des titans", zone = "citadel", power = 500_000_000, gain = 2_000_000, radius = 11 },
}

Zones.Crystal = { cooldown = 60, incomeSeconds = 10, min = 40, distance = 16 }

Zones.ById = {}
for _, zone in ipairs(Zones.List) do
	local angle = math.rad(zone.angle)
	zone.position = Vector3.new(math.sin(angle) * DISTANCE, 0, math.cos(angle) * DISTANCE)
	Zones.ById[zone.id] = zone
end
Zones.MachineById = {}
for _, machine in ipairs(Zones.Machines) do
	Zones.MachineById[machine.id] = machine
end

-- Niveau dans lequel se trouve une position (nil sur la place et près des bases).
function Zones.at(position)
	for _, zone in ipairs(Zones.List) do
		local x, z = position.X - zone.position.X, position.Z - zone.position.Z
		if x * x + z * z < Zones.Radius * Zones.Radius then
			return zone
		end
	end
	return nil
end

return Zones
