-- Variantes visuelles et leurs multiplicateurs. `chance` = pourcentage de base dans un Lucky Block.
local Variants = {}

Variants.List = {
	{ id = "Normal", name = "Normal", mult = 1, chance = 0, color = Color3.fromRGB(255, 255, 255) },
	{ id = "Golden", name = "Golden", mult = 2, chance = 6, color = Color3.fromRGB(255, 200, 44) },
	{ id = "Diamond", name = "Diamond", mult = 3.5, chance = 2.5, color = Color3.fromRGB(128, 236, 255) },
	{ id = "Rainbow", name = "Rainbow", mult = 6, chance = 1, color = Color3.fromRGB(255, 104, 180) },
	{ id = "Shadow", name = "Shadow", mult = 10, chance = 0.4, color = Color3.fromRGB(98, 66, 160) },
	{ id = "Cosmic", name = "Cosmic", mult = 18, chance = 0.1, color = Color3.fromRGB(92, 92, 255) },
	{ id = "Glitched", name = "Glitched", mult = 30, chance = 0.02, color = Color3.fromRGB(74, 255, 128) },
	-- Skin spécial : seulement en battant le boss (ou offert par un admin).
	{ id = "Boss", name = "Boss", mult = 12, chance = 0, color = Color3.fromRGB(235, 30, 50) },
}

local rest = 100
for i, variant in ipairs(Variants.List) do
	variant.order = i
	rest -= variant.chance
end
Variants.List[1].chance = rest

Variants.LastFusion = 7 -- une fusion ne peut pas dépasser Glitched

Variants.ById = {}
for _, variant in ipairs(Variants.List) do
	Variants.ById[variant.id] = variant
end

return Variants
