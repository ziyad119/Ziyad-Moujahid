--[[
	CreatureFactory : construit le modèle 3D original de chaque créature, uniquement avec des pièces Roblox.
	Le modèle regarde vers -Z, les pieds à y = 0. La pièce "Root" est ancrée, toutes les autres y sont soudées :
	déplacer Root suffit pour déplacer la créature, et le client anime les soudures (voir CreatureAnimator).
]]
local Config = script.Parent.Config
local Creatures = require(Config.Creatures)
local Variants = require(Config.Variants)
local Rarities = require(Config.Rarities)

local CreatureFactory = {}

local V3 = Vector3.new
local CF = CFrame.new
local ANG = CFrame.Angles
local rad = math.rad
local WHITE = Color3.new(1, 1, 1)
local BLACK = Color3.new(0, 0, 0)
local UP = ANG(0, 0, rad(90)) -- met un cylindre à la verticale

-- Couleurs et matières d'une variante.
local function paletteFor(def, variantId)
	local p, s, a = def.primary, def.secondary, def.accent
	local palette = { p = p, s = s, a = a, material = Enum.Material.SmoothPlastic, reflectance = 0, transparency = 0 }
	if variantId == "Golden" then
		palette.p = Color3.fromRGB(255, 190, 38)
		palette.s = Color3.fromRGB(255, 232, 140)
		palette.a = a:Lerp(Color3.fromRGB(255, 140, 0), 0.5)
		palette.reflectance = 0.22
	elseif variantId == "Diamond" then
		palette.p = Color3.fromRGB(140, 236, 255)
		palette.s = Color3.fromRGB(232, 252, 255)
		palette.a = Color3.fromRGB(60, 170, 255)
		palette.reflectance = 0.3
		palette.transparency = 0.12
	elseif variantId == "Rainbow" then
		palette.rainbow = true
	elseif variantId == "Shadow" then
		palette.p = Color3.fromRGB(30, 22, 48)
		palette.s = Color3.fromRGB(70, 50, 112)
		palette.a = Color3.fromRGB(190, 90, 255)
	elseif variantId == "Cosmic" then
		palette.p = Color3.fromRGB(26, 24, 84)
		palette.s = Color3.fromRGB(122, 92, 255)
		palette.a = Color3.fromRGB(255, 150, 240)
	elseif variantId == "Glitched" then
		palette.p = Color3.fromRGB(18, 20, 26)
		palette.s = Color3.fromRGB(74, 255, 128)
		palette.a = Color3.fromRGB(255, 0, 110)
	end
	return palette
end

local function newBuilder(def, variantId, scale)
	local palette = paletteFor(def, variantId)
	local model = Instance.new("Model")
	model.Name = def.id

	local root = Instance.new("Part")
	root.Name = "Root"
	root.Size = V3(1, 1, 1)
	root.Transparency = 1
	root.Anchored = true
	root.CanCollide = false
	root.CanQuery = false
	root.CanTouch = false
	root.CFrame = CF(0, 0, 0)
	root.Parent = model
	model.PrimaryPart = root

	local builder = { model = model, root = root, palette = palette, scale = scale, count = 0 }

	-- colorKey : "p", "s", "a", "pd" (principale foncée) ou une Color3.
	function builder.add(shape, size, cframe, colorKey, extra)
		extra = extra or {}
		local part = Instance.new("Part")
		local key = if type(colorKey) == "string" then colorKey else "fixed"
		local color
		if key == "fixed" then
			color = colorKey
		elseif key == "pd" then
			color = palette.p:Lerp(BLACK, 0.28)
		else
			color = palette[key]
		end
		part.Name = extra.name or "Piece"
		part.Size = size * scale
		part.CFrame = CF(cframe.Position * scale) * (cframe - cframe.Position)
		part.Color = color
		part.Material = if extra.neon then Enum.Material.Neon else (extra.material or palette.material)
		part.Transparency = extra.alpha or (if key == "p" then palette.transparency else 0)
		part.Reflectance = if key == "p" or key == "s" or key == "pd" then palette.reflectance else 0
		part.Anchored = false
		part.CanCollide = false
		part.CanQuery = false
		part.CanTouch = false
		part.Massless = true
		part.CastShadow = not extra.neon and size.X * size.Y * size.Z > 1
		part.TopSurface = Enum.SurfaceType.Smooth
		part.BottomSurface = Enum.SurfaceType.Smooth
		if shape == "Ball" then
			part.Shape = Enum.PartType.Ball
		elseif shape == "Cylinder" then
			part.Shape = Enum.PartType.Cylinder
		elseif shape == "Wedge" then
			part.Shape = Enum.PartType.Wedge
		elseif shape == "Egg" then
			local mesh = Instance.new("SpecialMesh")
			mesh.MeshType = Enum.MeshType.Sphere
			mesh.Parent = part
		end
		builder.count += 1
		if extra.anim then
			part:SetAttribute("Anim", extra.anim)
			part:SetAttribute("Phase", extra.phase or 0)
			part:SetAttribute("Pivot", (extra.pivot or cframe.Position) * scale)
		end
		if palette.rainbow and (key == "p" or key == "pd" or key == "s") then
			part:SetAttribute("Rainbow", (builder.count * 0.07) % 1)
			part.Color = Color3.fromHSV((builder.count * 0.07) % 1, if key == "s" then 0.35 else 0.75, 1)
		end
		part.Parent = model
		local weld = Instance.new("Weld")
		weld.Name = "Joint"
		weld.Part0 = root
		weld.Part1 = part
		weld.C0 = part.CFrame
		weld.Parent = part
		return part
	end

	return builder
