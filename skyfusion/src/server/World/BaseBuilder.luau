--[[
	BaseBuilder : construit une base ouverte (aucun mur, aucune porte) et applique son style.
	Repère local : l'origine est au milieu de la façade, l'avant est -Z, la base s'étend vers +Z.
	Elle s'élargit et s'allonge à chaque Rebirth ; les créatures s'y promènent librement.
]]
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local Kit = require(script.Parent.Kit)
local CreatureFactory = require(Shared.CreatureFactory)
local Rebirths = require(Shared.Config.Rebirths)

local BaseBuilder = {}

local V3 = Vector3.new
local CF = CFrame.new
local ANG = CFrame.Angles
local rad = math.rad
local M = Enum.Material
local hex = Kit.hex

BaseBuilder.FloorY = 1.3
local Y = BaseBuilder.FloorY
local LEAF, LEAF_LIGHT, EARTH = hex("4C9A3F"), hex("7CC655"), hex("5B3A26")

-- Zone où les créatures se promènent : centre et taille (repère monde pour le centre).
function BaseBuilder.roam(origin, rebirths)
	local width, depth = Rebirths.baseSize(rebirths)
	local back = if rebirths >= 4 then 16 else 8 -- la fontaine reste libre
	local length = depth - 6 - back
	return origin * CF(0, Y, 6 + length / 2), V3(width - 16, 0, length)
end

-- Là où une créature apparaît avant de partir se promener.
function BaseBuilder.slotCFrame(origin, slot, rebirths)
	local center, size = BaseBuilder.roam(origin, rebirths)
	local column, row = (slot - 1) % 3 - 1, math.floor((slot - 1) / 3)
	local rows = math.ceil(Rebirths.slots(rebirths) / 3)
	return center * CF(column * size.X * 0.34, 0, ((row + 0.5) / rows - 0.5) * size.Z)
end

local function bush(parent, cf, scale)
	Kit.egg(parent, cf, V3(3.4, 2.6, 3) * scale, LEAF, { collide = false })
	Kit.egg(parent, cf * CF(0.9 * scale, 0.5 * scale, 0.3 * scale), V3(2.2, 1.9, 2.1) * scale, LEAF_LIGHT, { collide = false, shadow = false })
end

-- Jardinière en pierre avec buissons et fleurs. Longueur suivant X.
local function planter(parent, cf, length)
	Kit.block(parent, cf * CF(0, 0.9, 0), V3(length, 1.8, 3.4), hex("8D8698"), M.Brick, { deco = "Platform", shade = 0.12 })
	Kit.block(parent, cf * CF(0, 1.9, 0), V3(length + 0.5, 0.45, 3.9), hex("6E6A78"), M.Cobblestone, { deco = "Platform" })
	Kit.block(parent, cf * CF(0, 2.1, 0), V3(length - 0.7, 0.3, 2.7), EARTH, M.Ground, { collide = false, shadow = false })
	local count = math.max(2, math.floor(length / 3.4))
	for i = 1, count do
		local x = (i - 0.5) / count * (length - 1.4) - (length - 1.4) / 2
		if i % 2 == 1 then
			bush(parent, cf * CF(x, 2.8, 0) * ANG(0, i, 0), 0.9 + (i % 3) * 0.08)
		else
			for j = -1, 1 do
				local flower = cf * CF(x + j * 0.8, 2.2, (j % 2) * 0.9 - 0.4)
				Kit.block(parent, flower * CF(0, 0.6, 0), V3(0.18, 1.3, 0.18), LEAF, nil, { collide = false, shadow = false })
				Kit.ball(parent, flower * CF(0, 1.35, 0), 0.95, hex("FF4B3E"), nil, { deco = "Flower", shade = j * 0.15, collide = false, shadow = false })
			end
		end
	end
end

local function lampPost(parent, cf)
	Kit.block(parent, cf * CF(0, 0.6, 0), V3(2.4, 1.2, 2.4), hex("6E6A78"), M.Cobblestone, { deco = "Platform" })
	Kit.block(parent, cf * CF(0, 6.4, 0), V3(0.9, 11, 0.9), hex("7A4A2A"), M.Wood, { deco = "Wall" })
	Kit.block(parent, cf * CF(0, 11.6, 0), V3(2.5, 0.4, 2.5), hex("7A4A2A"), M.Wood, { deco = "Wall", shade = -0.2, collide = false })
	local lamp = Kit.block(parent, cf * CF(0, 12.8, 0), V3(1.7, 2, 1.7), hex("FFE2A0"), M.Neon, { name = "Lamp", deco = "Light", collide = false, shadow = false })
	Kit.block(parent, cf * CF(0, 14.1, 0), V3(2.9, 0.6, 2.9), hex("7A4A2A"), M.Wood, { deco = "Wall", shade = -0.2, collide = false })
	Kit.block(parent, cf * CF(0, 14.6, 0), V3(1.5, 0.6, 1.5), hex("7A4A2A"), M.Wood, { deco = "Wall", collide = false })
	Kit.light(lamp, hex("FFE2A0"), 24, 0.9)
