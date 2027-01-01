--[[
	MapBuilder : construit toute la carte, une seule île ronde.
	Au milieu la place et ses boutiques, devant les cinq bases alignées, autour les cinq niveaux où l'on va à pied.
	Le fichier .rbxl livré contient déjà la carte ; sinon elle est construite au démarrage du serveur.
	Supprime Workspace.SkyFusionMap pour la régénérer après une modification de ce script.
]]
local Workspace = game:GetService("Workspace")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local Kit = require(script.Parent.Kit)
local BaseBuilder = require(script.Parent.BaseBuilder)
local CreatureFactory = require(Shared.CreatureFactory)
local GameConfig = require(Shared.Config.GameConfig)
local LuckyBlocks = require(Shared.Config.LuckyBlocks)
local Rarities = require(Shared.Config.Rarities)
local Zones = require(Shared.Config.Zones)
local Boss = require(Shared.Config.Boss)
local NumberFormat = require(Shared.Util.NumberFormat)

local MapBuilder = {}

local V3 = Vector3.new
local CF = CFrame.new
local ANG = CFrame.Angles
local rad = math.rad
local hex = Kit.hex
local M = Enum.Material

local INK = hex("2E1C12")
local WHITE = hex("F7FBFF")
local SKY = hex("35B7FF")
local PINK = hex("FF4F8B")
local GOLD = hex("FFC93C")
local MINT = hex("3DDC84")
local VIOLET = hex("8A5CFF")
local WOOD, DARK_WOOD, STONE, SAND = hex("C98E55"), hex("7A4A2A"), hex("77707F"), hex("E3B97A")

-- Place un objet autour du centre, tourné vers le centre (avant = -Z). L'angle 0 est du côté des bases (+Z).
local function at(angle, radius, y)
	local position = V3(math.sin(rad(angle)) * radius, y or 0, math.cos(rad(angle)) * radius)
	return CFrame.lookAt(position, V3(0, y or 0, 0))
end

local RADIUS = Zones.IslandRadius
local PLAZA = 112

local function animated(parent, creatureId, cf, scale, variant)
	local model = CreatureFactory.build(creatureId, variant or "Normal", { scale = scale, effects = false })
	model:PivotTo(cf)
	model.Parent = parent
	Kit.tag(model, "AnimatedCreature")
	return model
end

-- ===== Nature =====

local function tree(parent, cf, kind, scale, rng)
	local model = Kit.model(parent, "Arbre")
	if kind == "pine" then
		Kit.disc(model, cf * CF(0, 2.5 * scale, 0), 1.6 * scale, 5 * scale, hex("8A5A3B"), M.Wood)
		for i = 0, 3 do
			Kit.egg(model, cf * CF(0, (5.5 + i * 2.9) * scale, 0), V3(9 - i * 2, 4.6, 9 - i * 2) * scale, hex("2FA36B"):Lerp(hex("7BE0A0"), i / 3), { collide = false })
		end
	else
		local leaf = if kind == "pink" then hex("FF9CCB") elseif kind == "sky" then hex("8FD8FF") else hex("6FCF57")
		local light = leaf:Lerp(Color3.new(1, 1, 1), 0.35)
		Kit.disc(model, cf * CF(0, 4 * scale, 0), 1.9 * scale, 8 * scale, hex("9A6B43"), M.Wood)
		Kit.egg(model, cf * CF(0, 11 * scale, 0), V3(11, 9, 11) * scale, leaf, { collide = false })
		for i = 1, 3 do
			local angle = i / 3 * math.pi * 2 + rng:NextNumber()
			Kit.egg(model, cf * CF(math.cos(angle) * 4 * scale, (9.4 + i * 1.1) * scale, math.sin(angle) * 4 * scale), V3(7, 6, 7) * scale, if i == 2 then light else leaf, { collide = false })
		end
	end
	return model
end

local function rock(parent, cf, size, color, rng)
	Kit.block(parent, cf * ANG(rng:NextNumber() * 0.5, rng:NextNumber() * 6, rng:NextNumber() * 0.5), V3(size, size * 0.7, size * 0.85), color, M.Slate)
end

local function crystalCluster(parent, cf, color, scale, glow)
	local model = Kit.model(parent, "Cristal")
	for i, item in ipairs({ { 0, 7, 0, 1.9 }, { 1.3, 4.6, -22, 1.4 }, { -1.3, 5.2, 18, 1.5 }, { 0.2, 3.4, 6, 1.2 } }) do
		Kit.block(model, cf * CF(item[1] * scale, -0.4, (if i == 4 then -1.3 else 0) * scale) * ANG(0, 0, rad(item[3])) * CF(0, item[2] * scale / 2, 0) * ANG(0, rad(45), 0), V3(item[4], item[2], item[4]) * scale, if i % 2 == 0 then color:Lerp(Color3.new(1, 1, 1), 0.35) else color, if glow and i == 1 then M.Neon else M.Glass, { alpha = 0.1, collide = false })
	end
	return model
end

local function harvestCrystal(parent, cf, island, index, color)
	local model = crystalCluster(parent, cf, color, 1, true)
	model.Name = "CristalRecolte"
	local core = Kit.block(model, cf * CF(0, 2, 0), V3(4, 4, 4), color, nil, { name = "Core", alpha = 1, collide = false, shadow = false })
	model.PrimaryPart = core
	model:SetAttribute("CrystalId", island .. "_" .. index)
	model:SetAttribute("Island", island)
	Kit.tag(model, "Crystal")
	Kit.disc(model, cf * CF(0, 0.1, 0), 7, 0.5, STONE)
	local prompt = Kit.prompt(core, "Récolter", "Cristal", 0.4, 10)
	prompt:SetAttribute("Crystal", island .. "_" .. index)
end

local function cloud(parent, position, scale, rng)
	for i = -1, 1 do
		Kit.egg(parent, CF(position + V3(i * 15 * scale, rng:NextNumber() * 4, rng:NextNumber() * 8)), V3(30 - math.abs(i) * 9, 13 - math.abs(i) * 3, 20) * scale, Color3.new(1, 1, 1), { collide = false, shadow = false, query = false, alpha = 0.06, material = M.SmoothPlastic })
	end
end

-- Le sol et le dessous rocheux de l'île.
local function islandBody(parent, rng)
	local soil, stone = hex("B5794A"), hex("8C7BA8")
	Kit.disc(parent, CF(0, -3, 0), RADIUS * 2, 6, hex("6CC644"), M.Grass, { name = "Sol" })
	Kit.disc(parent, CF(0, -12, 0), RADIUS * 1.97, 12, soil, M.Ground)
	local y, r = -18, RADIUS * 0.9
	for i = 1, 6 do
		local height = 20 + i * 5
		Kit.disc(parent, CF(rng:NextNumber(-1, 1) * 14, y - height / 2, rng:NextNumber(-1, 1) * 14), r * 2, height, stone:Lerp(INK, i * 0.05), M.Slate)
		y -= height
		r *= 0.76
	end
	local count = 120
	for i = 1, count do
		local angle = i / count * math.pi * 2
		local size = rng:NextNumber(22, 40)
		local height = size * rng:NextNumber(0.9, 1.7)
		-- Le haut des rochers reste toujours sous l'herbe.
		Kit.block(parent, CF(math.cos(angle) * RADIUS * 0.972, -6.5 - height / 2, math.sin(angle) * RADIUS * 0.972) * ANG(0, -angle + rng:NextNumber(-0.3, 0.3), 0), V3(size, height, size * 1.3), stone:Lerp(soil, rng:NextNumber() * 0.6), M.Slate)
		-- Muret au bord : on ne tombe pas par accident.
		Kit.block(parent, CF(math.cos(angle) * (RADIUS - 6), 1.6, math.sin(angle) * (RADIUS - 6)) * ANG(0, -angle + rng:NextNumber(-0.05, 0.05), 0), V3(5, rng:NextNumber(4.4, 6.4), 2 * math.pi * RADIUS / count - 1), hex("8E8794"):Lerp(hex("B8AFA6"), rng:NextNumber()), M.Cobblestone)
	end
end

local function lamp(parent, cf)
	Kit.disc(parent, cf * CF(0, 0.5, 0), 2.6, 1, hex("77707F"), M.Cobblestone)
	Kit.block(parent, cf * CF(0, 5, 0), V3(0.9, 9, 0.9), hex("7A4A2A"), M.Wood)
	Kit.block(parent, cf * CF(0, 12, 0), V3(4, 0.7, 4), hex("D64533"), M.WoodPlanks)
	local bulb = Kit.ball(parent, cf * CF(0, 10.4, 0), 2.6, hex("FFF1B8"), M.Neon, { shadow = false })
	Kit.light(bulb, hex("FFE9A8"), 22, 0.7)
end

-- ===== Bâtiments =====

local function buildingBase(parent, origin, width, depth)
	Kit.block(parent, origin * CF(0, 0.5, 0), V3(width, 1, depth), hex("C98E55"), M.WoodPlanks, { name = "Dalle" })
	Kit.block(parent, origin * CF(0, 0.3, 0), V3(width + 3, 0.6, depth + 3), hex("77707F"), M.Cobblestone)
	Kit.block(parent, origin * CF(0, 0.45, -depth / 2 - 4), V3(18, 0.5, 6), hex("E0AE6C"), M.WoodPlanks)
end

local function titleBoard(parent, cf, width, height, text, color, background)
	-- Panneau de bois peint, cloué un peu de travers.
	cf *= ANG(0, 0, rad(1.6))
	local board = Kit.block(parent, cf, V3(width, height, 1.4), background or color:Lerp(INK, 0.12), M.SmoothPlastic, { name = "Enseigne" })
	for _, side in ipairs({ -1, 1 }) do
		Kit.block(parent, cf * CF(0, side * height / 2, 0) * ANG(0, 0, rad(side * 0.5)), V3(width + 2.4, 1.3, 2), hex("7A4A2A"), M.Wood, { collide = false })
		Kit.block(parent, cf * CF(side * width / 2, 0, 0), V3(1.3, height + 2.2, 2.1), hex("7A4A2A"), M.Wood, { collide = false })
	end
	local gui = Kit.sign(board, Enum.NormalId.Front, 24)
	Kit.label(gui, { text = text, size = UDim2.fromScale(0.94, 0.78), position = UDim2.fromScale(0.03, 0.11) })
	return board