end

-- Visage mignon : yeux, reflets, joues, bouche. `at` = centre du visage, à la surface de la tête.
local function face(b, at, size, options)
	options = options or {}
	local add = b.add
	local gap = (options.gap or 0.52) * size
	if options.mask then
		add("Egg", V3(1.9, 1.05, 0.5) * size, at * CF(0, 0, 0.08 * size), Color3.fromRGB(14, 12, 26))
		add("Block", V3(0.52, 0.16, 0.16) * size, at * CF(-gap * 0.85, 0.05 * size, -0.18 * size) * ANG(0, 0, rad(-14)), "a", { neon = true, name = "Eye" })
		add("Block", V3(0.52, 0.16, 0.16) * size, at * CF(gap * 0.85, 0.05 * size, -0.18 * size) * ANG(0, 0, rad(14)), "a", { neon = true, name = "Eye" })
		return
	end
	for _, side in ipairs({ -1, 1 }) do
		add("Egg", V3(0.56, 0.72, 0.28) * size, at * CF(side * gap, 0, 0), Color3.fromRGB(28, 26, 48), { name = "Eye" })
		add("Ball", V3(0.22, 0.22, 0.22) * size, at * CF(side * gap - 0.08 * size, 0.16 * size, -0.1 * size), WHITE, { neon = true })
		if not options.noCheeks then
			add("Egg", V3(0.36, 0.2, 0.14) * size, at * CF(side * gap * 1.75, -0.4 * size, 0.14 * size), Color3.fromRGB(255, 138, 160))
		end
	end
	if not options.noMouth then
		add("Egg", V3(0.3, 0.16, 0.16) * size, at * CF(0, -0.36 * size, -0.02 * size), Color3.fromRGB(92, 30, 52))
	end
end

local function legs(b, positions, radius, height, color)
	for i, pos in ipairs(positions) do
		local phase = if i % 2 == 0 then 0 else math.pi
		local pivot = V3(pos.X, height, pos.Z)
		b.add("Cylinder", V3(height, radius * 2, radius * 2), CF(pos.X, height / 2, pos.Z) * UP, color or "p", { anim = "Leg", phase = phase, pivot = pivot })
		b.add("Egg", V3(radius * 2.3, radius * 1.1, radius * 2.7), CF(pos.X, radius * 0.5, pos.Z - radius * 0.3), "s", { anim = "Leg", phase = phase, pivot = pivot })
	end
end

local function wingPair(b, origin, span, height, color, feathers)
	for _, side in ipairs({ -1, 1 }) do
		local pivot = V3(side * origin.X, origin.Y, origin.Z)
		local anim = if side < 0 then "WingL" else "WingR"
		for i = 1, feathers do
			local t = (i - 1) / math.max(1, feathers - 1)
			local length = span * (1 - 0.28 * t)
			local tilt = rad(38 - 50 * t)
			local cframe = CF(pivot) * ANG(0, side * rad(-16), side * tilt) * CF(side * length / 2, 0, 0.12 * i)
			b.add("Egg", V3(length, height * (0.52 - 0.08 * t), 0.24), cframe, if i % 2 == 0 then "s" else color, { anim = anim, pivot = pivot })
		end
	end
end

-- Chaque morphologie renvoie les repères utilisés par les détails : tête, corps, sommet.
local Archetypes = {}

function Archetypes.blob(b, mask)
	b.add("Egg", V3(3.8, 3.3, 3.5), CF(0, 1.75, 0), "p")
	b.add("Egg", V3(2.9, 2.1, 1.2), CF(0, 1.3, -1.25), "s")
	for _, side in ipairs({ -1, 1 }) do
		b.add("Egg", V3(1.1, 0.6, 1.3), CF(side * 0.9, 0.3, -0.4), "pd")
		b.add("Egg", V3(0.7, 1, 0.8), CF(side * 1.85, 1.4, -0.3) * ANG(0, 0, side * rad(28)), "p", { anim = if side < 0 then "ArmL" else "ArmR", pivot = V3(side * 1.6, 1.8, -0.2) })
	end
	face(b, CF(0, 2.2, -1.72), 1, { mask = mask })
	return { head = V3(0, 1.9, 0), headR = 1.75, body = V3(0, 1.7, 0), bodyR = 2, top = 3.4, back = 1.7 }
end