end

-- Guirlande de fanions qui pend entre deux points.
local function garland(parent, from, to)
	local length = (to - from).Magnitude
	local count = math.floor(length / 3)
	local look = CFrame.lookAt(from, to) - from
	local previous = from
	for i = 1, count do
		local t = i / count
		local point = from:Lerp(to, t) - V3(0, math.sin(t * math.pi) * length * 0.07, 0)
		Kit.block(parent, CFrame.lookAt(previous:Lerp(point, 0.5), point), V3(0.14, 0.14, (point - previous).Magnitude + 0.1), hex("F4EAD5"), nil, { collide = false, shadow = false })
		if i < count then
			Kit.block(parent, CF(point - V3(0, 0.75, 0)) * look * ANG(rad(45), 0, 0), V3(0.12, 1.15, 1.15), hex("FF4B3E"), M.Fabric, { deco = "Flower", shade = (i % 3 - 1) * 0.35, collide = false, shadow = false })
		end
		previous = point
	end
end

local function bench(parent, cf)
	for _, x in ipairs({ -2.6, 2.6 }) do
		Kit.block(parent, cf * CF(x, 0.8, 0), V3(0.6, 1.6, 2), hex("6E6A78"), M.Cobblestone, { deco = "Platform" })
	end
	for i = 0, 2 do
		Kit.block(parent, cf * CF(0, 1.75, -0.75 + i * 0.75), V3(7, 0.3, 0.62), hex("B9774A"), M.Wood, { deco = "Floor", shade = -0.1 })
		if i < 2 then
			Kit.block(parent, cf * CF(0, 2.6 + i * 0.85, 1.25) * ANG(rad(8), 0, 0), V3(7, 0.62, 0.3), hex("B9774A"), M.Wood, { deco = "Floor", shade = -0.1 })
		end
	end
end

local function fountain(parent, cf)
	local water = hex("4FC3FF")
	Kit.disc(parent, cf * CF(0, 0.9, 0), 12.5, 1.8, hex("8D8698"), M.Brick, { deco = "Platform", shade = 0.1 })
	Kit.disc(parent, cf * CF(0, 1.9, 0), 13.2, 0.5, hex("6E6A78"), M.Cobblestone, { deco = "Platform" })
	Kit.disc(parent, cf * CF(0, 2.2, 0), 11, 0.3, water, M.Glass, { alpha = 0.2, collide = false, shadow = false })
	Kit.disc(parent, cf * CF(0, 3.8, 0), 2, 4, hex("8D8698"), M.Cobblestone, { deco = "Platform" })
	Kit.disc(parent, cf * CF(0, 5.7, 0), 6, 0.8, hex("8D8698"), M.Cobblestone, { deco = "Platform", shade = 0.15 })
	Kit.disc(parent, cf * CF(0, 6.2, 0), 5.2, 0.3, water, M.Glass, { alpha = 0.2, collide = false, shadow = false })
	local jet = Kit.ball(parent, cf * CF(0, 7, 0), 1.3, hex("DDF5FF"), M.Glass, { alpha = 0.3, collide = false, shadow = false })
	Kit.particles(jet, { color = hex("C9EEFF"), rate = 26, size = 0.45, speed = 11, life = 1.3, spread = 16, accel = V3(0, -26, 0), light = 0.3 })
end