end

-- Auvent rayé devant une boutique.
local function awning(parent, origin, width, y, z, colorA, colorB)
	local count = math.floor(width / 4)
	local step = width / count
	for i = 1, count do
		local x = -width / 2 + (i - 0.5) * step
		local color = if i % 2 == 0 then colorA else colorB
		Kit.block(parent, origin * CF(x, y, z) * ANG(rad(-22), 0, 0), V3(step, 0.8, 9), color, M.Fabric, { collide = false })
		Kit.disc(parent, origin * CF(x, y - 1.9, z - 4.15) * ANG(rad(90), 0, 0), step, 0.8, color, M.Fabric, { collide = false })
	end
end

-- Un petit écriteau en bois planté dans le sol.
local function priceTag(parent, cf, title, text, color)
	Kit.block(parent, cf * CF(0, 1.3, 0.25), V3(0.6, 2.6, 0.5), DARK_WOOD, M.Wood, { collide = false })
	local board = Kit.block(parent, cf * CF(0, 3.5, 0) * ANG(rad(8), 0, 0), V3(7.6, 3.4, 0.5), hex("F4DDB0"), M.Wood, { collide = false })
	local gui = Kit.sign(board, Enum.NormalId.Front, 40)
	Kit.label(gui, { text = title, size = UDim2.fromScale(0.92, 0.46), position = UDim2.fromScale(0.04, 0.05), color = color, stroke = 3, strokeColor = INK })
	Kit.label(gui, { text = text, size = UDim2.fromScale(0.92, 0.44), position = UDim2.fromScale(0.04, 0.51), color = INK, stroke = false })
end

-- Le magasin : les huit Lucky Blocks sur deux rangs, du moins cher au plus cher.
local function luckyShop(parent, origin)
	local shop = Kit.model(parent, "BoutiqueLuckyBlocks")
	buildingBase(shop, origin * CF(0, 0, 3), 84, 40)
	local wall = hex("E9C893")
	Kit.block(shop, origin * CF(0, 11, 22), V3(82, 20, 1.6), wall, M.WoodPlanks)
	for _, side in ipairs({ -1, 1 }) do
		Kit.block(shop, origin * CF(side * 40.4, 11, 13.5), V3(1.6, 20, 18), wall, M.WoodPlanks)
		for _, z in ipairs({ 22, 4.5, -16 }) do
			Kit.block(shop, origin * CF(side * 40.4, 11, z), V3(2.4, 21, 2.4), DARK_WOOD, M.Wood)
		end
	end
	for i = -1, 1 do -- poutres apparentes
		Kit.block(shop, origin * CF(i * 20, 11, 21), V3(1.4, 20, 0.8), DARK_WOOD, M.Wood, { collide = false })
	end
	-- Toit en pente, en lattes.
	for i = 0, 6 do
		Kit.block(shop, origin * CF(0, 22.4 + i * 1.15, -16 + i * 6.3) * ANG(rad(-10), 0, 0), V3(90, 1.2, 7), if i % 2 == 0 then hex("C23B2E") else hex("AF3226"), M.WoodPlanks)
	end
	awning(shop, origin, 84, 20, -20.5, hex("E8392E"), hex("FFF6E3"))
	titleBoard(shop, origin * CF(0, 29.5, -17), 54, 9, "LUCKY BLOCKS", GOLD, hex("8E2A20"))
	for i, block in ipairs(LuckyBlocks.List) do
		local rarity = Rarities.ById[block.id]
		local column, back = (i - 1) % 4, i > 4
		local spot = origin * CF(28.5 - column * 19, 1, if back then 13 else -4)
		local height = if back then 7 else 1.6
		-- Socle de caisses, avec un tapis de la couleur de la rareté.
		Kit.block(shop, spot * CF(0, height / 2, 0), V3(10, height, 9), hex("B9774A"), M.WoodPlanks)
		for _, x in ipairs({ -4.6, 4.6 }) do
			Kit.block(shop, spot * CF(x, height / 2, 0), V3(1, height + 0.1, 9.3), DARK_WOOD, M.Wood, { collide = false })
		end
		Kit.block(shop, spot * CF(0, height + 0.12, 0), V3(8.4, 0.3, 9.4), rarity.color, M.Fabric, { collide = false })
		local cube = Kit.luckyBlock(shop, spot * CF(0, height + 3.4, 0) * ANG(0, rad((i * 37) % 30 - 15), 0), 5.6, rarity)
		priceTag(shop, spot * CF(0, if back then 3.4 else 0, -6), rarity.name, NumberFormat.money(block.price), rarity.color)
		local prompt = Kit.prompt(cube.PrimaryPart, "Voir", block.name, 0, 10)
		prompt:SetAttribute("Panel", "Shop")
		prompt:SetAttribute("Tab", "Blocks")
		prompt:SetAttribute("Focus", block.id)
	end
	animated(shop, "sablinou", origin * CF(36, 1.1, -10), 1.1)
	return shop
end

-- Grand haltère décoratif, le long de X.
local function dumbbell(parent, cf, scale, color)
	Kit.part(parent, { cf = cf, size = V3(11, 1.3, 1.3) * scale, shape = Enum.PartType.Cylinder, color = hex("C9CEDA"), material = M.Metal, collide = false })
	for _, side in ipairs({ -1, 1 }) do
		for i, size in ipairs({ 6.4, 5, 3.4 }) do
			Kit.part(parent, { cf = cf * CF(side * (2.4 + i * 1.25) * scale, 0, 0), size = V3(1.15, size, size) * scale, shape = Enum.PartType.Cylinder, color = if i == 2 then color else hex("3B3F4C"), material = M.Metal, collide = false })
		end
	end
end

-- Terrain d'entraînement d'un niveau : ring en planches, cordes et poids.
local function machine(parent, origin, config, color)
	local model = Kit.model(parent, "Machine_" .. config.id)
	local radius = config.radius
	Kit.disc(model, origin * CF(0, 0.5, 0), radius * 2 + 3, 1, STONE, M.Cobblestone)
	local plate = Kit.disc(model, origin * CF(0, 1.1, 0), radius * 2, 0.5, WOOD, M.WoodPlanks, { name = "Plate" })
	Kit.disc(model, origin * CF(0, 1.3, 0), radius * 1.25, 0.3, color:Lerp(INK, 0.15), M.Fabric, { collide = false, shadow = false })
	for i = 1, 8 do
		if i ~= 8 then -- l'entrée, face à la place
			local angle = ANG(0, rad(i * 45), 0)
			Kit.block(model, origin * angle * CF(0, 3.4, -radius - 0.3), V3(1, 5.4, 1), DARK_WOOD, M.Wood)
			if i ~= 7 then
				local middle = origin * ANG(0, rad(i * 45 + 22.5), 0) * CF(0, 0, -(radius + 0.3) * math.cos(rad(22.5)))
				for _, y in ipairs({ 3, 5 }) do
					Kit.block(model, middle * CF(0, y, 0), V3(2 * (radius + 0.3) * math.sin(rad(22.5)), 0.35, 0.35), if y == 3 then hex("F4EAD5") else color, M.Fabric, { collide = false })
				end
			end
		end
	end
	-- Un portique avec un énorme haltère suspendu.
	for _, side in ipairs({ -1, 1 }) do
		Kit.block(model, origin * CF(side * 9, 7.5, radius * 0.55), V3(1.6, 13, 1.6), DARK_WOOD, M.Wood)
	end
	Kit.block(model, origin * CF(0, 14.4, radius * 0.55), V3(22, 1.5, 1.8), DARK_WOOD, M.Wood)
	for _, x in ipairs({ -3, 3 }) do
		Kit.block(model, origin * CF(x, 12, radius * 0.55), V3(0.25, 3.6, 0.25), hex("C9CEDA"), M.Metal, { collide = false })
	end
	dumbbell(model, origin * CF(0, 9.6, radius * 0.55), 1.15, color)
	dumbbell(model, origin * CF(-radius * 0.55, 2.3, -3) * ANG(0, rad(65), 0), 0.38, color)
	dumbbell(model, origin * CF(radius * 0.55, 2.3, -4) * ANG(0, rad(-50), 0), 0.38, color)
	model.PrimaryPart = plate
	model:SetAttribute("MachineId", config.id)
	Kit.tag(model, "TrainMachine")
	local tag = Kit.billboard(plate, 17, 6, 18.5, 150)
	Kit.label(tag, { text = config.name, size = UDim2.fromScale(1, 0.44) })
	Kit.label(tag, { text = "+" .. NumberFormat.short(config.gain) .. " force/s", size = UDim2.fromScale(1, 0.3), position = UDim2.fromScale(0, 0.43), color = GOLD })
	if config.power > 0 then
		Kit.label(tag, { text = "Il faut " .. NumberFormat.short(config.power) .. " de force", size = UDim2.fromScale(1, 0.25), position = UDim2.fromScale(0, 0.75) })
	end
	return model
end