function Archetypes.quad(b, mask)
	legs(b, { V3(-0.8, 0, -1), V3(0.8, 0, -1), V3(0.8, 0, 1.1), V3(-0.8, 0, 1.1) }, 0.42, 1.5)
	b.add("Egg", V3(2.6, 2.3, 3.7), CF(0, 2, 0.1), "p")
	b.add("Egg", V3(1.9, 1.3, 2.9), CF(0, 1.5, 0), "s")
	b.add("Ball", V3(2.5, 2.5, 2.5), CF(0, 3.3, -1.7), "p")
	b.add("Egg", V3(1.3, 0.9, 1), CF(0, 2.85, -2.75), "s")
	b.add("Egg", V3(0.42, 0.28, 0.3), CF(0, 3.1, -3.2), Color3.fromRGB(40, 30, 50))
	face(b, CF(0, 3.55, -2.82), 0.95, { mask = mask, noMouth = true, gap = 0.62 })
	return { head = V3(0, 3.3, -1.7), headR = 1.25, body = V3(0, 2, 0.1), bodyR = 1.9, top = 4.5, back = 1.9 }
end

function Archetypes.bird(b, mask)
	b.add("Egg", V3(2.9, 3.2, 2.8), CF(0, 2.1, 0), "p")
	b.add("Egg", V3(2.1, 2.2, 1), CF(0, 1.7, -1), "s")
	b.add("Egg", V3(0.66, 0.5, 0.9), CF(0, 2.2, -1.65), "a")
	b.add("Egg", V3(0.5, 0.24, 0.6), CF(0, 1.95, -1.55), "a")
	for _, side in ipairs({ -1, 1 }) do
		b.add("Egg", V3(0.7, 0.28, 1), CF(side * 0.6, 0.15, -0.35), "a")
		b.add("Cylinder", V3(0.7, 0.24, 0.24), CF(side * 0.6, 0.45, -0.1) * UP, "a")
	end
	wingPair(b, V3(1.25, 2.5, 0.2), 2, 1.9, "p", 3)
	face(b, CF(0, 2.65, -1.33), 0.9, { mask = mask, noMouth = true, gap = 0.66 })
	return { head = V3(0, 2.5, 0), headR = 1.4, body = V3(0, 2, 0), bodyR = 1.6, top = 3.7, back = 1.3 }
end

function Archetypes.golem(b, mask)
	for _, side in ipairs({ -1, 1 }) do
		b.add("Block", V3(1, 1.3, 1.2), CF(side * 0.75, 0.65, 0), "pd")
		b.add("Ball", V3(1.5, 1.5, 1.5), CF(side * 1.75, 3.3, 0), "s")
		local pivot = V3(side * 1.75, 3.3, 0)
		local anim = if side < 0 then "ArmL" else "ArmR"
		b.add("Block", V3(0.9, 1.6, 0.95), CF(side * 2, 2.3, -0.1), "p", { anim = anim, pivot = pivot })
		b.add("Block", V3(1.2, 1, 1.25), CF(side * 2.05, 1.3, -0.15), "pd", { anim = anim, pivot = pivot })
	end
	b.add("Block", V3(2.9, 2.2, 1.9), CF(0, 2.4, 0), "p")
	b.add("Block", V3(2.1, 1.2, 0.3), CF(0, 2.5, -0.95), "s")
	b.add("Block", V3(2, 1.7, 1.7), CF(0, 4.3, -0.1), "p")
	b.add("Block", V3(2.2, 0.4, 1.9), CF(0, 5, -0.1), "pd")
	face(b, CF(0, 4.3, -0.98), 0.85, { mask = mask, noCheeks = true })
	return { head = V3(0, 4.3, -0.1), headR = 1.05, body = V3(0, 2.4, 0), bodyR = 1.7, top = 5.2, back = 0.95 }
end

function Archetypes.fish(b, mask)
	b.add("Egg", V3(2.6, 2.7, 3.9), CF(0, 2.7, 0), "p")
	b.add("Egg", V3(2, 1.5, 3), CF(0, 2.1, -0.2), "s")
	for _, side in ipairs({ -1, 1 }) do
		b.add("Egg", V3(1.7, 0.24, 1.1), CF(side * 1.8, 2.3, -0.1) * ANG(0, side * rad(-24), side * rad(-20)), "a", { anim = if side < 0 then "WingL" else "WingR", pivot = V3(side * 1.1, 2.4, -0.1) })
		b.add("Egg", V3(0.26, 1.7, 1), CF(0, 2.7 + side * 0.65, 2.5) * ANG(side * rad(38), 0, 0), "a", { anim = "Tail", pivot = V3(0, 2.7, 1.8) })
	end
	b.add("Egg", V3(0.28, 1.3, 1.8), CF(0, 4, 0.3) * ANG(rad(-14), 0, 0), "a")
	face(b, CF(0, 3, -1.78), 0.95, { mask = mask, gap = 0.72 })
	return { head = V3(0, 2.8, -0.7), headR = 1.3, body = V3(0, 2.7, 0), bodyR = 1.9, top = 4.2, back = 1.9, floating = true }
