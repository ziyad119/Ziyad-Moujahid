-- Zones, machines de puissance, cristaux et coffres.
local Zones = {}

Zones.Islands = {
	{ id = "hub", name = "Place centrale", power = 0, position = Vector3.new(0, 0, 0) },
	{ id = "volcan", name = "Île Braise", power = 2_500, position = Vector3.new(620, 40, -420), crystalMult = 2, chestSeconds = 1200, chestReward = { { type = "income", seconds = 300, min = 5_000 }, { type = "block", id = "Rare", amount = 1 } } },
	{ id = "glacier", name = "Île Givre", power = 75_000, position = Vector3.new(-620, 70, -420), crystalMult = 4, chestSeconds = 1800, chestReward = { { type = "income", seconds = 600, min = 100_000 }, { type = "block", id = "Epic", amount = 1 } } },
	{ id = "nebula", name = "Île Nébuleuse", power = 4_000_000, position = Vector3.new(-620, 110, 460), crystalMult = 8, chestSeconds = 2700, chestReward = { { type = "income", seconds = 900, min = 5_000_000 }, { type = "block", id = "Legendary", amount = 1 } } },
	{ id = "citadel", name = "Citadelle OG", power = 400_000_000, position = Vector3.new(620, 150, 460), crystalMult = 16, chestSeconds = 3600, chestReward = { { type = "income", seconds = 1800, min = 500_000_000 }, { type = "block", id = "Divine", amount = 1 } } },
}

-- gain = force gagnée par seconde en restant sur la machine.
Zones.Machines = {
	{ id = "anneau", name = "Anneau d'énergie", island = "hub", power = 0, gain = 1 },
	{ id = "gravite", name = "Presse à gravité", island = "hub", power = 500, gain = 8 },
	{ id = "magma", name = "Forge de magma", island = "volcan", power = 5_000, gain = 60 },
	{ id = "cryo", name = "Chambre cryogénique", island = "glacier", power = 100_000, gain = 900 },
	{ id = "orbite", name = "Accélérateur orbital", island = "nebula", power = 5_000_000, gain = 30_000 },
	{ id = "origine", name = "Autel de l'Origine", island = "citadel", power = 500_000_000, gain = 2_000_000 },
}
Zones.MachineRadius = 9

Zones.Crystal = { cooldown = 60, incomeSeconds = 10, min = 40, distance = 16 }

Zones.ById = {}
for _, island in ipairs(Zones.Islands) do
	Zones.ById[island.id] = island
end
Zones.MachineById = {}
for _, machine in ipairs(Zones.Machines) do
	Zones.MachineById[machine.id] = machine
end

return Zones