-- L'atelier : murs de brique, rideau de fer relevé, outils au mur.
local function powerShop(parent, origin)
	local shop = Kit.model(parent, "PowerShop")
	buildingBase(shop, origin, 54, 34)
	local brick, dark = hex("B4553D"), hex("8B3E2C")
	Kit.block(shop, origin * CF(0, 11, 16), V3(54, 20, 2), brick, M.Brick)
	for _, side in ipairs({ -1, 1 }) do
		Kit.block(shop, origin * CF(side * 26, 11, 3), V3(2, 20, 26), brick, M.Brick)
		Kit.block(shop, origin * CF(side * 23, 9.5, -11), V3(8, 17, 2.4), brick, M.Brick)
		for i = 0, 4 do -- pierres d'angle
			Kit.block(shop, origin * CF(side * 26.2, 2.8 + i * 3.7, -11.2), V3(if i % 2 == 0 then 3.4 else 2.4, 1.9, 3), hex("D9CDBB"), M.Cobblestone, { collide = false })
		end
		-- Fenêtre.
		Kit.block(shop, origin * CF(side * 27.1, 11, 3), V3(0.4, 7, 9), hex("BFE3F2"), M.Glass, { collide = false })
		Kit.block(shop, origin * CF(side * 27.2, 11, 3), V3(0.5, 0.6, 9.8), hex("F4EAD5"), M.Wood, { collide = false })
		Kit.block(shop, origin * CF(side * 27.2, 11, 3), V3(0.5, 7.8, 0.6), hex("F4EAD5"), M.Wood, { collide = false })
		Kit.block(shop, origin * CF(side * 27.3, 7.1, 3), V3(1.2, 0.7, 10.6), hex("D9CDBB"), M.Cobblestone, { collide = false })
	end
	Kit.block(shop, origin * CF(0, 19.6, -11), V3(54, 4, 2.4), brick, M.Brick)
	for i = 0, 3 do -- rideau de fer enroulé
		Kit.block(shop, origin * CF(0, 17.2 - i * 0.8, -11.2 + i * 0.1), V3(38, 0.7, 1.2), if i % 2 == 0 then hex("AAB2C2") else hex("8F98AA"), M.Metal, { collide = false })
	end
	Kit.block(shop, origin * CF(0, 22, 2.5), V3(58, 1.6, 31), dark, M.Brick)
	Kit.block(shop, origin * CF(0, 23.3, -12), V3(58, 1.4, 2), hex("D9CDBB"), M.Cobblestone)
	dumbbell(shop, origin * CF(0, 36, -6) * ANG(0, 0, rad(9)), 2.5, hex("E8392E"))
	titleBoard(shop, origin * CF(0, 27, -12.6), 40, 7, "POWER SHOP", SKY, hex("23435F"))
	-- Établi, outils et vendeur.
	Kit.block(shop, origin * CF(0, 2.9, -3), V3(24, 3.8, 4), hex("9A5B32"), M.WoodPlanks)
	Kit.block(shop, origin * CF(0, 4.9, -3), V3(25, 0.6, 5), hex("E0AE6C"), M.Wood, { collide = false })
	dumbbell(shop, origin * CF(-7, 6.4, -3) * ANG(0, rad(20), 0), 0.42, hex("2F8FE0"))
	Kit.block(shop, origin * CF(7, 6, -3) * ANG(0, rad(-15), 0), V3(3.4, 1.8, 2.2), hex("C23B2E"), M.Metal, { collide = false })
	Kit.block(shop, origin * CF(7, 7.3, -3) * ANG(0, rad(-15), 0), V3(1.8, 0.4, 0.4), hex("3B3F4C"), M.Metal, { collide = false })
	Kit.block(shop, origin * CF(0, 11.5, 14.8), V3(30, 9, 0.4), hex("D9B27C"), M.WoodPlanks, { collide = false })
	for i = -2, 2 do -- clés et marteaux accrochés
		local tool = origin * CF(i * 5.4, 11.5, 14.4)
		Kit.block(shop, tool, V3(0.7, 5.4, 0.4), if i % 2 == 0 then DARK_WOOD else hex("AAB2C2"), if i % 2 == 0 then M.Wood else M.Metal, { collide = false })
		Kit.block(shop, tool * CF(0, 2.7, 0), V3(if i % 2 == 0 then 3 else 1.9, 1.5, 0.7), hex("6F7686"), M.Metal, { collide = false })
	end
	for i = 0, 2 do -- pneus
		Kit.disc(shop, origin * CF(19.5, 2 + i * 1.9, 9), 6.5, 1.8, hex("2B2B33"), M.Rubber)
		Kit.disc(shop, origin * CF(19.5, 2 + i * 1.9, 9), 3.2, 1.85, hex("8F98AA"), M.Metal)
	end
	animated(shop, "turbinet", origin * CF(0, 1.6, 4), 1.5)
	local counter = Kit.block(shop, origin * CF(0, 4, -5), V3(10, 3, 3), WHITE, nil, { alpha = 1, collide = false, shadow = false })
	local prompt = Kit.prompt(counter, "Améliorer", "Power Shop", 0, 15)
	prompt:SetAttribute("Panel", "Shop")
	prompt:SetAttribute("Tab", "Power")
	return shop
end

-- Le kiosque des codes : un gros distributeur de cadeaux entre deux piles de paquets.
local function codeShop(parent, origin)
	local shop = Kit.model(parent, "EspaceCodes")
	buildingBase(shop, origin, 44, 30)
	local green, dark = hex("2F9E5B"), hex("1F6E40")
	local body = origin * CF(0, 1, 5)
	Kit.block(shop, body * CF(0, 1, 0), V3(21, 2, 13), dark, M.Metal)
	Kit.block(shop, body * CF(0, 11, 0), V3(19, 19, 11), green, M.SmoothPlastic)
	Kit.block(shop, body * CF(0, 21.2, 0), V3(21, 1.6, 13), dark, M.Metal)
	-- Vitrine avec des capsules de toutes les couleurs.
	Kit.block(shop, body * CF(3.4, 14.4, -5.6), V3(10.4, 9.6, 0.6), hex("F4EAD5"), nil, { collide = false })
	Kit.block(shop, body * CF(3.4, 14.4, -5.8), V3(9.2, 8.4, 0.6), hex("3A2317"), nil, { collide = false })
	local capsules = { hex("FF5A4A"), GOLD, SKY, PINK, MINT, WHITE }
	for i = 0, 11 do
		local cf = body * CF(6.6 - (i % 4) * 2.15, 11.5 + math.floor(i / 4) * 2.5, -6.3)
		Kit.ball(shop, cf, 2, capsules[i % 6 + 1], nil, { collide = false, shadow = false })
		Kit.disc(shop, cf, 2.06, 0.25, WHITE, nil, { collide = false, shadow = false })
	end
	-- Écran, clavier et trappe.
	local screen = Kit.block(shop, body * CF(-5.4, 15.8, -5.7), V3(6, 4.4, 0.6), hex("16301F"), nil, { collide = false })
	local gui = Kit.sign(screen, Enum.NormalId.Front, 40)
	Kit.label(gui, { text = "TON CODE", size = UDim2.fromScale(0.9, 0.42), position = UDim2.fromScale(0.05, 0.08), color = hex("A6F7B8"), stroke = false })
	Kit.label(gui, { text = "* * * *", size = UDim2.fromScale(0.9, 0.42), position = UDim2.fromScale(0.05, 0.52), color = WHITE, stroke = false })
	for i = 0, 11 do
		Kit.block(shop, body * CF(-3.6 - (i % 3) * 1.8, 12.2 - math.floor(i / 3) * 1.3, -5.8), V3(1.4, 0.95, 0.7), if i == 11 then hex("FF5A4A") else hex("F4EAD5"), nil, { collide = false, shadow = false })
	end
	Kit.block(shop, body * CF(3.4, 5.4, -5.7), V3(8.6, 4.2, 0.6), dark, M.Metal, { collide = false })
	Kit.block(shop, body * CF(3.4, 5, -5.9), V3(7, 2.8, 0.6), hex("1B120C"), nil, { collide = false })
	for _, item in ipairs({ { -15.5, -4, 5.4, PINK }, { -16.5, 4, 6.4, SKY }, { 15.5, -4, 5.8, GOLD }, { 16.5, 4.5, 5, hex("FF8A3D") } }) do
		local size = item[3]
		local gift = origin * CF(item[1], 1, item[2]) * ANG(0, rad(item[1] * 7 + item[2] * 9), 0)
		local ribbon = if item[4] == GOLD then hex("E8392E") else hex("FFF1CF")
		Kit.block(shop, gift * CF(0, size / 2, 0), V3(size, size, size), item[4], M.Fabric)
		Kit.block(shop, gift * CF(0, size / 2, 0), V3(size + 0.2, size + 0.1, size * 0.2), ribbon, M.Fabric, { collide = false })
		Kit.block(shop, gift * CF(0, size / 2, 0), V3(size * 0.2, size + 0.1, size + 0.2), ribbon, M.Fabric, { collide = false })
		for _, side in ipairs({ -1, 1 }) do
			Kit.egg(shop, gift * CF(side * size * 0.19, size * 1.1, 0) * ANG(0, 0, rad(side * 28)), V3(size * 0.42, size * 0.24, size * 0.2), ribbon, { collide = false })
		end
	end
	titleBoard(shop, origin * CF(0, 27, -1), 32, 7.5, "CODES", MINT, hex("1F6E40"))
	for _, side in ipairs({ -1, 1 }) do
		Kit.block(shop, origin * CF(side * 13.5, 14.5, 0.4), V3(1.5, 27, 1.5), DARK_WOOD, M.Wood)
	end
	local console = Kit.block(shop, body * CF(-5.4, 9, -7), V3(6, 6, 2), WHITE, nil, { alpha = 1, collide = false, shadow = false })
	local prompt = Kit.prompt(console, "Entrer un code", "Distributeur", 0, 16)
	prompt:SetAttribute("Panel", "Codes")
	animated(shop, "plumiche", origin * CF(9, 1, -9), 1)
	return shop
end

-- Cylindre entre deux points (tuyaux).
local function pipe(parent, from, to, width, color, extra)
	extra = extra or {}
	extra.cf = CFrame.lookAt(from:Lerp(to, 0.5), to) * ANG(0, rad(90), 0)
	extra.size = V3((to - from).Magnitude, width, width)
	extra.shape = Enum.PartType.Cylinder
	extra.color, extra.material = color, extra.material or M.Metal
	extra.collide = false
	return Kit.part(parent, extra)
end