end

function Archetypes.serpent(b, mask)
	local points = { V3(0, 0.6, 2.6), V3(1.3, 0.6, 1.8), V3(1.7, 0.7, 0.5), V3(0.8, 0.8, -0.7), V3(-0.6, 0.9, -0.5), V3(-1, 1.5, 0.5), V3(-0.5, 2.3, 0.9), V3(0, 3.1, 0.4) }
	for i, point in ipairs(points) do
		local size = 0.7 + i * 0.13
		b.add("Ball", V3(size, size, size) * 1.15, CF(point), if i % 2 == 0 then "s" else "p", { anim = "Seg", phase = i * 0.7, pivot = point })
	end
	b.add("Egg", V3(2.4, 2, 2.6), CF(0, 3.9, -0.5), "p")
	b.add("Egg", V3(1.6, 0.9, 1.3), CF(0, 3.45, -1.25), "s")
	face(b, CF(0, 4.15, -1.68), 0.9, { mask = mask, gap = 0.62 })
	return { head = V3(0, 3.9, -0.5), headR = 1.1, body = V3(0, 1.6, 0.5), bodyR = 1.9, top = 4.9, back = 0.8 }
end

function Archetypes.bug(b, mask)
	for i = -1, 1 do
		for _, side in ipairs({ -1, 1 }) do
			b.add("Cylinder", V3(1.6, 0.24, 0.24), CF(side * 1.45, 0.75, i * 0.9 + 0.2) * ANG(0, 0, side * rad(-48)), "pd", { anim = "Leg", phase = (i + side) * 1.5, pivot = V3(side * 0.9, 1.3, i * 0.9 + 0.2) })
		end
	end
	b.add("Egg", V3(2.7, 2, 3.3), CF(0, 1.7, 0.4), "s")
	for _, side in ipairs({ -1, 1 }) do
		b.add("Egg", V3(1.6, 1.8, 3.2), CF(side * 0.65, 2.15, 0.55) * ANG(0, 0, side * rad(-12)), "p")
		b.add("Ball", V3(0.5, 0.5, 0.5), CF(side * 0.95, 2.95, 0.2), "a", { neon = true })
		b.add("Egg", V3(2.4, 0.1, 1.1), CF(side * 1.5, 3.1, 0.9) * ANG(0, side * rad(-22), side * rad(24)), WHITE, { alpha = 0.45, anim = if side < 0 then "BuzzL" else "BuzzR", pivot = V3(side * 0.4, 2.9, 0.6) })
	end
	b.add("Ball", V3(1.9, 1.9, 1.9), CF(0, 2, -1.5), "p")
	face(b, CF(0, 2.15, -2.35), 0.78, { mask = mask })
	return { head = V3(0, 2, -1.5), headR = 0.95, body = V3(0, 1.9, 0.4), bodyR = 1.6, top = 2.95, back = 2 }
end

function Archetypes.wisp(b, mask)
	b.add("Ball", V3(2.5, 2.5, 2.5), CF(0, 3.2, 0), "p")
	b.add("Ball", V3(3.5, 3.5, 3.5), CF(0, 3.2, 0), "s", { alpha = 0.72 })
	for i = 1, 4 do
		local size = 1.7 - i * 0.32
		b.add("Ball", V3(size, size, size), CF(math.sin(i) * 0.3, 2.3 - i * 0.5, 0.35 + i * 0.22), if i % 2 == 0 then "a" else "p", { alpha = 0.1 + i * 0.12, anim = "Seg", phase = i * 0.9 })
	end
	for _, side in ipairs({ -1, 1 }) do
		b.add("Ball", V3(0.75, 0.75, 0.75), CF(side * 2.1, 2.7, -0.3), "a", { neon = true, anim = if side < 0 then "ArmL" else "ArmR", pivot = V3(side * 1.2, 3.2, 0) })
	end
	face(b, CF(0, 3.35, -1.2), 0.95, { mask = mask })
	return { head = V3(0, 3.2, 0), headR = 1.45, body = V3(0, 3, 0), bodyR = 1.9, top = 4.7, back = 1.3, floating = true }
end