-- Construit tout le sol et le décor pour un nombre de Rebirths donné.
function BaseBuilder.buildGround(base, rebirths)
	local previous = base:FindFirstChild("Ground")
	if previous then
		previous:Destroy()
	end
	local origin = base:GetAttribute("Origin")
	local W, D = Rebirths.baseSize(rebirths)
	local model = Kit.model(base, "Ground")
	base:SetAttribute("Rebirths", rebirths)
	-- Dalle : bordure de pierre puis plancher.
	Kit.block(model, origin * CF(0, 0.5, D / 2), V3(W + 4, 1, D + 4), hex("6E6A78"), M.Cobblestone, { deco = "Platform" })
	Kit.block(model, origin * CF(0, Y - 0.4, D / 2), V3(W, 0.8, D), hex("D69C5A"), M.WoodPlanks, { name = "Slab", deco = "Floor" })
	-- Grandes dalles en damier, posées sur le plancher.
	local columns, rows = math.floor((W - 6) / 8 / 2) * 2 + 1, math.floor((D - 6) / 8)
	local sizeX, sizeZ = (W - 6) / columns, (D - 6) / rows
	for column = 1, columns do
		for row = 1, rows do
			local middle = column == (columns + 1) / 2
			Kit.block(model, origin * CF(-(W - 6) / 2 + (column - 0.5) * sizeX, Y + 0.02, 3 + (row - 0.5) * sizeZ), V3(sizeX - 0.25, 0.16, sizeZ - 0.25), hex("E0AE6C"), M.WoodPlanks, { deco = if middle then "Stairs" else "Floor", shade = if middle then 0 elseif (column + row) % 2 == 0 then 0.1 else -0.07, collide = false, shadow = false })
		end
	end
	-- Deux marches devant.
	Kit.block(model, origin * CF(0, 0.3, -3.6), V3(24, 0.6, 3.4), hex("E0AE6C"), M.WoodPlanks, { deco = "Stairs" })
	Kit.block(model, origin * CF(0, 0.55, -2), V3(21, 1.1, 2.4), hex("E0AE6C"), M.WoodPlanks, { deco = "Stairs", shade = 0.08 })
	-- Jardinières : au fond et sur les côtés, avec des passages entre elles.
	local backCount = math.floor((W - 12) / 15)
	for i = 1, backCount do
		planter(model, origin * CF((i - (backCount + 1) / 2) * 15, Y - 0.2, D - 2.6), 11)
	end
	local sideCount = math.floor((D - 12) / 17)
	for _, side in ipairs({ -1, 1 }) do
		for i = 1, sideCount do
			planter(model, origin * CF(side * (W / 2 - 2.6), Y - 0.2, 6 + (i - 0.5) * (D - 12) / sideCount) * ANG(0, rad(90), 0), 10)
		end
		lampPost(model, origin * CF(side * (W / 2 - 1.8), Y - 0.2, 1.8))
		lampPost(model, origin * CF(side * (W / 2 - 1.8), Y - 0.2, D - 1.8))
		if rebirths >= 2 then
			bench(model, origin * CF(side * (W / 2 - 9), Y, 4) * ANG(0, rad(180 + side * 18), 0))
		end
	end
	local function top(x, z)
		return (origin * CF(x, Y + 13, z)).Position
	end
	local right = W / 2 - 1.8
	garland(model, top(-right, D - 1.8), top(right, D - 1.8))
	if rebirths >= 1 then
		garland(model, top(-right, 1.8), top(-right, D - 1.8))
		garland(model, top(right, 1.8), top(right, D - 1.8))
	end
	if rebirths >= 4 then
		fountain(model, origin * CF(0, Y - 0.2, D - 11.5))
	end
	if rebirths >= 8 then
		-- Grands drapeaux au fond.
		for _, side in ipairs({ -1, 1 }) do
			local pole = origin * CF(side * W * 0.27, Y, D - 2.6)
			Kit.disc(model, pole * CF(0, 11, 0), 0.8, 22, hex("7A4A2A"), M.Wood, { deco = "Wall" })
			Kit.ball(model, pole * CF(0, 22.4, 0), 1.6, hex("FFC93C"), M.Foil, { collide = false })
			for i = 0, 3 do
				Kit.block(model, pole * CF(-side * (1.6 + i * 2), 18.6 - i * 0.25, math.sin(i * 1.4) * 0.5) * ANG(0, rad(math.cos(i * 1.4) * 14), 0), V3(2.15, 5.4, 0.25), hex("FF4B3E"), M.Fabric, { deco = "Flower", shade = if i % 2 == 0 then 0 else 0.3, collide = false })
			end
		end
	end
	return model
end