-- Tuyau coudé : une suite de points, avec une bride à chaque angle.
local function pipeline(parent, origin, points, width, color)
	local flange = color:Lerp(INK, 0.35)
	for i = 1, #points - 1 do
		local from, to = (origin * CF(points[i])).Position, (origin * CF(points[i + 1])).Position
		pipe(parent, from, to, width, color)
		local direction = (to - from).Unit
		pipe(parent, from + direction * width * 0.55, from + direction * (width * 0.55 + 0.7), width * 1.35, flange)
		pipe(parent, to - direction * (width * 0.55 + 0.7), to - direction * width * 0.55, width * 1.35, flange)
		if i > 1 then
			Kit.ball(parent, CF(from), width * 1.06, color, M.Metal, { collide = false })
		end
	end
end

local function gear(parent, cf, radius, teeth, color, speed)
	-- Engrenage vertical qui tourne sur son axe (Z local).
	local model = Kit.model(parent, "Engrenage")
	local center = cf * ANG(rad(90), 0, 0)
	local hub = Kit.disc(model, center, radius * 1.72, 1.6, color, M.Metal, { collide = false })
	Kit.disc(model, center, radius * 1.15, 1.8, color:Lerp(INK, 0.3), M.Metal, { collide = false })
	Kit.disc(model, center, radius * 0.5, 2.4, hex("D9A441"), M.Metal, { collide = false })
	for i = 1, teeth do
		Kit.block(model, center * ANG(0, i / teeth * math.pi * 2, 0) * CF(0, 0, -radius * 0.95), V3(radius * 1.7 / teeth * 1.5, 1.5, radius * 0.34), color, M.Metal, { collide = false })
	end
	model.PrimaryPart = hub
	model:SetAttribute("SpinSpeed", speed)
	model:SetAttribute("SpinCenter", center)
	Kit.tag(model, "SpinRing")
end

-- LA machine de fusion : deux cuves, une chaudière au milieu, des tuyaux, des engrenages et un tapis de sortie.
local function fusionMachine(parent, origin)
	local lab = Kit.model(parent, "MachineFusion")
	local iron, steel, copper, brass = hex("4A4F5E"), hex("8F98AA"), hex("B8693C"), hex("D9A441")
	local glow = hex("FF8A3D")
	-- Socle à deux niveaux, bandes de sécurité devant.
	Kit.block(lab, origin * CF(0, 0.6, 2), V3(86, 1.2, 50), STONE, M.Cobblestone)
	Kit.block(lab, origin * CF(0, 1.5, 4), V3(80, 1.2, 42), iron, M.DiamondPlate)
	for i = -9, 9 do
		Kit.block(lab, origin * CF(i * 4.2, 2.14, -15.6), V3(2.2, 0.1, 2.6) , if i % 2 == 0 then hex("E8B52E") else hex("2B2B33"), nil, { collide = false, shadow = false })
	end
	Kit.block(lab, origin * CF(0, 0.5, -25), V3(26, 1, 5), STONE, M.Cobblestone)

	-- Chaudière centrale, cerclée et rivetée.
	local boiler = origin * CF(0, 2.1, 6)
	Kit.disc(lab, boiler * CF(0, 2, 0), 32, 4, iron, M.DiamondPlate)
	Kit.disc(lab, boiler * CF(0, 15, 0), 27, 23, copper, M.Metal)
	for _, y in ipairs({ 4.6, 10.5, 21, 26.2 }) do
		Kit.disc(lab, boiler * CF(0, y, 0), 28.4, 1.5, brass, M.Metal)
		for i = 1, 20 do
			Kit.ball(lab, boiler * ANG(0, i / 20 * math.pi * 2, 0) * CF(0, y, -14.2), 0.9, hex("F0CE84"), M.Metal, { collide = false, shadow = false })
		end
	end
	for i, item in ipairs({ { 27, 3 }, { 21.5, 3 }, { 14.5, 2.6 }, { 8, 2.4 } }) do -- dôme
		Kit.disc(lab, boiler * CF(0, 25.4 + i * 2.6, 0), item[1], item[2], copper:Lerp(WHITE, i * 0.04), M.Metal)
	end
	-- Hublot : on voit le feu de la fusion.
	local port = boiler * CF(0, 15.6, -13.4) * ANG(rad(90), 0, 0)
	Kit.disc(lab, port, 15.5, 3, iron, M.Metal, { collide = false })
	Kit.disc(lab, port * CF(0, -0.9, 0), 13.4, 2.4, brass, M.Metal, { collide = false })
	local fire = Kit.disc(lab, port * CF(0, -1.5, 0), 10.8, 1.6, glow, M.Neon, { name = "ReactorCore", collide = false, shadow = false })
	Kit.disc(lab, port * CF(0, -1.7, 0), 6.4, 1.6, hex("FFE08A"), M.Neon, { collide = false, shadow = false })
	Kit.disc(lab, port * CF(0, -2.1, 0), 11, 1.4, hex("FFD9B0"), M.Glass, { alpha = 0.72, collide = false, shadow = false })
	for i = 1, 10 do
		Kit.ball(lab, port * ANG(0, i / 10 * math.pi * 2, 0) * CF(0, -2.1, -6.1), 1.1, hex("F0CE84"), M.Metal, { collide = false, shadow = false })
	end
	for i = -1, 1, 2 do -- barreaux
		Kit.block(lab, port * CF(0, -2.8, 0) * ANG(0, rad(i * 45), 0), V3(0.6, 0.6, 11.6), iron, M.Metal, { collide = false })
	end
	Kit.light(fire, glow, 40, 1.6)
	Kit.particles(fire, { color = hex("FFC27A"), rate = 12, size = 0.6, speed = 6, life = 1.4, spread = 60, direction = Enum.NormalId.Front })
	-- Cheminée double.
	for _, side in ipairs({ -1, 1 }) do
		local stack = boiler * CF(side * 5, 0, 8)
		Kit.disc(lab, stack * CF(0, 36, 0), 5, 22, iron, M.Metal)
		Kit.disc(lab, stack * CF(0, 40, 0), 5.6, 1.4, brass, M.Metal)
		local mouth = Kit.disc(lab, stack * CF(0, 47.4, 0), 6.4, 2.2, iron, M.Metal)
		Kit.particles(mouth, { texture = "rbxasset://textures/particles/smoke_main.dds", color = hex("F1E9DF"), rate = 6, size = 4, sizeEnd = 11, speed = 9, life = 4, spread = 12, alpha = 0.45, light = 0.1 })
	end

	-- Une cuve de chaque côté, avec la créature dedans.
	for index, side in ipairs({ -1, 1 }) do
		local tube = origin * CF(side * 29, 2.1, 3)
		local tint = if side < 0 then hex("7ACB6B") else hex("5DB9FF")
		Kit.disc(lab, tube * CF(0, 1.8, 0), 18.5, 3.6, iron, M.DiamondPlate)
		Kit.disc(lab, tube * CF(0, 4, 0), 16.4, 1, brass, M.Metal)
		Kit.disc(lab, tube * CF(0, 11.5, 0), 14, 14.4, hex("DDF3FA"), M.Glass, { alpha = 0.72, shadow = false })
		Kit.disc(lab, tube * CF(0, 6.8, 0), 13.2, 4.6, tint, M.Glass, { alpha = 0.45, collide = false, shadow = false })
		Kit.disc(lab, tube * CF(0, 19.2, 0), 16.4, 1.4, brass, M.Metal)
		Kit.disc(lab, tube * CF(0, 21, 0), 15, 2.6, iron, M.Metal)
		Kit.disc(lab, tube * CF(0, 23.2, 0), 10, 2, iron, M.Metal)
		for i = 1, 6 do -- montants
			local rod = tube * ANG(0, rad(i * 60 + 30), 0) * CF(0, 11.5, -7.5)
			Kit.disc(lab, rod, 0.9, 15, steel, M.Metal, { collide = false })
			Kit.ball(lab, rod * CF(0, -7, 0), 1.5, brass, M.Metal, { collide = false, shadow = false })
			Kit.ball(lab, rod * CF(0, 7, 0), 1.5, brass, M.Metal, { collide = false, shadow = false })
		end
		animated(lab, if side < 0 then "champidou" else "gouttalo", tube * CF(0, 4.9, 0), 1.9)
		-- Du haut et du bas de la cuve vers la chaudière.
		pipeline(lab, origin, { V3(side * 29, 25.6, 3), V3(side * 29, 30.5, 3), V3(side * 10, 30.5, 5) }, 3.4, copper)
		pipeline(lab, origin, { V3(side * 20.5, 5.4, 6), V3(side * 12, 5.4, 6) }, 2.8, steel)
		pipeline(lab, origin, { V3(side * 33, 25, 8), V3(side * 33, 36, 10), V3(side * 13, 36, 14), V3(side * 5, 32, 14) }, 1.5, brass)
		gear(lab, origin * CF(side * 18.6, 24.5, -4), 5.6, 12, steel, side * 0.7)
		gear(lab, origin * CF(side * 12.2, 30.5, -4.4), 3.6, 8, brass, -side * 1.09)
		pipe(lab, (origin * CF(side * 18.6, 24.5, -4)).Position, (origin * CF(side * 18.6, 24.5, 3)).Position, 1.4, iron)
		-- Manomètres.
		local gauge = boiler * ANG(0, rad(-side * 42), 0) * CF(0, 7.6, -14) * ANG(rad(90), 0, 0)
		Kit.disc(lab, gauge, 4.4, 1.4, brass, M.Metal, { collide = false })
		Kit.disc(lab, gauge * CF(0, -0.5, 0), 3.6, 0.8, hex("FFF6E3"), nil, { collide = false, shadow = false })
		Kit.block(lab, gauge * CF(0, -1, 0) * ANG(0, rad(side * 40), 0) * CF(0, 0, -0.7), V3(0.3, 0.2, 1.7), hex("E8392E"), nil, { collide = false, shadow = false })
		-- Numéro de la cuve.
		local plate = Kit.block(lab, tube * CF(0, 21, -7.6), V3(4.4, 2.6, 0.5), hex("FFF6E3"), nil, { collide = false })
		local number = Kit.sign(plate, Enum.NormalId.Front, 40)
		Kit.label(number, { text = tostring(3 - index), color = INK, stroke = false })
		-- Lampes d'alarme.
		Kit.disc(lab, origin * CF(side * 38, 4.6, -14), 1.4, 5, iron, M.Metal)
		Kit.ball(lab, origin * CF(side * 38, 7.8, -14), 2.2, hex("FF5A4A"), M.Neon, { collide = false, shadow = false })
	end

	-- Sortie : toboggan et tapis roulant sous le hublot.
	Kit.block(lab, origin * CF(0, 6.4, -10.6) * ANG(rad(-32), 0, 0), V3(9, 0.7, 7), steel, M.Metal)
	for _, side in ipairs({ -1, 1 }) do
		Kit.block(lab, origin * CF(side * 4.6, 7, -10.6) * ANG(rad(-32), 0, 0), V3(0.6, 1.8, 7), iron, M.Metal)
	end
	Kit.block(lab, origin * CF(0, 3.2, -15.6), V3(11, 2.2, 8.4), iron, M.Metal)
	Kit.block(lab, origin * CF(0, 4.4, -15.6), V3(9, 0.4, 8.6), hex("2B2B33"), M.Rubber)
	for i = 0, 5 do
		Kit.block(lab, origin * CF(0, 4.65, -12 - i * 1.45), V3(9, 0.15, 0.35), hex("4A4A55"), M.Rubber, { collide = false, shadow = false })
	end

	-- Pupitre : écran, levier et boutons.
	local desk = origin * CF(-15, 2.1, -15)
	Kit.block(lab, desk * CF(0, 2.2, 0), V3(9, 4.4, 4), iron, M.Metal)
	Kit.block(lab, desk * CF(0, 4.9, -0.6) * ANG(rad(-28), 0, 0), V3(9.4, 0.7, 4.6), steel, M.Metal, { collide = false })
	for i = 0, 3 do
		Kit.disc(lab, desk * CF(3 - i * 1.5, 5.3, -1) * ANG(rad(-28), 0, 0), 1.1, 0.5, ({ hex("E8392E"), GOLD, MINT, SKY })[i + 1], nil, { collide = false, shadow = false })
	end
	pipe(lab, (desk * CF(-3.4, 5, 0)).Position, (desk * CF(-4, 9, 0.8)).Position, 0.5, steel)
	Kit.ball(lab, desk * CF(-4, 9.2, 0.8), 1.5, hex("E8392E"), nil, { collide = false })
	titleBoard(lab, origin * CF(0, 30.4, -11), 30, 6, "FUSION", hex("FFB04D"), hex("5E2C1B"))
	for _, x in ipairs({ -9, 9 }) do
		Kit.block(lab, origin * CF(x, 35, -10.6), V3(0.35, 5, 0.35), steel, M.Metal, { collide = false })
	end
	local console = Kit.block(lab, desk * CF(0, 4, -2), V3(8, 5, 3), WHITE, nil, { alpha = 1, collide = false, shadow = false })
	local prompt = Kit.prompt(console, "Fusionner", "Machine de fusion", 0, 20)
	prompt:SetAttribute("Panel", "Fusion")
	return lab