function Archetypes.dragon(b, mask)
	legs(b, { V3(-0.95, 0, -0.9), V3(0.95, 0, -0.9), V3(1, 0, 1.2), V3(-1, 0, 1.2) }, 0.5, 1.6)
	b.add("Egg", V3(3, 2.7, 3.8), CF(0, 2.3, 0.2), "p")
	b.add("Egg", V3(2, 1.9, 1.6), CF(0, 2.1, -1.1), "s")
	b.add("Ball", V3(1.7, 1.7, 1.7), CF(0, 3.5, -1.2), "p")
	b.add("Egg", V3(2.5, 2.2, 2.4), CF(0, 4.6, -1.7), "p")
	b.add("Egg", V3(1.6, 1, 1.5), CF(0, 4.2, -2.7), "s")
	for _, side in ipairs({ -1, 1 }) do
		b.add("Ball", V3(0.24, 0.24, 0.24), CF(side * 0.35, 4.45, -3.35), "pd")
	end
	for i = 1, 4 do
		local size = 1.6 - i * 0.26
		b.add("Ball", V3(size, size, size), CF(0, 1.9 - i * 0.12, 1.9 + i * 0.72), if i == 4 then "a" else "p", { anim = "Tail", phase = i * 0.5, pivot = V3(0, 2, 1.6) })
	end
	wingPair(b, V3(1, 3.3, 0.5), 3.5, 2.6, "a", 4)
	face(b, CF(0, 4.9, -2.68), 0.9, { mask = mask, noMouth = true, gap = 0.72 })
	return { head = V3(0, 4.6, -1.7), headR = 1.15, body = V3(0, 2.4, 0.2), bodyR = 2, top = 5.7, back = 1.8 }
end

function Archetypes.drone(b, mask)
	b.add("Cylinder", V3(1.5, 3.2, 3.2), CF(0, 3, 0) * UP, "p")
	b.add("Cylinder", V3(0.5, 3.6, 3.6), CF(0, 2.7, 0) * UP, "s")
	b.add("Ball", V3(2.5, 2.5, 2.5), CF(0, 3.7, 0), "s")
	b.add("Cylinder", V3(0.3, 2.1, 2.1), CF(0, 2.1, 0) * UP, "a", { neon = true })
	b.add("Block", V3(2.3, 1.1, 0.5), CF(0, 3.45, -1.45), Color3.fromRGB(18, 22, 40))
	for _, side in ipairs({ -1, 1 }) do
		b.add("Ball", V3(0.5, 0.5, 0.5), CF(side * 0.55, 3.5, -1.7), "a", { neon = true, name = "Eye" })
		b.add("Cylinder", V3(1.8, 1, 1), CF(side * 2.1, 2.7, 0) * UP, "pd", { anim = if side < 0 then "ArmL" else "ArmR", pivot = V3(side * 1.6, 2.7, 0) })
		b.add("Ball", V3(0.8, 0.8, 0.8), CF(side * 2.1, 1.75, 0), "a", { neon = true, anim = if side < 0 then "ArmL" else "ArmR", pivot = V3(side * 1.6, 2.7, 0) })
	end
	if mask then
		b.add("Block", V3(2.6, 0.24, 0.3), CF(0, 3.9, -1.55), "a", { neon = true })
	end
	return { head = V3(0, 3.7, 0), headR = 1.25, body = V3(0, 3, 0), bodyR = 1.9, top = 4.9, back = 1.6, floating = true }
end

function Archetypes.shroom(b, mask)
	b.add("Egg", V3(2.4, 3, 2.3), CF(0, 1.5, 0), "s")
	for _, side in ipairs({ -1, 1 }) do
		b.add("Egg", V3(0.9, 0.5, 1.1), CF(side * 0.6, 0.25, -0.4), "pd")
		b.add("Egg", V3(0.5, 0.9, 0.5), CF(side * 1.25, 1.4, -0.2) * ANG(0, 0, side * rad(34)), "s", { anim = if side < 0 then "ArmL" else "ArmR", pivot = V3(side * 1, 1.7, -0.1) })
	end
	b.add("Egg", V3(4.6, 2.5, 4.6), CF(0, 3.2, 0), "p")
	b.add("Cylinder", V3(0.3, 3.6, 3.6), CF(0, 2.55, 0) * UP, "s")
	local spots = { V3(0, 4.35, 0), V3(1.3, 3.95, -0.8), V3(-1.4, 3.9, -0.5), V3(0.2, 3.8, -1.7), V3(0.9, 3.9, 1.3), V3(-0.9, 3.9, 1.3) }
	for i, spot in ipairs(spots) do
		local size = if i % 2 == 0 then 0.8 else 1
		b.add("Egg", V3(size, size * 0.6, size), CF(spot), "a")
	end
	face(b, CF(0, 1.65, -1.1), 0.85, { mask = mask })
	return { head = V3(0, 3.2, 0), headR = 1.5, body = V3(0, 1.7, 0), bodyR = 1.8, top = 4.5, back = 1.1 }
end

function Archetypes.jelly(b, mask)
	b.add("Egg", V3(3.7, 3, 3.7), CF(0, 3.9, 0), "p", { alpha = 0.12 })
	b.add("Cylinder", V3(0.45, 3.5, 3.5), CF(0, 2.95, 0) * UP, "s")
	b.add("Ball", V3(1.4, 1.4, 1.4), CF(0, 4, 0.2), "a", { neon = true })
	for i = 1, 6 do
		local angle = i / 6 * math.pi * 2
		local x, z = math.cos(angle) * 1.1, math.sin(angle) * 1.1
		for j = 1, 3 do
			local size = 0.68 - j * 0.12
			b.add("Egg", V3(size, 0.95, size), CF(x * (1 + j * 0.05), 2.85 - j * 0.75, z * (1 + j * 0.05)), if j % 2 == 0 then "s" else "p", { anim = "Tent", phase = i + j * 0.6, pivot = V3(x, 2.9, z) })
		end
	end
	face(b, CF(0, 3.95, -1.75), 0.95, { mask = mask, gap = 0.62 })
	return { head = V3(0, 4, 0), headR = 1.6, body = V3(0, 3.6, 0), bodyR = 1.9, top = 5.4, back = 1.5, floating = true }
