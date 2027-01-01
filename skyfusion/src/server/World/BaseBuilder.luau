--[[
	BaseBuilder : construit une base étage par étage et applique son style.
	Repère local : l'avant de la base est -Z. Trois étages maximum, six plateformes par étage.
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

BaseBuilder.Width = 58
BaseBuilder.Depth = 44
BaseBuilder.FloorHeight = 17
local W, D, H = BaseBuilder.Width, BaseBuilder.Depth, BaseBuilder.FloorHeight

local padSpots = { { -18, -8 }, { 0, -8 }, { 18, -8 }, { -18, 11 }, { 0, 11 }, { 18, 11 } }

local function floorY(floor)
	return 1 + (floor - 1) * H
end

-- Position (repère monde) où poser la créature d'un emplacement.
function BaseBuilder.slotCFrame(origin, slot)
	local floor = math.ceil(slot / 6)
	local spot = padSpots[(slot - 1) % 6 + 1]
	return origin * CF(spot[1], floorY(floor) + 1.35, spot[2])
end

local function buildPad(model, origin, slot)
	local cf = BaseBuilder.slotCFrame(origin, slot)
	local pad = Kit.disc(model, cf * CF(0, -0.68, 0), 10, 1.35, Kit.hex("6E6A78"), Enum.Material.Cobblestone, { name = "Pad_" .. slot, deco = "Platform" })
	pad:SetAttribute("Slot", slot)
	Kit.tag(pad, "CreaturePad")
	Kit.disc(model, cf * CF(0, -0.02, 0), 8.6, 0.12, Kit.hex("FF4B3E"), Enum.Material.SmoothPlastic, { name = "PadGlow_" .. slot, deco = "Trim", collide = false, shadow = false })
	Kit.disc(model, cf * CF(0, 0.03, 0), 7.6, 0.14, Kit.hex("6E6A78"), Enum.Material.Cobblestone, { name = "PadTop_" .. slot, deco = "Platform", collide = false, shadow = false })
	return pad
end

local function buildStairs(model, origin, floor)
	-- Escalier extérieur : à droite pour le 2e étage, à gauche pour le 3e.
	local side = if floor == 2 then 1 else -1
	local bottom, top = floorY(floor - 1), floorY(floor)
	local x = side * (W / 2 + 4.6)
	local startZ, endZ = -D / 2, D / 2 - 9
	local steps = 14
	local run = (endZ - startZ) / steps
	for i = 1, steps do
		local y = bottom + (top - bottom) * i / steps
		local z = startZ + run * (i - 0.5)
		Kit.block(model, origin * CF(x, y - 0.35, z), V3(8, 0.7, run + 0.3), Kit.hex("E0AE6C"), Enum.Material.WoodPlanks, { deco = "Stairs", collide = false })
	end
	local length = math.sqrt((endZ - startZ) ^ 2 + (top - bottom) ^ 2)
	local slope = math.atan2(top - bottom, endZ - startZ)
	Kit.block(model, origin * CF(x, (bottom + top) / 2 - 0.35, (startZ + endZ) / 2) * ANG(-slope, 0, 0), V3(8, 0.7, length + 0.6), Color3.new(1, 1, 1), nil, { name = "Ramp", alpha = 1, shadow = false })
	Kit.block(model, origin * CF(x, top - 0.5, (endZ + D / 2) / 2), V3(8.4, 1, D / 2 - endZ), Kit.hex("E0AE6C"), Enum.Material.WoodPlanks, { deco = "Stairs" })
	-- Rampes.
	for _, offset in ipairs({ -4, 4 }) do
		Kit.block(model, origin * CF(x + offset, (bottom + top) / 2 + 2.6, (startZ + endZ) / 2) * ANG(-slope, 0, 0), V3(0.4, 0.4, length), Kit.hex("FF4B3E"), Enum.Material.SmoothPlastic, { deco = "Trim", shadow = false, collide = false })
	end
	for i = 0, 3 do
		local t = i / 3
		for _, offset in ipairs({ -4, 4 }) do
			Kit.block(model, origin * CF(x + offset, bottom + (top - bottom) * t + 1.4, startZ + (endZ - startZ) * t), V3(0.4, 2.8, 0.4), Kit.hex("9A5B32"), Enum.Material.Wood, { deco = "Wall", collide = false })
		end
	end
	-- Poteaux sous le palier.
	Kit.block(model, origin * CF(x, top / 2 - 0.5, D / 2 - 2), V3(2, top - 1, 2), Kit.hex("9A5B32"), Enum.Material.Wood, { deco = "Wall" })
end

function BaseBuilder.buildFloor(parent, origin, floor)
	local model = Kit.model(parent, "Floor" .. floor)
	local y = floorY(floor)
	Kit.block(model, origin * CF(0, y - 0.6, 0), V3(W, 1.2, D), Kit.hex("D69C5A"), Enum.Material.WoodPlanks, { name = "Slab", deco = "Floor" })
	-- Liseré autour de la dalle.
	for _, side in ipairs({ -1, 1 }) do
		Kit.block(model, origin * CF(0, y - 0.5, side * (D / 2 + 0.2)), V3(W + 0.8, 0.6, 0.4), Kit.hex("FF4B3E"), Enum.Material.SmoothPlastic, { deco = "Trim", collide = false, shadow = false })
		Kit.block(model, origin * CF(side * (W / 2 + 0.2), y - 0.5, 0), V3(0.4, 0.6, D), Kit.hex("FF4B3E"), Enum.Material.SmoothPlastic, { deco = "Trim", collide = false, shadow = false })
	end
	-- Mur du fond avec trois niches.
	local wall = Kit.hex("9A5B32")
	Kit.block(model, origin * CF(0, y + (H - 1.2) / 2, D / 2 - 0.7), V3(W, H - 1.2, 1.4), wall, Enum.Material.Wood, { deco = "Wall" })
	for _, x in ipairs({ -18, 0, 18 }) do
		Kit.block(model, origin * CF(x, y + 7.2, D / 2 - 1.6), V3(12.5, 11, 0.4), Kit.hex("D69C5A"), Enum.Material.WoodPlanks, { deco = "Floor", collide = false })
		Kit.block(model, origin * CF(x, y + 13, D / 2 - 1.65), V3(12.5, 0.5, 0.5), Kit.hex("FF4B3E"), Enum.Material.SmoothPlastic, { deco = "Trim", collide = false, shadow = false })
	end
	-- Colonnes et garde-corps.
	for _, side in ipairs({ -1, 1 }) do
		for _, z in ipairs({ -D / 2 + 1.3, 1, D / 2 - 1.3 }) do
			Kit.block(model, origin * CF(side * (W / 2 - 1.3), y + (H - 1.2) / 2, z), V3(2, H - 1.2, 2), wall, Enum.Material.Wood, { deco = "Wall" })
		end
		-- Le fond des côtés reste ouvert pour accéder aux escaliers.
		Kit.block(model, origin * CF(side * (W / 2 - 1), y + 1.5, -4.5), V3(0.7, 3, D - 14), wall, Enum.Material.Wood, { deco = "Wall" })
		Kit.block(model, origin * CF(side * (W / 2 - 1), y + 3.2, -4.5), V3(1, 0.4, D - 14), Kit.hex("FF4B3E"), Enum.Material.SmoothPlastic, { deco = "Trim", collide = false, shadow = false })
		-- Poutres hautes.
		Kit.block(model, origin * CF(side * (W / 2 - 1.3), y + H - 1.9, 0), V3(1.6, 1.4, D), wall, Enum.Material.Wood, { deco = "Wall" })
		-- Lampes.
		local lamp = Kit.ball(model, origin * CF(side * 9, y + H - 3.4, D / 2 - 3), 1.8, Kit.hex("FFE2A0"), Enum.Material.Neon, { name = "Lamp", deco = "Light", collide = false, shadow = false })
		Kit.light(lamp, Kit.hex("FFE2A0"), 26, 1.1)
	end
	Kit.block(model, origin * CF(0, y + H - 1.9, -D / 2 + 1.3), V3(W, 1.4, 1.6), wall, Enum.Material.Wood, { deco = "Wall" })
	if floor >= 2 then
		Kit.block(model, origin * CF(0, y + 1.6, -D / 2 + 0.6), V3(W - 4, 3, 0.4), Kit.hex("FFE2A0"), Enum.Material.Glass, { alpha = 0.6 })
		Kit.block(model, origin * CF(0, y + 3.3, -D / 2 + 0.6), V3(W - 4, 0.4, 0.7), Kit.hex("FF4B3E"), Enum.Material.SmoothPlastic, { deco = "Trim", collide = false, shadow = false })
		buildStairs(model, origin, floor)
	end
	for i = 1, 6 do
		buildPad(model, origin, (floor - 1) * 6 + i)
	end
	return model
end

function BaseBuilder.build(parent, origin, index)
	local base = Kit.model(parent, "Base" .. index)
	base:SetAttribute("BaseIndex", index)
	base:SetAttribute("Origin", origin)
	Kit.tag(base, "PlayerBase")

	local outside = Kit.model(base, "Outside")
	-- Allée, panneau du propriétaire, collecteur, socle de statue.
	Kit.block(outside, origin * CF(0, 0.2, -D / 2 - 9), V3(16, 0.4, 19), Kit.hex("D69C5A"), Enum.Material.WoodPlanks, { deco = "Floor" })
	for _, side in ipairs({ -1, 1 }) do
		Kit.block(outside, origin * CF(side * 14, 8.5, -D / 2 - 1.4), V3(1.4, 17, 1.4), Kit.hex("9A5B32"), Enum.Material.Wood, { deco = "Wall" })
	end
	local board = Kit.block(outside, origin * CF(0, 15.2, -D / 2 - 1.6), V3(31, 6.4, 1), Kit.hex("1B2050"), nil, { name = "OwnerSign" })
	Kit.block(outside, origin * CF(0, 18.7, -D / 2 - 1.6), V3(32, 0.6, 1.4), Kit.hex("FF4B3E"), Enum.Material.SmoothPlastic, { deco = "Trim", collide = false })
	Kit.block(outside, origin * CF(0, 11.7, -D / 2 - 1.6), V3(32, 0.6, 1.4), Kit.hex("FF4B3E"), Enum.Material.SmoothPlastic, { deco = "Trim", collide = false })
	local gui = Kit.sign(board, Enum.NormalId.Front, 30)
	Kit.label(gui, { name = "Owner", text = "Base libre", size = UDim2.fromScale(0.94, 0.5), position = UDim2.fromScale(0.03, 0.06) })
	Kit.label(gui, { name = "Income", text = "En attente d'un joueur", size = UDim2.fromScale(0.94, 0.32), position = UDim2.fromScale(0.03, 0.6), color = Color3.fromRGB(255, 211, 77) })

	-- Collecteur : une machine bien visible sur deux marches. On peut marcher dessus ou cliquer dessus.
	local spot = origin * CF(21, 0, -D / 2 - 12)
	Kit.disc(outside, spot * CF(0, 0.4, 0), 15, 0.8, Kit.hex("9A5B32"), Enum.Material.WoodPlanks, { name = "CollectorStep", deco = "Stairs" })
	Kit.disc(outside, spot * CF(0, 0.8, 0), 12, 1.6, Kit.hex("6E6A78"), Enum.Material.Cobblestone, { name = "CollectorBase", deco = "Platform" })
	local pad = Kit.disc(outside, spot * CF(0, 1.9, 0), 9.4, 0.9, Color3.fromRGB(61, 220, 132), Enum.Material.Neon, { name = "Collector", touch = true })
	Kit.block(outside, spot * CF(0, 2.6, 6.2), V3(1.4, 5.2, 1.4), Kit.hex("9A5B32"), Enum.Material.Wood, { deco = "Wall" })
	local coin = spot * CF(0, 7, 6.2) * ANG(0, rad(90), 0)
	local coinParts = {
		Kit.part(outside, { name = "CollectorCoin", cf = coin, size = V3(0.9, 5.4, 5.4), shape = Enum.PartType.Cylinder, color = Kit.hex("E89B12"), collide = false }),
		Kit.part(outside, { name = "CollectorCoin", cf = coin, size = V3(1.1, 4.4, 4.4), shape = Enum.PartType.Cylinder, color = Kit.hex("FFCB2E"), collide = false }),
	}
	table.insert(coinParts, pad)
	for _, part in ipairs(coinParts) do
		local click = Instance.new("ClickDetector")
		click.MaxActivationDistance = 40
		click.Parent = part
	end
	Kit.tag(pad, "Collector")
	local tag = Kit.billboard(pad, 12, 4.8, 11, 110)
	Kit.label(tag, { name = "Title", text = "COLLECTEUR", size = UDim2.fromScale(1, 0.4) })
	Kit.label(tag, { name = "Amount", text = "$0", size = UDim2.fromScale(1, 0.58), position = UDim2.fromScale(0, 0.42), color = Color3.fromRGB(125, 255, 170) })

	Kit.disc(outside, origin * CF(-21, 0.9, -D / 2 - 11), 9, 1.8, Kit.hex("6E6A78"), Enum.Material.Cobblestone, { name = "StatueBase", deco = "Platform" })
	Kit.disc(outside, origin * CF(-21, 1.9, -D / 2 - 11), 7.6, 0.3, Kit.hex("FF4B3E"), Enum.Material.SmoothPlastic, { deco = "Trim", collide = false })

	BaseBuilder.buildFloor(base, origin, 1)
	BaseBuilder.updateSlots(base, 0)
	return base
end

-- Affiche les plateformes verrouillées en gris avec le Rebirth nécessaire.
function BaseBuilder.updateSlots(base, rebirths)
	local unlocked = Rebirths.slots(rebirths)
	local pads = {}
	for _, item in ipairs(base:GetDescendants()) do
		if item:IsA("BasePart") and item:GetAttribute("Slot") then
			table.insert(pads, item)
		end
	end
	for _, pad in ipairs(pads) do
		local slot = pad:GetAttribute("Slot")
		local locked = slot > unlocked
		pad:SetAttribute("Locked", locked)
		local glow = pad.Parent:FindFirstChild("PadGlow_" .. slot)
		if glow then
			glow.Transparency = if locked then 0.85 else 0
		end
		local tag = pad:FindFirstChild("Tag")
		if locked and not tag then
			tag = Kit.billboard(pad, 7, 3, 3.4, 60)
			Kit.label(tag, { name = "Lock", text = "Rebirth " .. Rebirths.slotRequirement(slot), color = Color3.fromRGB(255, 211, 77) })
		elseif not locked and tag then
			tag:Destroy()
		end
	end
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

local categoryOf = { Floor = "floor", Wall = "wall", Stairs = "stairs", Platform = "platform", Trim = "trim", Light = "light" }

-- Applique un style (voir Decorations.resolve) à toute la base.
function BaseBuilder.applyStyle(base, style)
	for _, part in ipairs(base:GetDescendants()) do
		local deco = part:GetAttribute("Deco")
		if deco and part:IsA("BasePart") then
			local value = style[categoryOf[deco]]
			part.Color = value[1]
			if value[2] then
				part.Material = value[2]
			end
			if deco == "Wall" or deco == "Floor" then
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
	local spot = origin * CF(-21, 2.05, -D / 2 - 11)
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
		field = Kit.block(outside, origin * CF(0, if particle.high then 24 else 2, 0), V3(W, 0.2, D), Color3.new(1, 1, 1), nil, { name = "ParticleField", alpha = 1, collide = false, query = false, shadow = false })
		Kit.particles(field, particle).Name = "Ambient"
	end
end

return BaseBuilder