end

local function rebirthShrine(parent, origin)
	local shrine = Kit.model(parent, "SanctuaireRebirth")
	for i = 0, 3 do
		Kit.disc(shrine, origin * CF(0, 0.6 + i * 1.2, 2), 50 - i * 9, 1.2, if i % 2 == 0 then hex("A78BD6") else hex("8A6CC0"), M.Brick)
	end
	-- Rampe d'accès.
	Kit.block(shrine, origin * CF(0, 2.1, -20) * ANG(rad(-15.5), 0, 0) * ANG(0, rad(180), 0), V3(12, 0.8, 19), hex("A78BD6"), M.Brick)
	local portal = origin * CF(0, 16, 6)
	Kit.ring(shrine, portal, 10.5, 24, 2.2, { VIOLET, hex("C9A8FF") }, M.Marble, { upright = true, depth = 2.4 })
	Kit.disc(shrine, portal * ANG(rad(90), 0, 0), 19, 0.4, hex("B98CFF"), M.Neon, { alpha = 0.35, collide = false, shadow = false })
	local heart = Kit.ball(shrine, portal, 5, WHITE, M.Neon, { collide = false, shadow = false })
	Kit.light(heart, VIOLET, 40, 1.8)
	Kit.particles(heart, { color = hex("D9C4FF"), rate = 20, size = 0.9, speed = 8, life = 2, spread = 180 })
	for i = 1, 6 do
		local pillar = origin * ANG(0, rad(i * 60 + 30), 0) * CF(0, 0, -20) * CF(0, 0, 2)
		Kit.disc(shrine, pillar * CF(0, 9, 0), 2.6, 15, hex("8A6CC0"), M.Cobblestone)
		Kit.block(shrine, pillar * CF(0, 18, 0) * ANG(rad(45), 0, rad(45)), V3(2.4, 2.4, 2.4), VIOLET, M.Neon, { collide = false, shadow = false })
	end
	titleBoard(shrine, origin * CF(0, 32, 6), 34, 8, "REBIRTH", VIOLET)
	local altar = Kit.disc(shrine, origin * CF(0, 5.8, -3), 5, 2, GOLD, M.Foil)
	local prompt = Kit.prompt(altar, "Renaître", "Sanctuaire", 0, 16)
	prompt:SetAttribute("Panel", "Rebirth")
	return shrine
end

-- Petit panneau de classement, posé près des bases.
local function leaderboard(parent, origin, id, color)
	local model = Kit.model(parent, "Classement_" .. id)
	for _, side in ipairs({ -1, 1 }) do
		Kit.block(model, origin * CF(side * 7.6, 7.5, 0), V3(1.3, 15, 1.3), DARK_WOOD, M.Wood)
		Kit.block(model, origin * CF(side * 7.6, 0.5, 0), V3(2.6, 1, 2.6), STONE, M.Cobblestone)
	end
	local screen = Kit.block(model, origin * CF(0, 8.6, 0), V3(14.4, 11.4, 0.8), hex("2A1A11"), M.Wood, { name = "Screen" })
	screen:SetAttribute("Board", id)
	Kit.tag(screen, "LeaderboardScreen")
	Kit.block(model, origin * CF(0, 14.8, 0), V3(17.4, 1, 1.8), color, nil, { collide = false })
	Kit.block(model, origin * CF(0, 15.6, 0.1), V3(18.6, 0.7, 4), hex("B93226"), M.WoodPlanks, { collide = false })
	local prompt = Kit.prompt(screen, "Voir le Top 100", "Classement", 0, 12)
	prompt:SetAttribute("Panel", "Leaderboards")
end

local function podium(parent)
	local model = Kit.model(parent, "Podium")
	Kit.disc(model, CF(0, 0.8, 0), 46, 1.6, hex("8E8794"), M.Cobblestone)
	Kit.disc(model, CF(0, 1.9, 0), 41, 0.6, hex("B93226"), M.Fabric)
	local medals = { { 0, 0, 7, hex("FFC93C") }, { -11.5, 2, 4.6, hex("C8D4E6") }, { 11.5, 2, 3.2, hex("D9884A") } }
	for rank, medal in ipairs(medals) do
		local stand = Kit.disc(model, CF(medal[1], 2 + medal[3] / 2, medal[2]), 9.4, medal[3], medal[4], M.Foil, { name = "Stand" .. rank })
		stand:SetAttribute("Rank", rank)
		stand:SetAttribute("TopY", 2 + medal[3])
		Kit.tag(stand, "PodiumStand")
		local plate = Kit.block(model, CF(medal[1], 2 + medal[3] / 2, medal[2] - 4.7), V3(5.4, 2.4, 0.5), INK, nil, { name = "Plate" })
		local gui = Kit.sign(plate, Enum.NormalId.Front, 50)
		Kit.label(gui, { name = "PlayerName", text = "N° " .. rank, color = GOLD, stroke = false, size = UDim2.fromScale(0.92, 0.8), position = UDim2.fromScale(0.04, 0.1) })
	end
	return model
end

-- ===== Niveaux =====

local function chest(parent, origin, island, color)
	local model = Kit.model(parent, "Coffre")
	Kit.disc(model, origin * CF(0, 0.5, 0), 14, 1, STONE, M.Cobblestone)
	local body = Kit.block(model, origin * CF(0, 3, 0), V3(8, 4, 5.4), hex("B9774A"), M.WoodPlanks)
	Kit.part(model, { cf = origin * CF(0, 5, 0), size = V3(8, 5.4, 5.4), shape = Enum.PartType.Cylinder, color = hex("D9955C"), material = M.WoodPlanks })
	for _, x in ipairs({ -3, 0, 3 }) do
		Kit.block(model, origin * CF(x, 3.1, 0), V3(0.9, 4.2, 5.7), GOLD, M.Foil)
	end
	Kit.block(model, origin * CF(0, 4.6, -2.9), V3(1.9, 2.2, 0.6), color, M.Neon)
	local tag = Kit.billboard(body, 12, 3.4, 7.5, 110)
	Kit.label(tag, { text = "Coffre", color = GOLD })
	local prompt = Kit.prompt(body, "Ouvrir", "Coffre", 0.5, 12)
	prompt:SetAttribute("Chest", island.id)
	Kit.particles(body, { color = GOLD, rate = 5, size = 0.6, speed = 3, life = 1.5, spread = 60 })
end

-- Décor propre à chaque niveau. Repère : centre du niveau, l'avant (-Z) regarde la place, le fond est +Z.
local themes = {}

-- Position au hasard sur le pourtour, jamais devant l'entrée.
local function edge(center, rng, low, high)
	local angle = rng:NextNumber(rad(-130), rad(130))
	local radius = rng:NextNumber(low, high)
	return center * CF(math.sin(angle) * radius, 0, math.cos(angle) * radius)
end

