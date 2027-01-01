-- Lucky Block : une grosse caisse avec un « ? » sur chaque côté. Chaque rareté a sa propre silhouette.
local V3 = Vector3.new
local CF = CFrame.new
local ANG = CFrame.Angles
local rad = math.rad
local M = Enum.Material
local CREAM = Color3.fromRGB(255, 249, 226)
local GOLD = Color3.fromRGB(255, 200, 52)

-- Le « ? » en six morceaux : x, y, largeur, hauteur.
local MARK = { { 0, 3, 3.6, 1.2 }, { -1.6, 2.1, 1.3, 1.5 }, { 1.6, 1.9, 1.3, 2.6 }, { 0.85, 0.35, 1.7, 1.3 }, { 0, -0.75, 1.35, 1.5 }, { 0, -2.9, 1.45, 1.45 } }

local function crown(block, cf, s, color)
	for i = 1, 8 do
		local angle = CF(0, s * 0.5, 0) * ANG(0, i / 8 * math.pi * 2, 0) * CF(0, 0, s * 0.27)
		block(cf * angle * CF(0, s * 0.06, 0), V3(s * 0.23, s * 0.14, s * 0.07), color)
		if i % 2 == 0 then
			block(cf * angle * CF(0, s * 0.19, 0) * ANG(0, 0, rad(45)), V3(s * 0.13, s * 0.13, s * 0.065), color)
		end
	end
end

local function wings(block, cf, s, color)
	for _, side in ipairs({ -1, 1 }) do
		for i = 0, 2 do
			local length = s * (0.62 - i * 0.14)
			block(cf * CF(side * s * 0.5, s * (0.22 - i * 0.17), 0) * ANG(0, 0, side * rad(34 - i * 20)) * CF(side * length / 2, 0, 0), V3(length, s * 0.15, s * 0.09), if i == 1 then color:Lerp(Color3.new(1, 1, 1), 0.5) else color)
		end
	end
end

-- Détail propre à chaque rareté.
local toppers = {
	Common = function(block, cf, s, _, dark)
		for _, side in ipairs({ -1, 1 }) do -- deux planches clouées sur le couvercle
			block(cf * CF(side * s * 0.2, s * 0.52, 0) * ANG(0, rad(side * 4), 0), V3(s * 0.2, s * 0.06, s * 0.92), dark, M.Wood)
		end
	end,
	Rare = function(block, cf, s, _, dark)
		block(cf * CF(0, s * 0.53, 0), V3(s * 0.5, s * 0.09, s * 0.2), dark) -- poignée
		block(cf * CF(0, s * 0.63, 0), V3(s * 0.56, s * 0.1, s * 0.12), Color3.fromRGB(225, 232, 244), M.Metal)
	end,
	Epic = function(block, cf, s, color)
		for i, item in ipairs({ { 0, 0.5, 0, 0.2 }, { -0.2, 0.34, 22, 0.15 }, { 0.2, 0.38, -18, 0.16 } }) do
			block(cf * CF(item[1] * s, s * 0.44, if i == 1 then 0 else s * 0.08) * ANG(0, 0, rad(item[3])) * CF(0, item[2] * s / 2, 0) * ANG(0, rad(45), 0), V3(item[4], item[2], item[4]) * s, color:Lerp(Color3.new(1, 1, 1), 0.3 + i * 0.1), M.Glass)
		end
	end,
	Legendary = function(block, cf, s)
		crown(block, cf, s, GOLD)
	end,
	Mythic = function(block, cf, s, _, dark)
		for _, side in ipairs({ -1, 1 }) do
			local base = cf * CF(side * s * 0.34, s * 0.46, 0) * ANG(0, 0, side * rad(-28))
			block(base * CF(0, s * 0.12, 0), V3(s * 0.17, s * 0.26, s * 0.17), dark)
			block(base * CF(0, s * 0.24, 0) * ANG(0, 0, side * rad(48)) * CF(0, s * 0.11, 0), V3(s * 0.12, s * 0.24, s * 0.12), CREAM)
		end
	end,
	Divine = function(block, cf, s)
		wings(block, cf, s, CREAM)
		for i = 1, 12 do
			block(cf * CF(0, s * 0.72, 0) * ANG(rad(12), i / 12 * math.pi * 2, 0) * CF(0, 0, s * 0.3), V3(s * 0.18, s * 0.06, s * 0.06), GOLD)
		end
	end,
	Secret = function(block, cf, s)
		local steel = Color3.fromRGB(150, 156, 178)
		for _, turn in ipairs({ 0, 90 }) do -- enchaînée
			block(cf * ANG(0, rad(turn), 0), V3(s * 0.13, s * 1.07, s * 1.07), steel, M.Metal)
		end
		block(cf * CF(0, s * 0.58, 0), V3(s * 0.34, s * 0.14, s * 0.34), GOLD, M.Metal)
	end,
	OG = function(block, cf, s, color)
		wings(block, cf, s, color)
		crown(block, cf, s, GOLD)
	end,
}

return function(cf, size, color, dark, id)
	local model = Instance.new("Model")
	model.Name = "LuckyBlock"
	local function block(cframe, dimensions, tint, material)
		local part = Instance.new("Part")
		part.Size = dimensions
		part.CFrame = cframe
		part.Color = tint
		part.Material = material or M.SmoothPlastic
		part.Anchored = true
		part.CanCollide = false
		part.CanTouch = false
		part.CastShadow = false
		part.Parent = model
		return part
	end
	local wood = id == "Common"
	local core = block(cf, V3(size, size, size) * 0.96, color, if wood then M.WoodPlanks else nil)
	core.Name = "Core"
	local corner = size * 0.25
	for _, x in ipairs({ -1, 1 }) do
		for _, y in ipairs({ -1, 1 }) do
			for _, z in ipairs({ -1, 1 }) do
				block(cf * CF(V3(x, y, z) * (size / 2 - corner * 0.42)), V3(corner, corner, corner), dark, if wood then M.Wood else nil)
			end
		end
	end
	local unit = size * 0.095
	local ink = dark:Lerp(Color3.new(0, 0, 0), 0.45)
	for i = 0, 3 do
		local face = cf * ANG(0, rad(90 * i), 0) * CF(0, 0, -size * 0.48)
		for _, item in ipairs(MARK) do
			block(face * CF(-item[1] * unit - unit * 0.4, (item[2] - 0.4) * unit, 0), V3(item[3] * unit, item[4] * unit, size * 0.05), ink)
			block(face * CF(-item[1] * unit, item[2] * unit, 0), V3(item[3] * unit, item[4] * unit, size * 0.11), CREAM)
		end
	end
	if toppers[id] then
		toppers[id](block, cf, size, color, dark)
	end
	model.PrimaryPart = core
	return model
end