end

function Archetypes.titan(b, mask)
	-- Buste flottant massif, mains détachées, noyau lumineux.
	b.add("Egg", V3(3, 1.6, 2.4), CF(0, 2.1, 0), "pd")
	b.add("Ball", V3(1.5, 1.5, 1.5), CF(0, 1.2, 0), "a", { neon = true, anim = "Seg", phase = 0 })
	b.add("Ball", V3(0.8, 0.8, 0.8), CF(0, 0.5, 0), "a", { neon = true, anim = "Seg", phase = 1 })
	b.add("Egg", V3(4.4, 3.2, 2.9), CF(0, 3.5, 0), "p")
	b.add("Egg", V3(3, 2, 1), CF(0, 3.5, -1.1), "s")
	b.add("Block", V3(0.95, 0.95, 0.5), CF(0, 3.6, -1.6) * ANG(0, 0, rad(45)), "a", { neon = true, name = "Core" })
	for _, side in ipairs({ -1, 1 }) do
		b.add("Ball", V3(2, 2, 2), CF(side * 2.4, 4.3, 0), "s")
		b.add("Wedge", V3(0.6, 1.3, 1.2), CF(side * 2.7, 5.5, 0), "a")
		local pivot = V3(side * 2.4, 4.3, 0)
		local anim = if side < 0 then "ArmL" else "ArmR"
		b.add("Ball", V3(1.6, 1.6, 1.6), CF(side * 3.2, 2.2, -0.7), "p", { anim = anim, pivot = pivot })
		b.add("Cylinder", V3(0.5, 1.8, 1.8), CF(side * 3.15, 2.95, -0.5) * UP, "a", { anim = anim, pivot = pivot })
	end
	b.add("Ball", V3(2.6, 2.6, 2.6), CF(0, 5.9, -0.3), "p")
	b.add("Cylinder", V3(0.45, 2.8, 2.8), CF(0, 6.5, -0.3) * UP, "s")
	face(b, CF(0, 5.85, -1.52), 0.95, { mask = mask, noCheeks = true })
	return { head = V3(0, 5.9, -0.3), headR = 1.3, body = V3(0, 3.5, 0), bodyR = 2.6, top = 7.2, back = 1.4, floating = true }
end

local Features = {}

function Features.ears(b, k)
	for _, side in ipairs({ -1, 1 }) do
		local base = CF(k.head + V3(side * k.headR * 0.62, k.headR * 0.95, 0)) * ANG(0, 0, side * rad(-16))
		b.add("Egg", V3(0.7, 1.3, 0.5) * (k.headR / 1.3), base, "p", { anim = "Ear", phase = side, pivot = k.head + V3(side * k.headR * 0.5, k.headR * 0.6, 0) })
		b.add("Egg", V3(0.4, 0.9, 0.3) * (k.headR / 1.3), base * CF(0, -0.05, -0.18), "s", { anim = "Ear", phase = side, pivot = k.head + V3(side * k.headR * 0.5, k.headR * 0.6, 0) })
	end
end

function Features.horns(b, k)
	for _, side in ipairs({ -1, 1 }) do
		for i = 0, 2 do
			local size = 0.62 - i * 0.16
			b.add("Ball", V3(size, size, size) * 1.1, CF(k.head + V3(side * (k.headR * 0.55 + i * 0.26), k.headR * 0.85 + i * 0.36, i * 0.1)), if i == 2 then "a" else "s", { neon = i == 2 })
		end
	end
end

function Features.tuft(b, k)
	for i = -1, 1 do
		b.add("Egg", V3(0.42, 1.1 - math.abs(i) * 0.25, 0.42), CF(k.head + V3(i * 0.32, k.headR + 0.32, 0)) * ANG(0, 0, rad(-i * 26)), "a", { anim = "Ear", phase = i, pivot = k.head + V3(0, k.headR * 0.8, 0) })
	end
end

function Features.tail(b, k)
	local pivot = k.body + V3(0, 0, k.back)
	for i = 1, 3 do
		local size = 0.55 + i * 0.2
		b.add("Ball", V3(size, size, size), CF(pivot + V3(0, 0.05 + i * 0.3, i * 0.45)), if i == 3 then "s" else "p", { anim = "Tail", phase = i * 0.4, pivot = pivot })
	end
end