function themes.plaine(parent, center, rng)
	-- Une ferme : moulin, meules de foin, clôture et arbres.
	local mill = center * CF(0, 0, 92)
	Kit.disc(parent, mill * CF(0, 3, 0), 24, 6, STONE, M.Cobblestone)
	for i = 0, 4 do
		Kit.disc(parent, mill * CF(0, 10 + i * 8, 0), 21 - i * 2, 8.2, if i % 2 == 0 then hex("F4EAD5") else hex("E9DABB"), M.WoodPlanks)
	end
	for i = 0, 3 do
		Kit.disc(parent, mill * CF(0, 48 + i * 3, 0), 15 - i * 3.8, 3.2, hex("C23B2E"), M.WoodPlanks)
	end
	local sails = Kit.model(parent, "Ailes")
	local hub = mill * CF(0, 42, -9.5)
	sails.PrimaryPart = Kit.ball(sails, hub, 3, DARK_WOOD, M.Wood, { collide = false })
	local axis = hub * ANG(rad(90), 0, 0)
	for i = 0, 3 do
		local arm = axis * ANG(0, rad(i * 90), 0)
		Kit.block(sails, arm * CF(0, 0, -13), V3(0.9, 0.9, 25), DARK_WOOD, M.Wood, { collide = false })
		Kit.block(sails, arm * CF(2.4, 0.1, -15), V3(4.4, 0.3, 19), hex("FFF6E3"), M.Fabric, { collide = false })
	end
	sails:SetAttribute("SpinSpeed", 0.35)
	sails:SetAttribute("SpinCenter", axis)
	Kit.tag(sails, "SpinRing")
	for _ = 1, 9 do
		local hay = edge(center, rng, 95, 122) * ANG(0, rng:NextNumber(0, 6), 0)
		Kit.part(parent, { cf = hay * CF(0, 3, 0), size = V3(7, 6, 6), shape = Enum.PartType.Cylinder, color = hex("E3B84C"), material = M.Grass })
	end
	for i = 1, 16 do
		tree(parent, edge(center, rng, 100, 130), if i % 3 == 0 then "pine" else "round", rng:NextNumber(0.9, 1.4), rng)
	end
end

function themes.volcan(parent, center, rng)
	local cone = center * CF(0, 0, 86)
	for i = 0, 11 do
		Kit.disc(parent, cone * CF(0, 3.6 + i * 6.6, 0), 92 - i * 6.6, 7, hex("4A3033"):Lerp(hex("2B1D1F"), i / 11), M.Basalt)
	end
	local lava = Kit.disc(parent, cone * CF(0, 79.6, 0), 15, 1.2, hex("FF6A1F"), M.Neon)
	Kit.light(lava, hex("FF7A2E"), 60, 2)
	Kit.particles(lava, { color = hex("FF8A3D"), rate = 24, size = 2.4, speed = 30, life = 2.4, spread = 22, accel = V3(0, -18, 0) })
	Kit.particles(lava, { texture = "rbxasset://textures/particles/smoke_main.dds", color = hex("5A4650"), rate = 7, size = 9, sizeEnd = 24, speed = 11, life = 6, spread = 16, alpha = 0.5, light = 0 })
	for i = -1, 1 do -- coulées
		local angle = rad(i * 34)
		for j = 0, 11 do
			local r = 9.5 + j * 3.3
			Kit.block(parent, cone * CF(math.sin(angle) * r, 77 - j * 6.6, -math.cos(angle) * r) * ANG(0, -angle, 0), V3(4.6 - math.abs(i), 7.4, 3.4), hex("FF6A1F"), M.Neon, { collide = false, shadow = false })
		end
		Kit.disc(parent, cone * CF(math.sin(angle) * 54, 0.3, -math.cos(angle) * 54), 15 - math.abs(i) * 4, 0.5, hex("FF6A1F"), M.Neon, { collide = false, shadow = false })
	end
	for _ = 1, 26 do
		rock(parent, edge(center, rng, 98, 130) * CF(0, 1, 0), rng:NextNumber(5, 13), hex("3A2A2C"), rng)
	end
	for _ = 1, 8 do -- troncs brûlés
		local trunk = edge(center, rng, 90, 122) * ANG(rng:NextNumber(-0.2, 0.2), rng:NextNumber(0, 6), rng:NextNumber(-0.2, 0.2))
		Kit.disc(parent, trunk * CF(0, 6, 0), 2, 13, hex("2A1D1B"), M.Wood)
		Kit.block(parent, trunk * CF(1.8, 9, 0) * ANG(0, 0, rad(-48)), V3(0.9, 6, 0.9), hex("2A1D1B"), M.Wood, { collide = false })
	end
end

function themes.glacier(parent, center, rng)
	for i = 1, 30 do
		local angle = rad(-118 + i / 30 * 236)
		local radius = rng:NextNumber(104, 128)
		local height = rng:NextNumber(20, 58)
		Kit.block(parent, center * CF(math.sin(angle) * radius, height * 0.3, math.cos(angle) * radius) * ANG(rng:NextNumber(-0.25, 0.25), rng:NextNumber(0, 3), rng:NextNumber(-0.25, 0.25)), V3(height * 0.26, height, height * 0.26), hex("9ADCFF"):Lerp(hex("F2FBFF"), rng:NextNumber()), if i % 4 == 0 then M.Glass else M.Ice, { alpha = if i % 4 == 0 then 0.25 else 0.08 })
	end
	-- Lac gelé et igloo.
	Kit.disc(parent, center * CF(10, 0.7, 62), 62, 0.6, hex("A9DDF5"), M.Ice, { shadow = false })
	local igloo = center * CF(-52, 0, 74)
	for i = 0, 4 do
		Kit.disc(parent, igloo * CF(0, 1.6 + i * 3.1, 0), math.sqrt(1 - (i / 5.4) ^ 2) * 30, 3.2, if i % 2 == 0 then hex("F2FBFF") else hex("DDF1FB"), M.Snow)
	end
	Kit.block(parent, igloo * CF(0, 4.4, -16), V3(11, 8.8, 8), hex("F2FBFF"), M.Snow)
	Kit.block(parent, igloo * CF(0, 3.4, -20.1), V3(6.4, 6.8, 0.4), hex("3E6C8C"), nil, { collide = false })
	for _ = 1, 16 do
		Kit.egg(parent, edge(center, rng, 84, 128) * CF(0, 0.4, 0), V3(rng:NextNumber(12, 24), 6, rng:NextNumber(12, 24)), WHITE)
	end
	for _ = 1, 14 do -- sapins enneigés
		local pine = edge(center, rng, 92, 124)
		Kit.disc(parent, pine * CF(0, 2, 0), 1.6, 5, hex("6E4A33"), M.Wood)
		for i = 0, 3 do
			Kit.egg(parent, pine * CF(0, 5.4 + i * 3, 0), V3(10 - i * 2.2, 4.6, 10 - i * 2.2), if i % 2 == 0 then hex("2F7F66") else hex("EAF7FC"), { collide = false })
		end
	end
end

function themes.nebula(parent, center, rng)
	-- Un cratère de météorite : la pierre tombée du ciel est au fond.
	local meteor = center * CF(0, 0, 76)
	for i = 1, 22 do
		local angle = i / 22 * math.pi * 2
		rock(parent, meteor * CF(math.cos(angle) * 34, 2.4, math.sin(angle) * 34), rng:NextNumber(10, 17), hex("5B5470"), rng)
	end
	Kit.disc(parent, meteor * CF(0, 0.5, 0), 60, 0.6, hex("2C2742"), M.Slate)
	for i, item in ipairs({ { 0, 9, 0, 24 }, { 8, 15, 4, 15 }, { -9, 12, -3, 14 }, { 2, 5, -11, 13 } }) do
		Kit.block(parent, meteor * CF(item[1], item[2], item[3]) * ANG(i * 0.7, i * 1.3, i * 0.4), V3(item[4], item[4] * 0.85, item[4] * 0.9), hex("3B3452"):Lerp(hex("6B6088"), i * 0.15), M.Slate)
	end
	crystalCluster(parent, meteor * CF(-6, 16, -8) * ANG(rad(-24), 0, rad(18)), VIOLET, 2.2, true)
	crystalCluster(parent, meteor * CF(10, 10, -9) * ANG(rad(-38), 0, rad(-26)), PINK, 1.6, true)
	for _ = 1, 14 do -- pierres en lévitation
		rock(parent, edge(center, rng, 70, 126) * CF(0, rng:NextNumber(22, 54), 0), rng:NextNumber(5, 12), hex("6B6088"), rng)
	end
	for i = 1, 16 do
		crystalCluster(parent, edge(center, rng, 94, 128), if i % 2 == 0 then VIOLET else PINK, rng:NextNumber(1, 2.2), false)
	end
	-- Un observatoire.
	local dome = center * CF(64, 0, 66)
	Kit.disc(parent, dome * CF(0, 7, 0), 26, 14, hex("D9CDBB"), M.Brick)
	Kit.disc(parent, dome * CF(0, 14.4, 0), 28, 1.4, hex("8E8794"), M.Cobblestone)
	for i = 0, 4 do
		Kit.disc(parent, dome * CF(0, 16.4 + i * 2.6, 0), math.sqrt(1 - (i / 5.2) ^ 2) * 24, 2.8, hex("46538A"), M.Metal)
	end
	Kit.part(parent, { cf = dome * CF(-5, 27, -9) * ANG(0, rad(62), rad(38)), size = V3(22, 5, 5), shape = Enum.PartType.Cylinder, color = hex("E8C55F"), material = M.Metal, collide = false })
end