-- Petit coin d'entraînement : un sac de frappe sur un tapis.
local function training(parent, cf)
	local model = Kit.model(parent, "Machine_anneau")
	Kit.disc(model, cf * CF(0, 0.3, 0), 13, 0.6, hex("7A4A2A"), M.WoodPlanks)
	local plate = Kit.disc(model, cf * CF(0, 0.65, 0), 11, 0.3, hex("C8463A"), M.Fabric, { name = "Plate" })
	Kit.disc(model, cf * CF(0, 0.72, 0), 7, 0.3, hex("F4EAD5"), M.Fabric, { collide = false, shadow = false })
	Kit.block(model, cf * CF(0, 5, 4.4), V3(0.9, 9.4, 0.9), hex("7A4A2A"), M.Wood)
	Kit.block(model, cf * CF(0, 9.3, 2.4), V3(0.8, 0.8, 5), hex("7A4A2A"), M.Wood)
	Kit.block(model, cf * CF(0, 7.7, 3.5) * ANG(rad(-45), 0, 0), V3(0.6, 0.6, 3.2), hex("7A4A2A"), M.Wood, { collide = false })
	Kit.disc(model, cf * CF(0, 8.3, 0.4), 0.2, 1.6, hex("B8BDC9"), M.Metal, { collide = false })
	Kit.disc(model, cf * CF(0, 5.4, 0.4), 2.6, 4.4, hex("B5352B"), M.Fabric)
	for _, y in ipairs({ 3.4, 5.4, 7.4 }) do
		Kit.disc(model, cf * CF(0, y, 0.4), 2.75, 0.4, hex("3A2317"), nil, { collide = false })
	end
	for _, side in ipairs({ -1, 1 }) do -- haltères posés par terre
		local bar = cf * CF(side * 4, 1.3, -2.4) * ANG(0, rad(side * 25), 0)
		Kit.part(model, { cf = bar, size = V3(2.4, 0.35, 0.35), shape = Enum.PartType.Cylinder, color = hex("B8BDC9"), material = M.Metal, collide = false })
		for _, x in ipairs({ -1, 1 }) do
			Kit.part(model, { cf = bar * CF(x, 0, 0), size = V3(0.6, 1.3, 1.3), shape = Enum.PartType.Cylinder, color = hex("3B3F4C"), material = M.Metal, collide = false })
		end
	end
	model.PrimaryPart = plate
	model:SetAttribute("MachineId", "anneau")
	Kit.tag(model, "TrainMachine")
	local tag = Kit.billboard(plate, 10, 3, 11.5, 70)
	Kit.label(tag, { text = "ENTRAÎNE-TOI", size = UDim2.fromScale(1, 0.55) })
	Kit.label(tag, { text = "+1 force/s", size = UDim2.fromScale(1, 0.42), position = UDim2.fromScale(0, 0.56), color = hex("FFD34D") })
end

function BaseBuilder.build(parent, origin, index)
	local base = Kit.model(parent, "Base" .. index)
	base:SetAttribute("BaseIndex", index)
	base:SetAttribute("Origin", origin)
	Kit.tag(base, "PlayerBase")

	local outside = Kit.model(base, "Outside")
	Kit.block(outside, origin * CF(0, 0.12, -14), V3(18, 0.5, 20), hex("E0AE6C"), M.WoodPlanks, { deco = "Stairs", shade = -0.05 })
	-- Portique d'entrée avec le nom du propriétaire. Rien ne ferme le passage.
	for _, side in ipairs({ -1, 1 }) do
		local post = origin * CF(side * 14.5, 0, -1)
		Kit.block(outside, post * CF(0, 1.4, 0), V3(3.6, 2.8, 3.6), hex("6E6A78"), M.Cobblestone, { deco = "Platform" })
		Kit.block(outside, post * CF(0, 9.4, 0), V3(1.9, 14, 1.9), hex("9A5B32"), M.Wood, { deco = "Wall" })
		Kit.block(outside, post * CF(0, 16.8, 0), V3(2.8, 1, 2.8), hex("9A5B32"), M.Wood, { deco = "Wall", shade = -0.2, collide = false })
		Kit.ball(outside, post * CF(0, 18.1, 0), 2, hex("FFE2A0"), M.Neon, { deco = "Light", collide = false, shadow = false })
		Kit.block(outside, post * CF(-side * 2, 12.3, 0) * ANG(0, 0, rad(side * 45)), V3(0.8, 4.6, 0.8), hex("9A5B32"), M.Wood, { deco = "Wall", collide = false })
	end
	local board = Kit.block(outside, origin * CF(0, 16.4, -1.2), V3(28.4, 6, 0.9), hex("2E1C12"), M.Wood, { name = "OwnerSign" })
	for _, y in ipairs({ 13.3, 19.5 }) do
		Kit.block(outside, origin * CF(0, y, -1.2), V3(29.6, 0.8, 1.5), hex("FF4B3E"), M.SmoothPlastic, { deco = "Trim", collide = false })
	end
	local gui = Kit.sign(board, Enum.NormalId.Front, 30)
	Kit.label(gui, { name = "Owner", text = "Base libre", size = UDim2.fromScale(0.94, 0.5), position = UDim2.fromScale(0.03, 0.06) })
	Kit.label(gui, { name = "Income", text = "En attente d'un joueur…", size = UDim2.fromScale(0.94, 0.32), position = UDim2.fromScale(0.03, 0.6), color = Color3.fromRGB(255, 211, 77) })

	training(outside, origin * CF(26, 0, -14))
	Kit.disc(outside, origin * CF(-26, 0.9, -13), 10, 1.8, hex("6E6A78"), M.Cobblestone, { name = "StatueBase", deco = "Platform" })
	Kit.disc(outside, origin * CF(-26, 1.9, -13), 8.6, 0.3, hex("FF4B3E"), nil, { deco = "Trim", collide = false })
	BaseBuilder.buildGround(base, 0)
	return base