function Features.antenna(b, k)
	for _, side in ipairs({ -1, 1 }) do
		local base = k.head + V3(side * k.headR * 0.4, k.headR * 0.85, -0.1)
		local pivot = base
		b.add("Cylinder", V3(1.1, 0.14, 0.14), CF(base + V3(side * 0.2, 0.5, 0)) * ANG(0, 0, rad(90 - side * 20)), "pd", { anim = "Ear", phase = side, pivot = pivot })
		b.add("Ball", V3(0.42, 0.42, 0.42), CF(base + V3(side * 0.4, 1.05, 0)), "a", { neon = true, anim = "Ear", phase = side, pivot = pivot })
	end
end

function Features.leaf(b, k)
	for i = -1, 1, 2 do
		b.add("Egg", V3(1.15, 0.2, 0.6), CF(k.head + V3(i * 0.52, k.headR + 0.3, 0)) * ANG(0, 0, rad(i * 28)), if b.palette.p == b.palette.a then "s" else Color3.fromRGB(110, 200, 80), { anim = "Ear", phase = i, pivot = k.head + V3(0, k.headR, 0) })
	end
	b.add("Cylinder", V3(0.5, 0.16, 0.16), CF(k.head + V3(0, k.headR + 0.1, 0)) * UP, Color3.fromRGB(90, 130, 60))
end

function Features.spikes(b, k)
	for i = 0, 3 do
		local t = i / 3
		local position = k.head:Lerp(k.body + V3(0, k.bodyR * 0.3, k.back), t) + V3(0, k.headR * (1 - t * 0.35), 0.25)
		b.add("Block", V3(0.3, 0.8 - t * 0.15, 0.8 - t * 0.15), CF(position) * ANG(rad(45), 0, 0), "a")
	end
end

function Features.crown(b, k)
	local y = k.head.Y + k.headR * 0.98
	local radius = k.headR * 0.62
	b.add("Cylinder", V3(0.36, radius * 2, radius * 2), CF(k.head.X, y, k.head.Z) * UP, Color3.fromRGB(255, 200, 52), { material = Enum.Material.Foil, name = "Crown" })
	for i = 1, 5 do
		local angle = i / 5 * math.pi * 2 - math.pi / 2
		local position = V3(k.head.X + math.cos(angle) * radius * 0.86, y + 0.42, k.head.Z + math.sin(angle) * radius * 0.86)
		b.add("Block", V3(0.3, 0.62, 0.3), CF(position), Color3.fromRGB(255, 200, 52), { material = Enum.Material.Foil })
		b.add("Ball", V3(0.28, 0.28, 0.28), CF(position + V3(0, 0.42, 0)), "a", { neon = true })
	end
end

function Features.halo(b, k)
	local y = k.head.Y + k.headR + 1.05
	local center = V3(k.head.X, y, k.head.Z)
	for i = 1, 12 do
		local angle = i / 12 * math.pi * 2
		b.add("Block", V3(0.62, 0.2, 0.2), CF(center) * ANG(0, angle, 0) * CF(0, 0, 1.15), Color3.fromRGB(255, 236, 150), { neon = true, anim = "SpinY", pivot = center })
	end
end

function Features.ring(b, k)
	local radius = k.bodyR + 1.1
	local tilt = CF(k.body) * ANG(rad(18), 0, rad(12))
	for i = 1, 14 do
		local angle = i / 14 * math.pi * 2
		b.add("Block", V3(radius * 0.38, 0.16, 0.34), tilt * ANG(0, angle, 0) * CF(0, 0, radius), "a", { neon = i % 2 == 0, anim = "Ring", pivot = k.body })
	end
end

function Features.shards(b, k)
	for i = 1, 4 do
		local angle = i / 4 * math.pi * 2
		local radius = k.bodyR + 1.3
		local position = k.body + V3(math.cos(angle) * radius, 0.7 + (i % 2) * 0.9, math.sin(angle) * radius)
		b.add("Block", V3(0.38, 0.85, 0.38), CF(position) * ANG(rad(20), angle, rad(35)), "a", { neon = true, anim = "Orbit", phase = i, pivot = k.body })
	end
end

function Features.gem(b, k)
	b.add("Block", V3(0.6, 0.6, 0.6), CF(k.head + V3(0, k.headR * 0.62, -k.headR * 0.78)) * ANG(rad(45), rad(0), rad(45)), "a", { neon = true })
end

function Features.flame(b, k)
	local base = k.head + V3(0, k.headR, 0.2)
	local colors = { "a", Color3.fromRGB(255, 140, 40), Color3.fromRGB(255, 220, 90) }
	for i = 1, 3 do
		local size = 1.15 - i * 0.25
		b.add("Ball", V3(size, size, size), CF(base + V3(0, 0.05 + i * 0.4, 0.05 * i)), colors[i], { neon = true, alpha = 0.1, anim = "Flame", phase = i })
	end
end

function Features.mane(b, k)
	for i = 1, 9 do
		local angle = rad(-30 + (i - 1) * 30)
		local position = k.head + V3(math.cos(angle) * k.headR * 1.12, math.sin(angle) * k.headR * 1.12, 0.35)
		b.add("Ball", V3(0.95, 0.95, 0.95), CF(position), if i % 2 == 0 then "s" else "a")
	end