function themes.citadel(parent, center, rng)
	local stone, roof = hex("E6DFCF"), hex("2E8C80")
	for _, spot in ipairs({ { -46, 76, 50 }, { 46, 76, 50 }, { -84, 40, 36 }, { 84, 40, 36 }, { 0, 100, 74 } }) do
		local tower = center * CF(spot[1], 0, spot[2])
		Kit.disc(parent, tower * CF(0, spot[3] / 2, 0), 20, spot[3], stone, M.Brick)
		Kit.disc(parent, tower * CF(0, 2.5, 0), 24, 5, hex("B9AF9C"), M.Cobblestone)
		Kit.disc(parent, tower * CF(0, spot[3] + 1.5, 0), 24, 3, hex("B9AF9C"), M.Cobblestone)
		for i = 1, 8 do -- créneaux
			Kit.block(parent, tower * ANG(0, rad(i * 45), 0) * CF(0, spot[3] + 4.4, -10.6), V3(4, 3, 2), stone, M.Brick)
		end
		for i = 0, 5 do
			Kit.disc(parent, tower * CF(0, spot[3] + 4.4 + i * 3, 0), 17 - i * 2.9, 3.1, roof:Lerp(WHITE, i * 0.03), M.WoodPlanks)
		end
		Kit.block(parent, tower * CF(0, spot[3] * 0.62, -10.1), V3(3, 6, 0.6), hex("3A2A22"), nil, { collide = false })
	end
	for _, item in ipairs({ { 0, 76, 74, 0 }, { -65, 58, 34, -64 }, { 65, 58, 34, 64 } }) do
		local wall = center * CF(item[1], 0, item[2]) * ANG(0, rad(item[4]), 0)
		Kit.block(parent, wall * CF(0, 12, 0), V3(item[3], 24, 5), stone, M.Brick)
		for i = 0, math.floor(item[3] / 7) - 1 do
			Kit.block(parent, wall * CF(-item[3] / 2 + 4 + i * 7, 25.4, 0), V3(4, 3, 5), stone, M.Brick)
		end
	end
	Kit.block(parent, center * CF(0, 8, 73.2), V3(15, 16, 0.8), DARK_WOOD, M.WoodPlanks, { collide = false })
	for _, side in ipairs({ -1, 1 }) do
		Kit.block(parent, center * CF(side * 20, 13, 73), V3(7, 17, 0.4), hex("C23B2E"), M.Fabric, { collide = false })
		Kit.block(parent, center * CF(side * 20, 15, 72.7), V3(3, 3, 0.4) , GOLD, M.Foil, { collide = false })
	end
	Kit.disc(parent, center * CF(0, 2.5, 52), 26, 5, hex("B9AF9C"), M.Cobblestone)
	animated(parent, "skyfusion_prime", center * CF(0, 5, 52), 2.6)
	for i = 1, 10 do
		tree(parent, edge(center, rng, 108, 130), if i % 2 == 0 then "pine" else "sky", rng:NextNumber(1, 1.5), rng)
	end
end

local looks = {
	plaine = { ground = "86D052", material = M.Grass, stone = "8E8794", color = "FFC93C", sign = "4B7F2A" },
	volcan = { ground = "5A3A36", material = M.Basalt, stone = "3A2426", color = "FF7A2E", sign = "7A2A16" },
	glacier = { ground = "EEF8FC", material = M.Snow, stone = "8FB6CC", color = "5CC8FF", sign = "24597C" },
	nebula = { ground = "6A5F8C", material = M.Slate, stone = "4A4266", color = "B98CFF", sign = "40306E" },
	citadel = { ground = "9CC6A4", material = M.Cobblestone, stone = "B9AF9C", color = "35D0B0", sign = "1F6A61" },
}

-- Porte d'un niveau : deux piliers et un grand panneau. On passe dessous à pied.
local function gate(parent, origin, zone, look)
	local model = Kit.model(parent, "Porte")
	local stone = hex(look.stone)
	for _, side in ipairs({ -1, 1 }) do
		local pillar = origin * CF(side * 17, 0, 0)
		Kit.block(model, pillar * CF(0, 2, 0), V3(9, 4, 9), stone:Lerp(INK, 0.15), M.Cobblestone)
		for i = 0, 4 do
			Kit.block(model, pillar * CF(0, 6 + i * 4, 0) * ANG(0, rad((i % 2) * 4 - 2), 0), V3(6.4, 4.1, 6.4), stone:Lerp(WHITE, (i % 2) * 0.1), M.Cobblestone)
		end
		Kit.block(model, pillar * CF(0, 24.8, 0), V3(8, 1.8, 8), stone:Lerp(INK, 0.15), M.Cobblestone)
		Kit.ball(model, pillar * CF(0, 27.8, 0), 4.4, hex(look.color), M.SmoothPlastic, { shadow = false })
		for i = 1, 11 do -- muret de chaque côté de la porte
			local angle = rad(side * (8 + i * 3.4))
			local cf = origin * CF(0, 0, Zones.Radius - 2) * ANG(0, angle, 0) * CF(0, 1.8, -Zones.Radius + 2)
			Kit.block(model, cf, V3(8.1, 3.6 + (i % 2) * 0.5, 3), stone:Lerp(WHITE, (i % 3) * 0.06), M.Cobblestone)
		end
	end
	local board = Kit.block(model, origin * CF(0, 21, 0), V3(34, 10, 1.6), hex(look.sign), M.WoodPlanks)
	for _, y in ipairs({ 15.7, 26.3 }) do
		Kit.block(model, origin * CF(0, y, 0), V3(36, 1.3, 2.4), DARK_WOOD, M.Wood)
	end
	local gui = Kit.sign(board, Enum.NormalId.Front, 24)
	Kit.label(gui, { text = "NIVEAU " .. zone.level, size = UDim2.fromScale(0.94, 0.34), position = UDim2.fromScale(0.03, 0.05), color = hex(look.color):Lerp(WHITE, 0.25) })
	Kit.label(gui, { text = zone.name, size = UDim2.fromScale(0.94, 0.34), position = UDim2.fromScale(0.03, 0.37) })
	Kit.label(gui, { text = if zone.power > 0 then NumberFormat.short(zone.power) .. " de force" else "Ouvert à tous", size = UDim2.fromScale(0.94, 0.24), position = UDim2.fromScale(0.03, 0.71), color = GOLD })
	local back = Kit.sign(board, Enum.NormalId.Back, 24)
	Kit.label(back, { text = "RETOUR À LA PLACE", size = UDim2.fromScale(0.9, 0.5), position = UDim2.fromScale(0.05, 0.25) })
end

local function level(parent, zone)
	local look = looks[zone.id]
	local rng = Random.new(zone.level * 97)
	local model = Kit.model(parent, "Niveau" .. zone.level)
	local center = CFrame.lookAt(zone.position, V3(0, 0, 0))
	local color = hex(look.color)
	Kit.disc(model, center * CF(0, 0.15, 0), Zones.Radius * 2 + 5, 0.6, hex(look.stone), M.Cobblestone, { shadow = false })
	Kit.disc(model, center * CF(0, 0.3, 0), Zones.Radius * 2, 0.8, hex(look.ground), look.material, { shadow = false })
	gate(model, center * CF(0, 0, -Zones.Radius), zone, look)
	themes[zone.id](model, center, rng)
	for _, config in ipairs(Zones.Machines) do
		if config.zone == zone.id then
			machine(model, center * CF(72, 0, -62) * ANG(0, rad(-45), 0), config, color)
		end
	end
	chest(model, center * CF(-74, 0, -60) * ANG(0, rad(45), 0), zone, color)
	for i = 1, 4 do
		local angle = rad(-112 + i * 45)
		harvestCrystal(model, center * CF(math.sin(angle) * 84, 0.3, 6 + math.cos(angle) * 18), zone.id, i, color)
	end
	-- Le chemin continue un peu, puis touffes d'herbe et cailloux éparpillés.
	Kit.disc(model, center * CF(0, 0.42, -Zones.Radius + 4), 34, 0.7, SAND, M.Sand, { shadow = false })
	Kit.disc(model, center * CF(4, 0.44, -Zones.Radius + 24), 24, 0.7, SAND, M.Sand, { shadow = false })
	local blade = hex(look.ground):Lerp(if zone.id == "glacier" then hex("9CC8DC") else color, if zone.id == "plaine" then 0 else 0.35):Lerp(INK, if zone.id == "plaine" then 0.25 else 0)
	for i = 1, 46 do
		local angle, radius = rng:NextNumber(0, math.pi * 2), math.sqrt(rng:NextNumber()) * 118
		local spot = center * CF(math.sin(angle) * radius, 0.7, math.cos(angle) * radius) * ANG(0, rng:NextNumber(0, 6), 0)
		if i % 4 == 0 then
			rock(model, spot, rng:NextNumber(1.6, 3.4), hex(look.stone), rng)
		else
			for j = -1, 1 do
				Kit.block(model, spot * CF(j * 0.7, 0.9, (j % 2) * 0.5) * ANG(0, j, rad(j * -16)), V3(0.5, rng:NextNumber(1.8, 3), 0.25), blade, M.Grass, { collide = false, shadow = false })
			end
		end
	end
	-- Point de retour quand on n'est pas assez fort : juste devant la porte.
	local arrival = Kit.block(model, center * CF(0, 4, -Zones.Radius - 16), V3(6, 1, 6), color, nil, { name = "Arrival", alpha = 1, collide = false, shadow = false })
	arrival:SetAttribute("Arrival", zone.id)
	Kit.tag(arrival, "Arrival")
end

-- ===== L'île =====

-- Chemin de sable bordé de pierres, en ligne droite entre deux points.
local function road(parent, from, to, width, rng)
	local length = (to - from).Magnitude
	local cf = CFrame.lookAt(from:Lerp(to, 0.5), to)
	Kit.block(parent, cf * CF(0, 0.15, 0), V3(width, 0.6, length), SAND, M.Sand, { shadow = false })
	for _, side in ipairs({ -1, 1 }) do
		local z = -length / 2
		while z < length / 2 - 3 do
			local size = rng:NextNumber(7, 13)
			Kit.block(parent, cf * CF(side * (width / 2 + rng:NextNumber(-0.3, 0.3)), 0.15, z + size / 2) * ANG(0, rad(rng:NextNumber(-5, 5)), 0), V3(rng:NextNumber(1.6, 2.6), rng:NextNumber(0.8, 1.5), size - 0.5), hex("8E8794"):Lerp(hex("B8AFA6"), rng:NextNumber()), M.Cobblestone, { collide = false, shadow = false })
			z += size
		end
	end
