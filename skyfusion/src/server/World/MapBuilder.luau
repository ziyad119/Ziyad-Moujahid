--[[
	MapBuilder : construit toute la carte (île centrale, bâtiments, portails, îles secondaires).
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
local NumberFormat = require(Shared.Util.NumberFormat)

local MapBuilder = {}

local V3 = Vector3.new
local CF = CFrame.new
local ANG = CFrame.Angles
local rad = math.rad
local hex = Kit.hex
local M = Enum.Material

local INK = hex("1B2050")
local WHITE = hex("F7FBFF")
local SKY = hex("35B7FF")
local PINK = hex("FF4F8B")
local GOLD = hex("FFC93C")
local MINT = hex("3DDC84")
local VIOLET = hex("8A5CFF")

-- Place un objet à un angle et une distance du centre, tourné vers le centre (avant = -Z).
local function at(angle, radius, y)
	return ANG(0, rad(angle), 0) * CF(0, y or 0, -radius) * ANG(0, rad(180), 0)
end

local BASE_RADIUS = 172
local ISLAND_RADIUS = 262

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
		Kit.block(model, cf * CF(item[1] * scale, -0.4, (if i == 4 then -1.3 else 0) * scale) * ANG(0, 0, rad(item[3])) * CF(0, item[2] * scale / 2, 0) * ANG(0, rad(45), 0), V3(item[4], item[2], item[4]) * scale, if i % 2 == 0 then color:Lerp(Color3.new(1, 1, 1), 0.35) else color, if glow or i == 1 then M.Neon else M.Glass, { alpha = 0.1, collide = false })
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
	Kit.disc(model, cf * CF(0, 0.1, 0), 7, 0.5, color:Lerp(INK, 0.55))
	local prompt = Kit.prompt(core, "Récolter", "Cristal", 0.4, 10)
	prompt:SetAttribute("Crystal", island .. "_" .. index)
end

local function cloud(parent, position, scale, rng)
	for i = -1, 1 do
		Kit.egg(parent, CF(position + V3(i * 15 * scale, rng:NextNumber() * 4, rng:NextNumber() * 8)), V3(30 - math.abs(i) * 9, 13 - math.abs(i) * 3, 20) * scale, Color3.new(1, 1, 1), { collide = false, shadow = false, query = false, alpha = 0.06, material = M.SmoothPlastic })
	end
end

-- Dessous rocheux d'une île.
local function islandBody(parent, center, radius, top, soil, stone, rng)
	Kit.disc(parent, center * CF(0, -2, 0), radius * 2, 4, top, M.Grass, { name = "Sol" })
	Kit.disc(parent, center * CF(0, -8, 0), radius * 1.96, 8, soil, M.Ground)
	local y, r = -12, radius * 0.9
	for i = 1, 6 do
		local height = radius * (0.07 + 0.02 * i)
		Kit.disc(parent, center * CF(rng:NextNumber(-1, 1) * radius * 0.03, y - height / 2, rng:NextNumber(-1, 1) * radius * 0.03), r * 2, height, stone:Lerp(INK, i * 0.05), M.Slate)
		y -= height
		r *= 0.74
	end
	-- Rochers irréguliers sur le bord.
	local count = math.floor(radius / 4.2)
	for i = 1, count do
		local angle = i / count * math.pi * 2 + rng:NextNumber() * 0.05
		local size = math.clamp(radius * 0.13, 8, 22) * rng:NextNumber(0.75, 1.25)
		local height = size * rng:NextNumber(0.9, 1.7)
		-- Le haut des rochers reste toujours sous l'herbe.
		Kit.block(parent, center * CF(math.cos(angle) * radius * 0.965, -4.5 - height / 2, math.sin(angle) * radius * 0.965) * ANG(0, -angle + rng:NextNumber(-0.3, 0.3), 0), V3(size, height, size * 1.3), stone:Lerp(soil, rng:NextNumber() * 0.6), M.Slate)
	end
end

local function waterfall(parent, angle, radius, center)
	local origin = center * ANG(0, rad(angle), 0) * CF(0, 0, -radius) -- l'avant (-Z) pointe vers le vide
	local water, foam = hex("4FC3FF"), hex("E9F9FF")
	-- Bassin puis ruisseau jusqu'au bord, chute dans le vide derrière.
	Kit.disc(parent, origin * CF(0, 0.15, 24), 26, 0.5, hex("B9C7DA"), M.Cobblestone)
	Kit.disc(parent, origin * CF(0, 0.3, 24), 23, 0.5, water, M.Neon, { alpha = 0.25, collide = false, shadow = false })
	Kit.block(parent, origin * CF(0, 0.32, 5), V3(10, 0.4, 22), water, M.Neon, { alpha = 0.25, collide = false, shadow = false })
	local fall = Kit.block(parent, origin * CF(0, -52, -6.5), V3(11, 105, 1.6), water, M.Neon, { alpha = 0.35, collide = false, shadow = false })
	Kit.block(parent, origin * CF(-2.4, -52, -7.5), V3(2, 105, 0.6), foam, M.Neon, { alpha = 0.45, collide = false, shadow = false })
	Kit.block(parent, origin * CF(2.9, -52, -7.5), V3(1.3, 105, 0.6), foam, M.Neon, { alpha = 0.45, collide = false, shadow = false })
	Kit.tag(fall, "Waterfall")
	local mist = Kit.block(parent, origin * CF(0, -104, -7), V3(14, 1, 6), foam, nil, { alpha = 1, collide = false, shadow = false })
	Kit.particles(mist, { texture = "rbxasset://textures/particles/smoke_main.dds", color = foam, rate = 12, size = 8, sizeEnd = 14, speed = 6, life = 3, spread = 50, alpha = 0.55, light = 0.4 })
	local spray = Kit.block(parent, origin * CF(0, 0.6, -6.5), V3(11, 0.4, 1), foam, nil, { alpha = 1, collide = false, shadow = false })
	Kit.particles(spray, { color = foam, rate = 16, size = 0.7, speed = 9, life = 1.6, spread = 25, accel = V3(0, -40, 0), direction = Enum.NormalId.Front })
	for _, side in ipairs({ -1, 1 }) do
		rock(parent, origin * CF(side * 8, 1, -2), 5, hex("9FB0C6"), Random.new(angle + side))
	end
end

local function bridge(parent, from, to)
	local delta = to - from
	local length = delta.Magnitude
	local cf = CFrame.lookAt(from, to)
	local count = math.floor(length / 4)
	for i = 0, count do
		local t = i / count
		local arch = math.sin(t * math.pi) * 5
		local origin = cf * CF(0, arch + 0.2, -length * t)
		local slope = math.cos(t * math.pi) * 5 * math.pi / length
		Kit.block(parent, origin * ANG(slope, 0, 0), V3(13, 0.9, 4.3), if i % 2 == 0 then hex("E9B873") else hex("D9A15C"), M.WoodPlanks)
		if i % 2 == 0 then
			for _, side in ipairs({ -1, 1 }) do
				Kit.block(parent, origin * CF(side * 6.3, 2, 0), V3(0.9, 4, 0.9), hex("8A5A3B"), M.Wood)
				Kit.ball(parent, origin * CF(side * 6.3, 4.4, 0), 1.5, hex("D64533"), M.Wood, { collide = false, shadow = false })
			end
		end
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

local function luckyShop(parent, origin)
	local shop = Kit.model(parent, "BoutiqueLuckyBlocks")
	buildingBase(shop, origin, 74, 34)
	Kit.block(shop, origin * CF(0, 11, 16), V3(74, 20, 2), hex("E58A3C"), M.WoodPlanks)
	for _, side in ipairs({ -1, 1 }) do
		Kit.block(shop, origin * CF(side * 36, 11, 8), V3(2, 20, 16), hex("E58A3C"), M.WoodPlanks)
		Kit.block(shop, origin * CF(side * 36, 11, -15), V3(2.6, 20, 2.6), hex("7A4A2A"), M.Wood)
	end
	Kit.block(shop, origin * CF(0, 21.6, 1), V3(78, 1.6, 36), hex("B93226"), M.WoodPlanks)
	awning(shop, origin, 76, 20, -20, hex("E8392E"), hex("FFFFFF"))
	titleBoard(shop, origin * CF(0, 28, -15), 56, 10, "LUCKY BLOCKS", GOLD)
	-- Grand bloc tournant sur le toit.
	local giant = Kit.luckyBlock(shop, origin * CF(0, 42, 4) * ANG(rad(18), rad(30), 0), 15, GOLD, hex("E27A00"))
	Kit.tag(giant, "Spinner")
	-- Les huit Lucky Blocks sur leurs présentoirs.
	for i, block in ipairs(LuckyBlocks.List) do
		local rarity = Rarities.ById[block.id]
		local column = (i - 1) % 4
		local row = math.floor((i - 1) / 4)
		local spot = origin * CF(27 - column * 18, 1, 9 - row * 15)
		Kit.disc(shop, spot * CF(0, 0.9 + (1 - row) * 1, 0), 8.5, 1.8 + (1 - row) * 2, rarity.dark)
		Kit.disc(shop, spot * CF(0, 1.9 + (1 - row) * 2, 0), 7.4, 0.3, rarity.color, M.Neon, { collide = false })
		local cube = Kit.luckyBlock(shop, spot * CF(0, 5.4 + (1 - row) * 2, 0), 4.6, rarity.color, rarity.dark)
		Kit.tag(cube, "Spinner")
		Kit.light(cube.PrimaryPart, rarity.color, 12, 0.8)
		local tag = Kit.billboard(cube.PrimaryPart, 9, 3.4, 5, 70)
		Kit.label(tag, { text = rarity.name, size = UDim2.fromScale(1, 0.5), color = rarity.color:Lerp(Color3.new(1, 1, 1), 0.35) })
		Kit.label(tag, { text = NumberFormat.money(block.price), size = UDim2.fromScale(1, 0.46), position = UDim2.fromScale(0, 0.52), color = hex("7DFFAA") })
		local prompt = Kit.prompt(cube.PrimaryPart, "Ouvrir la boutique", block.name, 0, 9)
		prompt:SetAttribute("Panel", "Shop")
		prompt:SetAttribute("Tab", "Blocks")
		prompt:SetAttribute("Focus", block.id)
	end
	-- Marché aux créatures, sur le côté.
	local market = origin * CF(-52, 0, -6)
	Kit.block(shop, market * CF(0, 0.4, 0), V3(20, 0.8, 18), hex("C98E55"), M.WoodPlanks)
	Kit.block(shop, market * CF(0, 2.6, -2), V3(16, 3.6, 4), hex("B9774A"), M.WoodPlanks)
	Kit.block(shop, market * CF(0, 4.6, -2), V3(17, 0.6, 5), hex("E9B873"), M.WoodPlanks)
	for _, side in ipairs({ -1, 1 }) do
		Kit.block(shop, market * CF(side * 8.6, 6.5, -3), V3(1, 12, 1), hex("7A4A2A"), M.Wood)
		Kit.block(shop, market * CF(side * 8.6, 6.5, 6), V3(1, 12, 1), hex("7A4A2A"), M.Wood)
	end
	awning(shop, market, 20, 12.5, 0, MINT, hex("FFFFFF"))
	titleBoard(shop, market * CF(0, 16, -3.5), 20, 5, "MARCHÉ", MINT)
	animated(shop, "sablinou", market * CF(0, 0.8, 3), 1.15)
	local counter = Kit.block(shop, market * CF(0, 3, -3), V3(6, 2, 3), WHITE, nil, { alpha = 1, collide = false, shadow = false })
	local prompt = Kit.prompt(counter, "Voir les créatures", "Marché", 0, 13)
	prompt:SetAttribute("Panel", "Shop")
	prompt:SetAttribute("Tab", "Market")
	return shop
end

local function machine(parent, origin, config, color)
	local model = Kit.model(parent, "Machine_" .. config.id)
	local radius = Zones.MachineRadius
	Kit.disc(model, origin * CF(0, 0.4, 0), radius * 2 + 3, 0.8, INK, M.Metal)
	local plate = Kit.disc(model, origin * CF(0, 0.85, 0), radius * 2, 0.4, color, M.Neon, { name = "Plate", alpha = 0.25 })
	Kit.disc(model, origin * CF(0, 1, 0), radius * 1.3, 0.3, INK:Lerp(color, 0.25), M.Metal)
	for i = 1, 4 do
		local pillar = origin * ANG(0, rad(45 + i * 90), 0) * CF(0, 0, -radius - 0.4)
		Kit.block(model, pillar * CF(0, 5, 0), V3(1.6, 10, 1.6), INK, M.Metal)
		Kit.ball(model, pillar * CF(0, 10.8, 0), 2.4, color, M.Neon, { shadow = false })
	end
	for i = 1, 2 do
		local ring = Kit.model(model, "Anneau")
		Kit.ring(ring, origin * CF(0, 2.5 + i * 4, 0), radius * (1.05 - i * 0.12), 16, 0.5, { color, WHITE }, M.Neon, { collide = false, shadow = false })
		ring:SetAttribute("SpinSpeed", if i == 1 then 0.8 else -1.2)
		ring.PrimaryPart = ring:FindFirstChildWhichIsA("BasePart")
		ring:SetAttribute("SpinCenter", origin * CF(0, 2.5 + i * 4, 0))
		Kit.tag(ring, "SpinRing")
	end
	model.PrimaryPart = plate
	model:SetAttribute("MachineId", config.id)
	Kit.tag(model, "TrainMachine")
	Kit.light(plate, color, 20, 1)
	local tag = Kit.billboard(plate, 15, 5.5, 15, 130)
	Kit.label(tag, { text = config.name, size = UDim2.fromScale(1, 0.44) })
	Kit.label(tag, { text = "+" .. NumberFormat.short(config.gain) .. " force/s", size = UDim2.fromScale(1, 0.3), position = UDim2.fromScale(0, 0.43), color = color:Lerp(Color3.new(1, 1, 1), 0.4) })
	Kit.label(tag, { text = if config.power > 0 then "Requis : " .. NumberFormat.short(config.power) .. " force" else "Reste dessus pour t'entraîner", size = UDim2.fromScale(1, 0.26), position = UDim2.fromScale(0, 0.74), color = GOLD })
	return model
end

local function powerShop(parent, origin)
	local shop = Kit.model(parent, "PowerShop")
	buildingBase(shop, origin, 50, 32)
	local metal = hex("3766C8")
	Kit.block(shop, origin * CF(0, 10, 15), V3(50, 18, 2), metal, M.DiamondPlate)
	for _, side in ipairs({ -1, 1 }) do
		Kit.block(shop, origin * CF(side * 24, 10, 6), V3(2, 18, 18), metal, M.DiamondPlate)
		for i = 0, 3 do
			Kit.block(shop, origin * CF(side * 25.1, 4 + i * 4, 6), V3(0.4, 0.7, 17), GOLD, M.SmoothPlastic, { collide = false, shadow = false })
		end
		-- Bobines d'énergie.
		local coil = origin * CF(side * 19, 1, -11)
		Kit.disc(shop, coil * CF(0, 4, 0), 2.2, 8, hex("C9D6F2"), M.Metal)
		for i = 1, 4 do
			Kit.ring(shop, coil * CF(0, i * 1.7, 0), 2.2, 10, 0.5, SKY, M.Neon, { collide = false, shadow = false })
		end
		Kit.ball(shop, coil * CF(0, 9.6, 0), 3.4, hex("9BE7FF"), M.Neon, { shadow = false })
	end
	Kit.block(shop, origin * CF(0, 19.6, 2), V3(54, 1.4, 30), hex("4A4658"), M.DiamondPlate)
	Kit.block(shop, origin * CF(0, 20.6, -12.6), V3(54, 1, 0.8), GOLD, M.SmoothPlastic, { collide = false })
	titleBoard(shop, origin * CF(0, 26, -12), 44, 9, "POWER SHOP", SKY)
	-- Comptoir et vendeur.
	Kit.block(shop, origin * CF(0, 2.9, 1), V3(20, 3.8, 4), hex("9A5B32"), M.WoodPlanks)
	Kit.block(shop, origin * CF(0, 4.9, 1), V3(21, 0.5, 5), hex("E0AE6C"), M.Wood, { collide = false })
	animated(shop, "turbinet", origin * CF(0, 1.6, 7), 1.5)
	local counter = Kit.block(shop, origin * CF(0, 4, -1), V3(10, 3, 3), WHITE, nil, { alpha = 1, collide = false, shadow = false })
	local prompt = Kit.prompt(counter, "Améliorer", "Power Shop", 0, 15)
	prompt:SetAttribute("Panel", "Shop")
	prompt:SetAttribute("Tab", "Power")
	-- Écrans muraux.
	for i = -1, 1 do
		local screen = Kit.block(shop, origin * CF(i * 14, 12, 13.8), V3(11, 7, 0.5), hex("0C1030"))
		local gui = Kit.sign(screen, Enum.NormalId.Front, 30)
		Kit.label(gui, { text = ({ "REVENUS", "FORCE", "CHANCE" })[i + 2], size = UDim2.fromScale(0.9, 0.5), position = UDim2.fromScale(0.05, 0.25), color = ({ GOLD, SKY, MINT })[i + 2], stroke = false })
	end
	machine(parent, origin * CF(44, 0, -6), Zones.MachineById.anneau, MINT)
	machine(parent, origin * CF(-44, 0, -6), Zones.MachineById.gravite, VIOLET)
	return shop
end

local function codeShop(parent, origin)
	local shop = Kit.model(parent, "EspaceCodes")
	buildingBase(shop, origin, 42, 30)
	-- Une arche géante autour d'un terminal.
	Kit.ring(shop, origin * CF(0, 7, 8), 15, 26, 3, { MINT, GOLD }, M.Brick, { upright = true, depth = 3 })
	Kit.block(shop, origin * CF(0, 8, 9), V3(24, 15, 1.4), INK)
	local screen = Kit.block(shop, origin * CF(0, 9, 8), V3(21, 11, 0.6), hex("0E3B34"))
	local gui = Kit.sign(screen, Enum.NormalId.Front, 30)
	Kit.label(gui, { text = "ENTRE TON CODE", size = UDim2.fromScale(0.9, 0.34), position = UDim2.fromScale(0.05, 0.12), color = hex("7DFFAA"), stroke = false })
	Kit.label(gui, { text = "* * * * * *", size = UDim2.fromScale(0.9, 0.34), position = UDim2.fromScale(0.05, 0.5), color = WHITE, stroke = false })
	for _, side in ipairs({ -1, 1 }) do
		-- Cadeaux.
		local gift = origin * CF(side * 15, 1, -4)
		local color = if side < 0 then PINK else SKY
		Kit.block(shop, gift * CF(0, 2.5, 0), V3(5, 5, 5), color)
		Kit.block(shop, gift * CF(0, 2.5, 0), V3(5.2, 5.1, 1.1), GOLD)
		Kit.block(shop, gift * CF(0, 2.5, 0), V3(1.1, 5.1, 5.2), GOLD)
		Kit.block(shop, gift * CF(0, 5.3, 0), V3(5.6, 1, 5.6), color:Lerp(Color3.new(1, 1, 1), 0.2))
		Kit.egg(shop, gift * CF(0.9, 6.6, 0) * ANG(0, 0, rad(30)), V3(2, 1.2, 1), GOLD)
		Kit.egg(shop, gift * CF(-0.9, 6.6, 0) * ANG(0, 0, rad(-30)), V3(2, 1.2, 1), GOLD)
	end
	titleBoard(shop, origin * CF(0, 27, 8), 34, 8, "CODES", MINT)
	local console = Kit.block(shop, origin * CF(0, 2.6, 2), V3(9, 3.4, 3), hex("9A5B32"), M.WoodPlanks)
	Kit.block(shop, origin * CF(0, 4.6, 1.6) * ANG(rad(-20), 0, 0), V3(8.4, 0.4, 3.4), MINT, M.Neon, { collide = false })
	local prompt = Kit.prompt(console, "Entrer un code", "Terminal", 0, 15)
	prompt:SetAttribute("Panel", "Codes")
	animated(shop, "plumiche", origin * CF(8, 1, -1), 1)
	return shop
end

local function fusionLab(parent, origin)
	local lab = Kit.model(parent, "LaboratoireFusion")
	buildingBase(lab, origin, 56, 36)
	local glass = hex("D8F4FF")
	-- Réacteur central sous un dôme.
	Kit.disc(lab, origin * CF(0, 1.6, 4), 20, 1.4, INK, M.Metal)
	Kit.disc(lab, origin * CF(0, 2.5, 4), 17, 0.5, PINK, M.Neon, { collide = false })
	local core = Kit.ball(lab, origin * CF(0, 9, 4), 7, hex("FF9CC4"), M.Neon, { name = "ReactorCore", shadow = false })
	Kit.ball(lab, origin * CF(0, 9, 4), 15, glass, M.Glass, { alpha = 0.72, shadow = false })
	Kit.light(core, PINK, 30, 1.6)
	Kit.particles(core, { color = hex("FFC2DA"), rate = 14, size = 0.7, speed = 5, life = 1.6, spread = 180 })
	for i = 1, 3 do
		local ring = Kit.model(lab, "AnneauReacteur")
		Kit.ring(ring, origin * CF(0, 9, 4) * ANG(rad(i * 60), 0, rad(30)), 9.4, 18, 0.5, { PINK, SKY, WHITE }, M.Neon, { collide = false, shadow = false })
		ring.PrimaryPart = ring:FindFirstChildWhichIsA("BasePart")
		ring:SetAttribute("SpinSpeed", 0.5 + i * 0.35)
		ring:SetAttribute("SpinCenter", origin * CF(0, 9, 4) * ANG(rad(i * 60), 0, rad(30)))
		Kit.tag(ring, "SpinRing")
	end
	-- Trois cuves reliées au réacteur.
	for i, spot in ipairs({ { -20, 8, "gouttalo" }, { 20, 8, "lanternin" }, { -20, -9, "braisille" }, { 20, -9, "givrinou" } }) do
		local tube = origin * CF(spot[1], 1, spot[2])
		Kit.disc(lab, tube * CF(0, 0.8, 0), 9, 1.6, hex("3A3F78"), M.Metal)
		Kit.disc(lab, tube * CF(0, 7, 0), 7.6, 11, glass, M.Glass, { alpha = 0.7, shadow = false })
		Kit.disc(lab, tube * CF(0, 13.2, 0), 9, 1.6, hex("3A3F78"), M.Metal)
		Kit.disc(lab, tube * CF(0, 1.8, 0), 7, 0.3, if i % 2 == 0 then GOLD else SKY, M.Neon, { collide = false })
		animated(lab, spot[3], tube * CF(0, 2.6, 0), 0.95)
		local from, to = (tube * CF(0, 14, 0)).Position, (origin * CF(0, 16, 4)).Position
		Kit.block(lab, CFrame.lookAt(from:Lerp(to, 0.5), to), V3(1.4, 1.4, (to - from).Magnitude), hex("3A3F78"), M.Metal, { collide = false })
	end
	Kit.disc(lab, origin * CF(0, 17, 4), 8, 2.4, hex("3A3F78"), M.Metal)
	titleBoard(lab, origin * CF(0, 24, 4), 46, 8, "LABO DE FUSION", PINK)
	local console = Kit.block(lab, origin * CF(0, 2.8, -11), V3(8, 3.6, 2.6), hex("9A5B32"), M.WoodPlanks)
	Kit.block(lab, origin * CF(0, 4.8, -11.4) * ANG(rad(-22), 0, 0), V3(7.4, 0.4, 3), PINK, M.Neon, { collide = false })
	local prompt = Kit.prompt(console, "Fusionner", "Laboratoire", 0, 15)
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

local function portal(parent, origin, island, color, isReturn)
	local model = Kit.model(parent, "Portail_" .. island.id)
	Kit.disc(model, origin * CF(0, 0.5, 0), 17, 1, INK:Lerp(color, 0.3))
	Kit.disc(model, origin * CF(0, 1.05, 0), 14, 0.2, color, M.Neon, { collide = false })
	local center = origin * CF(0, 10, 0)
	Kit.ring(model, center, 8, 20, 1.8, { color, color:Lerp(INK, 0.4) }, M.Slate, { upright = true, depth = 2 })
	local disc = Kit.disc(model, center * ANG(rad(90), 0, 0), 14.4, 0.5, color, M.Neon, { name = "Surface", alpha = 0.3, collide = false, shadow = false })
	Kit.light(disc, color, 24, 1.3)
	Kit.particles(disc, { color = color:Lerp(Color3.new(1, 1, 1), 0.3), rate = 12, size = 0.8, speed = 3, life = 1.8, spread = 180 })
	local tag = Kit.billboard(disc, 17, 6, 12.5, 220)
	Kit.label(tag, { text = if isReturn then "Retour à la place" else island.name, size = UDim2.fromScale(1, 0.55) })
	Kit.label(tag, { text = if isReturn or island.power == 0 then "Ouvert" else NumberFormat.short(island.power) .. " force", size = UDim2.fromScale(1, 0.4), position = UDim2.fromScale(0, 0.58), color = GOLD })
	local trigger = Kit.block(model, origin * CF(0, 4, 0), V3(6, 6, 4), color, nil, { alpha = 1, collide = false, shadow = false })
	local prompt = Kit.prompt(trigger, "Voyager", island.name, 0.25, 12)
	prompt:SetAttribute("Portal", island.id)
	return model
end

local function leaderboard(parent, origin, id, title, color)
	local model = Kit.model(parent, "Classement_" .. id)
	for _, side in ipairs({ -1, 1 }) do
		Kit.block(model, origin * CF(side * 13.6, 13, 0), V3(2.2, 26, 2.4), hex("7A4A2A"), M.Wood)
		Kit.ball(model, origin * CF(side * 13.6, 27, 0), 3.2, color, M.SmoothPlastic, { shadow = false })
	end
	Kit.block(model, origin * CF(0, 1, 0.4), V3(32, 2, 5), hex("77707F"), M.Cobblestone)
	local screen = Kit.block(model, origin * CF(0, 13.4, 0), V3(25.4, 22.6, 1.2), hex("131742"), nil, { name = "Screen" })
	screen:SetAttribute("Board", id)
	screen:SetAttribute("Title", title)
	Kit.tag(screen, "LeaderboardScreen")
	Kit.block(model, origin * CF(0, 25.6, 0), V3(27, 2, 2.6), color)
	return model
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
	-- Emblème flottant : deux anneaux et un cristal, symbole de la fusion.
	local top = CF(0, 40, 0)
	crystalCluster(model, top * CF(0, -4, 0), SKY, 2, true)
	for i, color in ipairs({ SKY, PINK }) do
		local ring = Kit.model(model, "Embleme")
		local center = top * ANG(rad(if i == 1 then 22 else -22), 0, rad(if i == 1 then 16 else -16))
		Kit.ring(ring, center, 13 + i * 2.5, 26, 1.1, { color, WHITE }, M.Neon, { collide = false, shadow = false })
		ring.PrimaryPart = ring:FindFirstChildWhichIsA("BasePart")
		ring:SetAttribute("SpinSpeed", if i == 1 then 0.5 else -0.7)
		ring:SetAttribute("SpinCenter", center)
		Kit.tag(ring, "SpinRing")
	end
	return model
end

-- ===== Îles secondaires =====

local function chest(parent, origin, island, color)
	local model = Kit.model(parent, "Coffre")
	Kit.disc(model, origin * CF(0, 0.5, 0), 14, 1, INK:Lerp(color, 0.3))
	local body = Kit.block(model, origin * CF(0, 3, 0), V3(8, 4, 5.4), hex("B9774A"), M.WoodPlanks)
	Kit.part(model, { cf = origin * CF(0, 5, 0), size = V3(8, 5.4, 5.4), shape = Enum.PartType.Cylinder, color = hex("D9955C"), material = M.WoodPlanks })
	for _, x in ipairs({ -3, 0, 3 }) do
		Kit.block(model, origin * CF(x, 3.1, 0), V3(0.9, 4.2, 5.7), GOLD, M.Foil)
	end
	Kit.block(model, origin * CF(0, 4.6, -2.9), V3(1.9, 2.2, 0.6), color, M.Neon)
	local tag = Kit.billboard(body, 12, 3.4, 7.5, 110)
	Kit.label(tag, { text = "Coffre de l'île", color = GOLD })
	local prompt = Kit.prompt(body, "Ouvrir", "Coffre", 0.5, 12)
	prompt:SetAttribute("Chest", island.id)
	Kit.particles(body, { color = GOLD, rate = 5, size = 0.6, speed = 3, life = 1.5, spread = 60 })
end

local themes = {}

function themes.volcan(parent, center, rng)
	for i = 0, 8 do
		Kit.disc(parent, center * CF(0, 4 + i * 6, 46), 74 - i * 7, 6.4, hex("4A3033"):Lerp(hex("2B1D1F"), i / 8), M.Basalt)
	end
	local lava = Kit.disc(parent, center * CF(0, 55.4, 46), 15, 1.2, hex("FF6A1F"), M.Neon)
	Kit.light(lava, hex("FF7A2E"), 60, 2)
	Kit.particles(lava, { color = hex("FF8A3D"), rate = 30, size = 2.4, speed = 26, life = 2.4, spread = 22, accel = V3(0, -18, 0) })
	Kit.particles(lava, { texture = "rbxasset://textures/particles/smoke_main.dds", color = hex("5A4650"), rate = 7, size = 9, sizeEnd = 20, speed = 11, life = 6, spread = 16, alpha = 0.5, light = 0 })
	for i = 1, 4 do
		local angle = rad(-60 + i * 24)
		for j = 0, 7 do
			local r = 7 + j * 3.9
			Kit.block(parent, center * CF(math.sin(angle) * r, 54 - j * 6, 46 - math.cos(angle) * r), V3(3.4, 7.4, 3.6), hex("FF6A1F"), M.Neon, { collide = false, shadow = false })
		end
	end
	for _ = 1, 14 do
		local angle = rng:NextNumber(0, 6.28)
		rock(parent, center * CF(math.cos(angle) * rng:NextNumber(60, 84), 1, math.sin(angle) * rng:NextNumber(60, 84)), rng:NextNumber(4, 9), hex("3A2A2C"), rng)
	end
end

function themes.glacier(parent, center, rng)
	for i = 1, 22 do
		local angle = i / 22 * math.pi * 1.25 + 0.95 * math.pi - 1.1
		local radius = rng:NextNumber(52, 80)
		local height = rng:NextNumber(16, 46)
		Kit.block(parent, center * CF(math.cos(angle) * radius, height * 0.3, -math.sin(angle) * radius) * ANG(rng:NextNumber(-0.25, 0.25), rng:NextNumber(0, 3), rng:NextNumber(-0.25, 0.25)), V3(height * 0.24, height, height * 0.24), hex("9ADCFF"):Lerp(hex("F2FBFF"), rng:NextNumber()), if i % 4 == 0 then M.Neon else M.Ice, { alpha = if i % 4 == 0 then 0.25 else 0.08 })
	end
	for _ = 1, 12 do
		local angle, radius = rng:NextNumber(0, 6.28), rng:NextNumber(38, 78)
		Kit.egg(parent, center * CF(math.cos(angle) * radius, 0.4, math.sin(angle) * radius), V3(rng:NextNumber(8, 16), 4, rng:NextNumber(8, 16)), WHITE)
	end
end

function themes.nebula(parent, center, rng)
	for i = 1, 3 do
		local ring = Kit.model(parent, "AnneauNebuleuse")
		local origin = center * CF(0, 42, 34) * ANG(rad(20 * i), 0, rad(34 * i))
		Kit.ring(ring, origin, 16 + i * 6, 30, 1.2, { VIOLET, PINK, SKY }, M.Neon, { collide = false, shadow = false })
		ring.PrimaryPart = ring:FindFirstChildWhichIsA("BasePart")
		ring:SetAttribute("SpinSpeed", 0.25 * i)
		ring:SetAttribute("SpinCenter", origin)
		Kit.tag(ring, "SpinRing")
	end
	local star = Kit.ball(parent, center * CF(0, 42, 34), 18, hex("B14DFF"), M.Neon, { shadow = false })
	Kit.light(star, VIOLET, 60, 2)
	Kit.particles(star, { color = hex("FFC2F0"), rate = 26, size = 1.6, speed = 10, life = 3, spread = 180 })
	for _ = 1, 16 do
		local angle, radius = rng:NextNumber(0, 6.28), rng:NextNumber(50, 104)
		rock(parent, center * CF(math.cos(angle) * radius, rng:NextNumber(18, 52), math.sin(angle) * radius), rng:NextNumber(4, 10), hex("4B3FA8"), rng)
	end
end

function themes.citadel(parent, center, _)
	local stone, dark = hex("DFF7F1"), hex("0F5359")
	for _, spot in ipairs({ { -42, 46, 44 }, { 42, 46, 44 }, { -64, 8, 32 }, { 64, 8, 32 }, { 0, 62, 62 } }) do
		local tower = center * CF(spot[1], 0, spot[2])
		Kit.disc(parent, tower * CF(0, spot[3] / 2, 0), 16, spot[3], stone, M.Marble)
		for i = 1, 3 do
			Kit.disc(parent, tower * CF(0, spot[3] * i / 4, 0), 17, 1.2, hex("26E2BE"), M.Neon, { collide = false, shadow = false })
		end
		Kit.disc(parent, tower * CF(0, spot[3] + 1.5, 0), 20, 3, dark, M.Marble)
		for i = 0, 4 do
			Kit.disc(parent, tower * CF(0, spot[3] + 4.5 + i * 3, 0), 15 - i * 3, 3, GOLD, M.Foil)
		end
	end
	for _, item in ipairs({ { 0, 54, 84 }, { -53, 27, 42 }, { 53, 27, 42 } }) do
		Kit.block(parent, center * CF(item[1], 9, item[2]) * ANG(0, if item[1] == 0 then 0 else rad(if item[1] < 0 then -60 else 60), 0), V3(item[3], 18, 4), stone, M.Marble)
	end
	animated(parent, "skyfusion_prime", center * CF(0, 6, 40), 3)
	Kit.disc(parent, center * CF(0, 3, 40), 24, 6, dark, M.Marble)
end

local islandLook = {
	volcan = { top = "5A3A36", soil = "3A2426", stone = "2B1D1F", color = "FF6A1F", machine = "magma" },
	glacier = { top = "E9F8FF", soil = "9CCBE8", stone = "6FA8D0", color = "5CC8FF", machine = "cryo" },
	nebula = { top = "5A48C0", soil = "3A2E86", stone = "241B5A", color = "D46BFF", machine = "orbite" },
	citadel = { top = "7BE0C4", soil = "2E8C80", stone = "0F5359", color = "26E2BE", machine = "origine" },
}

local function secondaryIsland(parent, island)
	local look = islandLook[island.id]
	local rng = Random.new(#island.id * 97)
	local model = Kit.model(parent, "Ile_" .. island.id)
	local toCenter = CFrame.lookAt(island.position, V3(0, island.position.Y, 0))
	local color = hex(look.color)
	islandBody(model, toCenter, 92, hex(look.top), hex(look.soil), hex(look.stone), rng)
	local ground = model:FindFirstChild("Sol")
	ground.Material = if island.id == "volcan" then M.Basalt elseif island.id == "glacier" then M.Snow else M.Grass
	Kit.disc(model, toCenter * CF(0, 0.15, -22), 62, 0.5, hex(look.stone):Lerp(Color3.new(1, 1, 1), 0.25), M.Cobblestone)
	themes[island.id](model, toCenter, rng)
	local hub = Zones.ById.hub
	portal(model, toCenter * CF(0, 0, -74) * ANG(0, rad(180), 0), hub, color, true)
	local arrival = Kit.block(model, toCenter * CF(0, 4, -56) * ANG(0, rad(180), 0), V3(6, 1, 6), color, nil, { name = "Arrival", alpha = 1, collide = false, shadow = false })
	arrival:SetAttribute("Arrival", island.id)
	Kit.tag(arrival, "Arrival")
	machine(model, toCenter * CF(24, 0, -20), Zones.MachineById[look.machine], color)
	chest(model, toCenter * CF(-26, 0, -20) , island, color)
	for i = 1, 5 do
		local angle = rad(-10 + i * 40 - 90)
		harvestCrystal(model, toCenter * CF(math.cos(angle) * 48, 0.2, math.sin(angle) * 40 - 6), island.id, i, color)
	end
end

-- ===== Île centrale =====

local function hubIsland(parent)
	local rng = Random.new(2024)
	local ground = Kit.model(parent, "IleCentrale")
	islandBody(ground, CF(), ISLAND_RADIUS, hex("6CC644"), hex("B5794A"), hex("8C7BA8"), rng)
	-- Place et chemins.
	Kit.disc(ground, CF(0, 0.15, 0), 152, 0.5, hex("8E8794"), M.Cobblestone)
	Kit.disc(ground, CF(0, 0.25, 0), 143, 0.5, hex("E3B97A"), M.Sand)
	Kit.disc(ground, CF(0, 0.35, 0), 84, 0.5, hex("C98E55"), M.WoodPlanks)
	Kit.ring(ground, CF(0, 0.5, 0), 43, 44, 2, { hex("8E8794"), hex("A79FAD"), hex("77707F") }, M.Cobblestone, { depth = 0.3, collide = false, shadow = false })
	for i = 0, 9 do
		local angle = i * 36
		local stop = if i % 2 == 0 then BASE_RADIUS - 30 else 138
		local length = stop - 68
		Kit.block(ground, at(angle, 68 + length / 2, 0.12), V3(16, 0.5, length), hex("E3B97A"), M.Sand)
		for _, side in ipairs({ -1, 1 }) do
			-- Bordure de pierres toutes différentes.
			local z = 9 - length / 2 -- après le bord de la place
			while z < length / 2 do
				local size = rng:NextNumber(3.6, 7)
				Kit.block(ground, at(angle, 68 + length / 2, 0.2) * CF(side * (8.4 + rng:NextNumber(-0.3, 0.3)), 0, z + size / 2) * ANG(0, rad(rng:NextNumber(-7, 7)), 0), V3(rng:NextNumber(1.3, 2.1), rng:NextNumber(0.6, 1.3), size - 0.4), hex("8E8794"):Lerp(hex("B8AFA6"), rng:NextNumber()), M.Cobblestone, { collide = false, shadow = false })
				z += size
			end
			if i % 2 == 0 then
				lamp(ground, at(angle, 100) * CF(side * 12, 0, 0))
			end
		end
	end

	podium(parent)

	local boards = Kit.model(parent, "Classements")
	local portals = Kit.model(parent, "Portails")
	local boardList = { { "income", "Argent par seconde", MINT }, { "power", "Force", SKY }, { "fortune", "Fortune", GOLD }, { "rebirths", "Rebirths", VIOLET } }
	local boardAngles = { 18, 162, 198, 342 }
	for i, board in ipairs(boardList) do
		leaderboard(boards, at(boardAngles[i], 92), board[1], board[2], board[3])
	end
	local portalAngles = { 54, 126, 234, 306 }
	for i = 2, #Zones.Islands do
		local island = Zones.Islands[i]
		portal(portals, at(portalAngles[i - 1], 92), island, hex(islandLook[island.id].color), false)
	end

	local shops = Kit.model(parent, "Boutiques")
	luckyShop(shops, at(36, 172))
	powerShop(shops, at(108, 172))
	codeShop(shops, at(180, 168))
	fusionLab(shops, at(252, 172))
	rebirthShrine(shops, at(324, 172))

	-- Cascades, arbres, rochers, cristaux décoratifs.
	local nature = Kit.model(parent, "Nature")
	for _, angle in ipairs({ 18, 162, 234, 306 }) do
		waterfall(nature, angle, ISLAND_RADIUS - 2, CF())
	end
	local kinds = { "round", "pink", "pine", "sky", "round", "pine" }
	local placed = 0
	local tries = 0
	while placed < 54 and tries < 800 do
		tries += 1
		local angle = rng:NextNumber(0, 360)
		local radius = rng:NextNumber(112, ISLAND_RADIUS - 16)
		local nearest = math.abs((angle + 18) % 36 - 18) -- écart avec le chemin le plus proche
		local sideways = math.sin(rad(nearest)) * radius
		local onBuilding = radius < 214 and sideways < 68 -- le marché dépasse de la boutique
		local onFall = false
		for _, fall in ipairs({ 18, 162, 234, 306 }) do
			local gap = math.abs((angle - fall + 180) % 360 - 180)
			onFall = onFall or (gap < 8 and radius > 205)
		end
		if sideways > 15 and not onBuilding and not onFall then
			placed += 1
			tree(nature, at(angle, radius, 0), kinds[placed % #kinds + 1], rng:NextNumber(0.85, 1.35), rng)
		end
	end
	for i = 1, 16 do
		local angle = i * 22.5 + 4
		crystalCluster(nature, at(angle, ISLAND_RADIUS - 9, 0), ({ SKY, PINK, VIOLET, MINT })[i % 4 + 1], rng:NextNumber(0.7, 1.3))
	end
	-- Massifs de fleurs et buissons.
	for i = 1, 46 do
		local angle = i / 46 * 360 + rng:NextNumber(0, 5)
		local radius = rng:NextNumber(222, 246)
		local spot = at(angle, radius, 0)
		if i % 3 == 0 then
			Kit.egg(nature, spot * CF(0, 1, 0), V3(7, 4.6, 6), hex("4FB85A"), { collide = false })
			Kit.egg(nature, spot * CF(3, 0.8, 1), V3(5, 3.4, 5), hex("7FDB74"), { collide = false })
		else
			local color = ({ PINK, GOLD, WHITE, VIOLET })[i % 4 + 1]
			for j = 1, 3 do
				local offset = spot * CF(j * 1.7 - 3.4, 0, (j % 2) * 1.6)
				Kit.disc(nature, offset * CF(0, 0.8, 0), 0.25, 1.6, hex("3FA35A"), nil, { collide = false, shadow = false })
				Kit.egg(nature, offset * CF(0, 1.8, 0), V3(1.5, 0.8, 1.5), color, { collide = false, shadow = false })
			end
		end
	end
	-- Cristaux à récolter.
	for i = 1, 8 do
		harvestCrystal(nature, at(({ 9, 27, 153, 171, 189, 207, 333, 351 })[i], 118, 0), "hub", i, SKY)
	end

	-- Deux îlots reliés par des ponts.
	for i, angle in ipairs({ 90, 270 }) do
		local islet = Kit.model(parent, if i == 1 then "JardinDeCristaux" else "Belvedere")
		local center = at(angle, ISLAND_RADIUS + 92, 6)
		islandBody(islet, center, 40, if i == 1 then hex("A98BE8") else hex("6CC644"), hex("B5794A"), hex("8C7BA8"), rng)
		bridge(islet, at(angle, ISLAND_RADIUS - 4).Position, at(angle, ISLAND_RADIUS + 54, 6).Position)
		if i == 1 then
			for j = 1, 6 do
				harvestCrystal(islet, center * ANG(0, rad(j * 60), 0) * CF(0, 0, -24), "hub", 8 + j, if j % 2 == 0 then PINK else VIOLET)
			end
			crystalCluster(islet, center, VIOLET, 3.2, true)
		else
			for j = 1, 5 do
				tree(islet, center * ANG(0, rad(j * 72), 0) * CF(0, 0, -28), "pink", 1.1, rng)
			end
			animated(islet, "draconuee", center * CF(0, 2.4, 8), 2.4)
			Kit.disc(islet, center * CF(0, 1, 8), 18, 2.4, hex("8E8794"), M.Cobblestone)
			for j = 1, 2 do
				harvestCrystal(islet, center * CF(if j == 1 then -16 else 16, 0, -14), "hub", 14 + j, MINT)
			end
		end
	end

	local spawnPart = Instance.new("SpawnLocation")
	spawnPart.Name = "Spawn"
	spawnPart.Size = V3(12, 1, 12)
	spawnPart.CFrame = CF(0, 0.2, -46)
	spawnPart.Anchored = true
	spawnPart.Transparency = 1
	spawnPart.CanCollide = false
	spawnPart.Neutral = true
	spawnPart.Duration = 0
	spawnPart.Parent = parent
	local arrival = Kit.block(parent, CF(0, 4, -46), V3(6, 1, 6), SKY, nil, { name = "Arrival", alpha = 1, collide = false, shadow = false })
	arrival:SetAttribute("Arrival", "hub")
	Kit.tag(arrival, "Arrival")
end

function MapBuilder.build()
	local map = Instance.new("Folder")
	map.Name = "SkyFusionMap"
	hubIsland(map)
	local islands = Kit.model(map, "Iles")
	for i = 2, #Zones.Islands do
		secondaryIsland(islands, Zones.Islands[i])
	end
	local bases = Instance.new("Folder")
	bases.Name = "Bases"
	bases.Parent = map
	for i = 1, GameConfig.BaseCount do
		BaseBuilder.build(bases, at((i - 1) * 72, BASE_RADIUS), i)
	end
	local clouds = Kit.model(map, "Nuages")
	local rng = Random.new(77)
	for i = 1, 34 do
		local angle = i / 34 * math.pi * 2
		local radius = rng:NextNumber(330, 900)
		local position = V3(math.cos(angle) * radius, rng:NextNumber(-110, 120), math.sin(angle) * radius)
		local clear = math.abs(position.X) < ISLAND_RADIUS + 190 and math.abs(position.Z) < 90 -- îlots et ponts
		for index = 2, #Zones.Islands do
			clear = clear or (position - Zones.Islands[index].position).Magnitude < 210
		end
		if clear then
			position = V3(position.X, -190, position.Z) -- nuage déplacé sous les îles
		end
		cloud(clouds, position, rng:NextNumber(1, 2.6), rng)
	end
	map.Parent = Workspace
	return map
end

function MapBuilder.ensure()
	return Workspace:FindFirstChild("SkyFusionMap") or MapBuilder.build()
end

return MapBuilder