end

function Features.crystal(b, k)
	local layout = { { 0, 1.9, 0 }, { -0.7, 1.35, 24 }, { 0.7, 1.35, -24 }, { 0, 1.1, 0 } }
	for i, item in ipairs(layout) do
		local origin = CF(k.body + V3(item[1], k.bodyR * 0.55, if i == 4 then 1.2 else 0.45)) * ANG(rad(16), 0, rad(item[3]))
		b.add("Block", V3(0.55, item[2], 0.55), origin * CF(0, item[2] / 2, 0) * ANG(0, rad(45), 0), if i % 2 == 0 then "s" else "a", { neon = i == 1, alpha = 0.08 })
	end
end

function Features.cape(b, k)
	local top = k.body + V3(0, k.bodyR * 0.5, k.back)
	for i = 1, 3 do
		b.add("Block", V3(2.6 + i * 0.45, 1.25, 0.16), CF(top + V3(0, 0.3 - i * 1.1, 0.16 + i * 0.2)) * ANG(rad(-12), 0, 0), if i == 3 then "a" else "s", { anim = "Cape", phase = i * 0.5, pivot = top })
	end
end

function Features.wings(b, k)
	wingPair(b, k.body + V3(k.bodyR * 0.45, 0.9, k.back * 0.8), 4, 2.8, "s", 4)
end

Features.mask = function() end -- géré par le visage

-- Effets adaptés à la rareté et à la variante (monde uniquement, pas dans les aperçus 2D).
local function addEffects(b, def, variantId, keys)
	local order = Rarities.Index[def.rarity]
	local rarity = Rarities.ById[def.rarity]
	local scale = b.scale
	local center = Instance.new("Attachment")
	center.Name = "Center"
	center.Position = keys.body * scale
	center.Parent = b.root

	local function emitter(texture, color, rate, size, lifetime, speed, light)
		local particles = Instance.new("ParticleEmitter")
		particles.Texture = texture
		particles.Color = ColorSequence.new(color)
		particles.Rate = rate
		particles.Size = NumberSequence.new({ NumberSequenceKeypoint.new(0, size), NumberSequenceKeypoint.new(1, 0) })
		particles.Lifetime = NumberRange.new(lifetime * 0.6, lifetime)
		particles.Speed = NumberRange.new(speed * 0.5, speed)
		particles.SpreadAngle = Vector2.new(180, 180)
		particles.LightEmission = light or 1
		particles.Rotation = NumberRange.new(0, 360)
		particles.Parent = center
		return particles
	end

	if order >= 2 then
		local light = Instance.new("PointLight")
		light.Color = if order >= 7 then b.palette.a else rarity.color
		light.Range = 6 + order
		light.Brightness = 0.5 + order * 0.12
		light.Parent = center
	end
	local sparkles = "rbxasset://textures/particles/sparkles_main.dds"
	if order >= 3 then
		emitter(sparkles, b.palette.a, 2 + order, 0.35 + order * 0.04, 1.4, 3)
	end
	if order >= 5 then
		b.add("Cylinder", V3(0.12, keys.bodyR * 3.1, keys.bodyR * 3.1), CF(0, 0.08, 0) * UP, if order == 7 then "a" else rarity.color, { neon = true, alpha = 0.55, name = "Aura" })
	end
	if order == 7 then
		emitter("rbxasset://textures/particles/smoke_main.dds", Color3.fromRGB(40, 28, 70), 5, 2.4, 2, 1.5, 0)
	elseif order == 8 then
		b.add("Cylinder", V3(24, keys.bodyR * 2, keys.bodyR * 2), CF(0, 12, 0) * UP, rarity.color, { neon = true, alpha = 0.9, name = "Beam" })
	end
	if variantId ~= "Normal" then
		emitter(sparkles, Variants.ById[variantId].color, 6, 0.5, 1.2, 4)
	end
end

--[[
	Construit une créature.
	options.effects : ajoute lumières et particules (défaut : vrai)
	options.scale : taille globale
]]
function CreatureFactory.build(creatureId, variantId, options)
	options = options or {}
	local def = Creatures.ById[creatureId]
	assert(def, "Créature inconnue : " .. tostring(creatureId))
	variantId = if Variants.ById[variantId] then variantId else "Normal"
	local scale = options.scale or 1
	local builder = newBuilder(def, variantId, scale)
	local mask = table.find(def.features, "mask") ~= nil
	local keys = Archetypes[def.archetype](builder, mask)
	for _, feature in ipairs(def.features) do
		Features[feature](builder, keys)
	end
	if options.effects ~= false then
		addEffects(builder, def, variantId, keys)
	end
	local model = builder.model
	model:SetAttribute("CreatureId", creatureId)
	model:SetAttribute("Variant", variantId)
	model:SetAttribute("Floating", keys.floating == true)
	model:SetAttribute("Height", keys.top * scale)
	return model
end

return CreatureFactory