end

local function bossArena(parent, rng)
	local model = Kit.model(parent, "AreneBoss")
	local center = CFrame.lookAt(V3(Boss.position.X, 0, Boss.position.Z), V3(0, 0, 0))
	Kit.disc(model, center * CF(0, 0.3, 0), 62, 0.6, STONE, M.Cobblestone)
	Kit.disc(model, center * CF(0, 0.7, 0), 54, 0.8, SAND, M.Sand)
	for i = 1, 14 do
		if i ~= 14 then -- l'entrée, face à la place
			local post = center * ANG(0, rad(i * 360 / 14), 0) * CF(0, 0, -29)
			Kit.block(model, post * CF(0, 4, 0), V3(2, rng:NextNumber(7, 9.5), 2), DARK_WOOD, M.Wood)
			if i ~= 13 then
				local rail = center * ANG(0, rad((i + 0.5) * 360 / 14), 0) * CF(0, 4.6, -28.3)
				Kit.block(model, rail * ANG(0, 0, rad(rng:NextNumber(-3, 3))), V3(12.4, 1, 0.7), WOOD, M.Wood)
				Kit.block(model, rail * CF(0, -2.4, 0) * ANG(0, 0, rad(rng:NextNumber(-3, 3))), V3(12.4, 1, 0.7), WOOD, M.Wood)
			end
		end
	end
	local sign = center * CF(0, 0, 33)
	for _, side in ipairs({ -1, 1 }) do
		Kit.block(model, sign * CF(side * 12, 9, 0.8), V3(1.6, 18, 1.6), DARK_WOOD, M.Wood)
	end
	titleBoard(model, sign * CF(0, 15, 0), 28, 7, "ARÈNE DU BOSS", hex("FF6B5A"), hex("5E1F1B"))
end

local function island(parent)
	local rng = Random.new(2024)
	local ground = Kit.model(parent, "Ile")
	islandBody(ground, rng)
	for i = 1, 26 do -- l'herbe n'a pas la même couleur partout
		local angle, radius = rng:NextNumber(0, 360), rng:NextNumber(150, RADIUS - 90)
		Kit.disc(ground, at(angle, radius, -0.14 + i * 0.006), rng:NextNumber(60, 150), 0.5, if rng:NextNumber() < 0.5 then hex("62BA3C") else hex("7AD04F"), M.Grass, { shadow = false })
	end
	-- Place.
	Kit.disc(ground, CF(0, 0.25, 0), PLAZA * 2 + 8, 0.6, hex("8E8794"), M.Cobblestone, { shadow = false })
	Kit.disc(ground, CF(0, 0.4, 0), PLAZA * 2, 0.7, SAND, M.Sand, { shadow = false })
	Kit.ring(ground, CF(0, 0.8, 0), 56, 44, 2.6, { hex("8E8794"), hex("A79FAD"), hex("77707F") }, M.Cobblestone, { depth = 0.3, collide = false, shadow = false })
	Kit.disc(ground, CF(0, 0.6, 0), 108, 0.7, hex("C98E55"), M.WoodPlanks, { shadow = false })
	for _, zone in ipairs(Zones.List) do
		local direction = zone.position.Unit
		road(ground, direction * (PLAZA - 2), direction * (450 - Zones.Radius), 22, rng)
		for i = 0, 3 do
			local side = CFrame.lookAt(direction * (PLAZA + 24 + i * 44), direction * 1000)
			lamp(ground, side * CF(if i % 2 == 0 then 15 else -15, 0, 0))
		end
	end
	-- Allée des bases : un grand chemin droit devant les cinq façades, relié à la place.
	local front = Zones.Bases.z - 32
	local half = Zones.Bases.spacing * 2 + 62
	road(ground, V3(-half, 0.14, front), V3(half, 0.14, front), 22, rng)
	road(ground, V3(0, 0.1, PLAZA - 4), V3(0, 0.1, front - 9), 26, rng)
	for i = -2, 2 do
		if i ~= 0 then
			lamp(ground, CF((i - math.sign(i) * 0.5) * Zones.Bases.spacing, 0, front + 15))
		end
	end

	podium(parent)
	local shops = Kit.model(parent, "Boutiques")
	luckyShop(shops, at(324, 168) * CF(6, 0, 0))
	powerShop(shops, at(36, 166))
	codeShop(shops, at(99, 156))
	rebirthShrine(shops, at(153, 164))
	fusionMachine(shops, at(261, 166))
	bossArena(shops, rng)

	-- Petits classements aux deux bouts de la rangée de bases.
	local boards = Kit.model(parent, "Classements")
	local list = { { "income", MINT, -1, 0 }, { "power", SKY, -1, 1 }, { "fortune", GOLD, 1, 0 }, { "rebirths", VIOLET, 1, 1 } }
	for _, board in ipairs(list) do
		local x = board[3] * (Zones.Bases.spacing * 2 + 44 + board[4] * 21)
		leaderboard(boards, CF(x, 0, front + 17 - board[4] * 4) * ANG(0, rad(board[3] * 12), 0), board[1], board[2])
	end

	-- Arbres, buissons et fleurs, en dehors de tout ce qui est construit.
	local nature = Kit.model(parent, "Nature")
	local function free(position, margin)
		local flat = V3(position.X, 0, position.Z)
		if flat.Magnitude < 222 or flat.Magnitude > RADIUS - 24 then
			return false
		end
		for _, zone in ipairs(Zones.List) do
			if (flat - zone.position).Magnitude < Zones.Radius + 12 + margin then
				return false
			end
			local along = flat:Dot(zone.position.Unit)
			if along > 0 and (flat - zone.position.Unit * along).Magnitude < 20 + margin then
				return false
			end
		end
		if (flat - V3(0, 0, Zones.Bases.z + 210)).Magnitude < 96 then
			return false -- étang
		end
		return not (math.abs(flat.X) < half + 24 and flat.Z > front - 26 and flat.Z < Zones.Bases.z + 112)
	end
	local kinds = { "round", "pink", "pine", "round", "round", "pine" }
	local placed = 0
	for _ = 1, 3000 do
		local spot = at(rng:NextNumber(0, 360), math.sqrt(rng:NextNumber(0.1, 1)) * RADIUS)
		if placed >= 150 then
			break
		elseif free(spot.Position, 6) then
			placed += 1
			if placed % 5 == 0 then
				rock(nature, spot * CF(0, 1, 0), rng:NextNumber(5, 11), hex("9A93A3"), rng)
			elseif placed % 5 == 1 then
				Kit.egg(nature, spot * CF(0, 1, 0), V3(9, 5.6, 8), hex("4FB85A"), { collide = false })
				Kit.egg(nature, spot * CF(4, 0.8, 1.4), V3(6, 4, 6), hex("7FDB74"), { collide = false })
				for j = 1, 4 do
					local flower = spot * CF(j * 2.6 - 9, 0, 6 + (j % 2) * 2)
					Kit.disc(nature, flower * CF(0, 1, 0), 0.3, 2, hex("3FA35A"), nil, { collide = false, shadow = false })
					Kit.egg(nature, flower * CF(0, 2.2, 0), V3(1.9, 1.1, 1.9), ({ PINK, GOLD, WHITE, hex("FF8A3D") })[placed % 4 + 1], { collide = false, shadow = false })
				end
			else
				tree(nature, spot, kinds[placed % #kinds + 1], rng:NextNumber(1, 1.8), rng)
			end
		end
	end
	-- Étang derrière les bases, avec son ponton.
	local pond = CF(0, 0, Zones.Bases.z + 210)
	Kit.disc(nature, pond * CF(0, 0.25, 0), 176, 0.6, SAND, M.Sand, { shadow = false })
	Kit.disc(nature, pond * CF(0, 0.45, 0), 158, 0.7, hex("3FA9E0"), M.Glass, { shadow = false, reflect = 0.1 })
	for i = 0, 9 do
		Kit.block(nature, pond * CF(0, 1.6, -84 + i * 4), V3(12, 0.7, 3.7), if i % 2 == 0 then hex("C98E55") else hex("BC8049"), M.WoodPlanks)
		if i % 3 == 0 then
			for _, side in ipairs({ -1, 1 }) do
				Kit.block(nature, pond * CF(side * 6, 1.6, -84 + i * 4), V3(1, 5, 1), DARK_WOOD, M.Wood)
			end
		end
	end

	local spawnPart = Instance.new("SpawnLocation")
	spawnPart.Name = "Spawn"
	spawnPart.Size = V3(12, 1, 12)
	spawnPart.CFrame = CF(0, 0.2, 76)
	spawnPart.Anchored = true
	spawnPart.Transparency = 1
	spawnPart.CanCollide = false
	spawnPart.Neutral = true
	spawnPart.Duration = 0
	spawnPart.Parent = parent
end

function MapBuilder.build()
	local map = Instance.new("Folder")
	map.Name = "SkyFusionMap"
	island(map)
	local levels = Kit.model(map, "Niveaux")
	for _, zone in ipairs(Zones.List) do
		level(levels, zone)
	end
	local bases = Instance.new("Folder")
	bases.Name = "Bases"
	bases.Parent = map
	for i = 1, GameConfig.BaseCount do
		-- Cinq bases alignées, façade vers la place.
		BaseBuilder.build(bases, CF((i - (GameConfig.BaseCount + 1) / 2) * Zones.Bases.spacing, 0, Zones.Bases.z), i)
	end
	local clouds = Kit.model(map, "Nuages")
	local rng = Random.new(77)
	for i = 1, 34 do
		local angle = i / 34 * math.pi * 2
		local radius = rng:NextNumber(RADIUS + 130, 1400)
		cloud(clouds, V3(math.cos(angle) * radius, rng:NextNumber(-150, 90), math.sin(angle) * radius), rng:NextNumber(1.6, 3.6), rng)
	end
	map.Parent = Workspace
	return map
end

function MapBuilder.ensure()
	return Workspace:FindFirstChild("SkyFusionMap") or MapBuilder.build()
end

return MapBuilder