end

local statues = {}

function statues.star(model, cf, color)
	for i = 0, 4 do
		Kit.block(model, cf * CF(0, 6, 0) * ANG(0, 0, rad(72 * i)) * CF(0, 1.9, 0) * ANG(0, 0, rad(45)), V3(2.3, 2.3, 1.1), color, Enum.Material.Neon)
	end
	Kit.disc(model, cf * CF(0, 1.4, 0), 1, 3, Color3.new(1, 1, 1))
end

function statues.crystal(model, cf, color)
	for i, item in ipairs({ { 0, 9, 0, 2.4 }, { 1.6, 6, -18, 1.7 }, { -1.6, 6.6, 16, 1.8 }, { 0.4, 4.4, 8, 1.5 } }) do
		Kit.block(model, cf * CF(item[1], 0, if i == 4 then -1.6 else 0) * ANG(0, 0, rad(item[3])) * CF(0, item[2] / 2, 0) * ANG(0, rad(45), 0), V3(item[4], item[2], item[4]), color, if i % 2 == 0 then Enum.Material.Neon else Enum.Material.Glass, { alpha = 0.15 })
	end
end

function statues.obelisk(model, cf, color)
	Kit.block(model, cf * CF(0, 4.5, 0), V3(2.6, 9, 2.6), Color3.fromRGB(245, 245, 250), Enum.Material.Marble)
	Kit.block(model, cf * CF(0, 9.9, 0) * ANG(0, rad(45), 0), V3(1.9, 1.9, 1.9), color, Enum.Material.Neon)
	for i = 1, 3 do
		Kit.block(model, cf * CF(0, 2 + i * 1.9, 0), V3(2.75, 0.3, 2.75), color, Enum.Material.Neon)
	end
end

function statues.volcano(model, cf, color)
	for i = 0, 4 do
		Kit.disc(model, cf * CF(0, 0.7 + i * 1.3, 0), 7 - i * 1.15, 1.4, Color3.fromRGB(58, 40, 42):Lerp(Color3.fromRGB(96, 60, 54), i / 4), Enum.Material.Basalt)
	end
	local lava = Kit.disc(model, cf * CF(0, 6.8, 0), 2, 0.5, color, Enum.Material.Neon)
	Kit.particles(lava, { color = color, rate = 10, size = 0.8, speed = 7, life = 1.4, spread = 20, accel = V3(0, -6, 0) })
end

function statues.barrel(model, cf, color)
	for _, spot in ipairs({ { -1.7, 0, 0 }, { 1.7, 0, 0.4 }, { 0, 4, 0.2 } }) do
		local origin = cf * CF(spot[1], spot[2] + 2, spot[3])
		Kit.disc(model, origin, 3, 4, Color3.fromRGB(230, 200, 46), Enum.Material.Metal)
		Kit.disc(model, origin, 3.15, 0.6, color, Enum.Material.Neon)
	end
end

function statues.antenna(model, cf, color)
	Kit.disc(model, cf * CF(0, 4.5, 0), 0.9, 9, Color3.fromRGB(42, 50, 96), Enum.Material.Metal)
	for i = 1, 3 do
		Kit.ring(model, cf * CF(0, 2.6 + i * 2, 0), 3.2 - i * 0.7, 10, 0.3, color, Enum.Material.Neon)
	end
	Kit.ball(model, cf * CF(0, 9.6, 0), 1.6, color, Enum.Material.Neon)
end

function statues.trophy(model, cf, color)
	local gold = Color3.fromRGB(255, 200, 52)
	Kit.disc(model, cf * CF(0, 0.6, 0), 4, 1.2, gold, Enum.Material.Foil)
	Kit.disc(model, cf * CF(0, 2.4, 0), 1.2, 2.6, gold, Enum.Material.Foil)
	Kit.disc(model, cf * CF(0, 5.6, 0), 4.6, 4, gold, Enum.Material.Foil)
	Kit.disc(model, cf * CF(0, 7.7, 0), 5.2, 0.5, color, Enum.Material.Neon)
	for _, side in ipairs({ -1, 1 }) do
		Kit.ring(model, cf * CF(side * 2.7, 5.7, 0), 1.3, 8, 0.45, gold, Enum.Material.Foil, { upright = true })
	end
end

local particleStyles = {
	embers = { color = Color3.fromRGB(255, 120, 40), rate = 14, size = 0.5, speed = 4, life = 3, spread = 30 },
	snow = { color = Color3.fromRGB(235, 248, 255), rate = 18, size = 0.45, speed = 1, life = 5, spread = 60, accel = V3(0, -1.2, 0), sizeEnd = 0.3, high = true },
	stars = { color = Color3.fromRGB(200, 180, 255), rate = 12, size = 0.8, speed = 1, life = 4, spread = 180 },
	feathers = { color = Color3.fromRGB(255, 240, 200), rate = 9, size = 0.9, speed = 1, life = 5, spread = 80, accel = V3(0, -0.6, 0), high = true },
	toxic = { color = Color3.fromRGB(150, 255, 60), rate = 10, size = 1.1, speed = 2, life = 3, spread = 25, alpha = 0.4, texture = "rbxasset://textures/particles/smoke_main.dds" },
	cyber = { color = Color3.fromRGB(0, 240, 255), rate = 14, size = 0.4, speed = 6, life = 2.5, spread = 4 },
}

local categoryOf = { Floor = "floor", Wall = "wall", Stairs = "stairs", Platform = "platform", Trim = "trim", Light = "light", Flower = "trim" }

-- Applique un style (voir Decorations.resolve) à toute la base.
function BaseBuilder.applyStyle(base, style)
	for _, part in ipairs(base:GetDescendants()) do
		local deco = part:GetAttribute("Deco")
		if deco and part:IsA("BasePart") then
			local value = style[categoryOf[deco]]
			local shade = part:GetAttribute("Shade") or 0
			part.Color = value[1]:Lerp(if shade > 0 then Color3.new(1, 1, 1) else Color3.new(0, 0, 0), math.abs(shade))
			if value[2] and deco ~= "Flower" then
				part.Material = value[2]
			end
			if deco == "Wall" then
				part.Transparency = value[3] or 0
			end
			if deco == "Light" then
				local light = part:FindFirstChildOfClass("PointLight")
				if light then
					light.Color = value[1]
				end
			end
		end
	end

	local outside = base:FindFirstChild("Outside")
	local previous = outside:FindFirstChild("Statue")
	if previous then
		previous:Destroy()
	end
	local origin = base:GetAttribute("Origin")
	local spot = origin * CF(-26, 2.05, -13)
	local color = style.trim[1]
	if type(style.statue) == "string" and string.sub(style.statue, 1, 9) == "creature:" then
		local model = CreatureFactory.build(string.sub(style.statue, 10), "Normal", { effects = false, scale = 1.45 })
		model.Name = "Statue"
		model:PivotTo(spot)
		model.Parent = outside
	elseif statues[style.statue] then
		local model = Kit.model(outside, "Statue")
		statues[style.statue](model, spot, color)
	end

	local field = outside:FindFirstChild("ParticleField")
	if field then
		field:Destroy()
	end
	local particle = particleStyles[style.particles]
	if particle then
		local W, D = Rebirths.baseSize(base:GetAttribute("Rebirths") or 0)
		field = Kit.block(outside, origin * CF(0, if particle.high then 24 else 2, D / 2), V3(W, 0.2, D), Color3.new(1, 1, 1), nil, { name = "ParticleField", alpha = 1, collide = false, query = false, shadow = false })
		Kit.particles(field, particle).Name = "Ambient"
	end
end

return BaseBuilder
