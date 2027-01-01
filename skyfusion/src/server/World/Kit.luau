-- Petite boîte à outils pour construire le décor avec des pièces.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local LuckyBlockModel = require(ReplicatedStorage:WaitForChild("SkyFusion").LuckyBlockModel)

local Kit = {}

local V3 = Vector3.new
Kit.UP = CFrame.Angles(0, 0, math.rad(90))

function Kit.hex(value)
	return Color3.fromHex(value)
end

function Kit.part(parent, props)
	local part = Instance.new(props.class or "Part")
	part.Name = props.name or "Decor"
	part.Size = props.size
	part.CFrame = props.cf
	part.Color = props.color or Color3.new(1, 1, 1)
	part.Material = props.material or Enum.Material.SmoothPlastic
	part.Transparency = props.alpha or 0
	part.Reflectance = props.reflect or 0
	part.Anchored = true
	part.CanCollide = props.collide ~= false
	part.CanTouch = props.touch == true
	part.CanQuery = props.query ~= false
	part.CastShadow = props.shadow ~= false
	part.TopSurface = Enum.SurfaceType.Smooth
	part.BottomSurface = Enum.SurfaceType.Smooth
	if props.shape then
		part.Shape = props.shape
	end
	if props.egg then
		local mesh = Instance.new("SpecialMesh")
		mesh.MeshType = Enum.MeshType.Sphere
		mesh.Parent = part
	end
	if props.deco then
		part:SetAttribute("Deco", props.deco)
		part:SetAttribute("Shade", props.shade) -- nuance : -1 (noir) à 1 (blanc)
	end
	part.Parent = parent
	return part
end

function Kit.block(parent, cf, size, color, material, extra)
	extra = extra or {}
	extra.cf, extra.size, extra.color, extra.material = cf, size, color, material
	return Kit.part(parent, extra)
end

-- Cylindre vertical.
function Kit.disc(parent, cf, diameter, height, color, material, extra)
	extra = extra or {}
	extra.cf, extra.size, extra.color, extra.material = cf * Kit.UP, V3(height, diameter, diameter), color, material
	extra.shape = Enum.PartType.Cylinder
	return Kit.part(parent, extra)
end

function Kit.ball(parent, cf, diameter, color, material, extra)
	extra = extra or {}
	extra.cf, extra.size, extra.color, extra.material = cf, V3(diameter, diameter, diameter), color, material
	extra.shape = Enum.PartType.Ball
	return Kit.part(parent, extra)
end

function Kit.egg(parent, cf, size, color, extra)
	extra = extra or {}
	extra.cf, extra.size, extra.color, extra.egg = cf, size, color, true
	return Kit.part(parent, extra)
end

function Kit.model(parent, name)
	local model = Instance.new("Model")
	model.Name = name
	model.ModelStreamingMode = Enum.ModelStreamingMode.Persistent -- toujours visible, même si StreamingEnabled est coché
	model.Parent = parent
	return model
end

-- Anneau de blocs (vertical si `upright`).
function Kit.ring(parent, cf, radius, count, thickness, color, material, extra)
	extra = extra or {}
	local length = 2 * math.pi * radius / count * 1.12
	for i = 1, count do
		local angle = i / count * math.pi * 2
		local spin = if extra.upright then CFrame.Angles(0, 0, angle) * CFrame.new(0, radius, 0) else CFrame.Angles(0, angle, 0) * CFrame.new(0, 0, radius)
		local size = if extra.upright then V3(length, thickness, extra.depth or thickness) else V3(length, extra.depth or thickness, thickness)
		Kit.part(parent, { cf = cf * spin, size = size, color = if type(color) == "table" then color[i % #color + 1] else color, material = material, collide = extra.collide, shadow = extra.shadow, deco = extra.deco })
	end
end

function Kit.label(parent, props)
	local label = Instance.new("TextLabel")
	label.Name = props.name or "Label"
	label.BackgroundTransparency = 1
	label.Size = props.size or UDim2.fromScale(1, 1)
	label.Position = props.position or UDim2.fromScale(0, 0)
	label.FontFace = Font.new("rbxasset://fonts/families/LuckiestGuy.json")
	label.Text = props.text or ""
	label.TextColor3 = props.color or Color3.new(1, 1, 1)
	label.TextScaled = true
	label.TextWrapped = true
	local padding = Instance.new("UIPadding") -- cette police est dessinée un peu trop haut
	padding.PaddingTop = UDim.new(0.1, 0)
	padding.Parent = label
	if props.stroke ~= false then
		local stroke = Instance.new("UIStroke")
		stroke.Color = props.strokeColor or Color3.fromRGB(20, 24, 62)
		stroke.Thickness = props.stroke or 4
		stroke.Parent = label
	end
	label.Parent = parent
	return label
end

-- Panneau avec texte sur la face avant (-Z) d'une pièce.
function Kit.sign(part, face, pixels)
	local gui = Instance.new("SurfaceGui")
	gui.Name = "Sign"
	gui.Face = face or Enum.NormalId.Front
	gui.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
	gui.PixelsPerStud = pixels or 40
	gui.LightInfluence = 0.2
	gui.MaxDistance = 260
	gui.Parent = part
	return gui
end

function Kit.billboard(part, width, height, offset, distance)
	local gui = Instance.new("BillboardGui")
	gui.Name = "Tag"
	gui.Size = UDim2.fromScale(width, height)
	gui.StudsOffsetWorldSpace = V3(0, offset, 0)
	gui.MaxDistance = distance or 120
	gui.LightInfluence = 0
	gui.Parent = part
	return gui
end

function Kit.prompt(part, action, object, hold, distance)
	local prompt = Instance.new("ProximityPrompt")
	prompt.ActionText = action
	prompt.ObjectText = object or ""
	prompt.HoldDuration = hold or 0
	prompt.MaxActivationDistance = distance or 12
	prompt.RequiresLineOfSight = false
	prompt.Parent = part
	return prompt
end

function Kit.particles(parent, props)
	local emitter = Instance.new("ParticleEmitter")
	emitter.Texture = props.texture or "rbxasset://textures/particles/sparkles_main.dds"
	emitter.Color = ColorSequence.new(props.color or Color3.new(1, 1, 1))
	emitter.Rate = props.rate or 5
	emitter.Lifetime = NumberRange.new((props.life or 2) * 0.6, props.life or 2)
	emitter.Speed = NumberRange.new((props.speed or 2) * 0.5, props.speed or 2)
	emitter.SpreadAngle = Vector2.new(props.spread or 25, props.spread or 25)
	emitter.Size = NumberSequence.new({ NumberSequenceKeypoint.new(0, props.size or 0.5), NumberSequenceKeypoint.new(1, props.sizeEnd or 0) })
	emitter.Transparency = NumberSequence.new({ NumberSequenceKeypoint.new(0, props.alpha or 0), NumberSequenceKeypoint.new(1, 1) })
	emitter.Acceleration = props.accel or Vector3.zero
	emitter.LightEmission = props.light or 0.8
	emitter.EmissionDirection = props.direction or Enum.NormalId.Top
	emitter.Parent = parent
	return emitter
end

function Kit.light(parent, color, range, brightness)
	local light = Instance.new("PointLight")
	light.Color = color
	light.Range = range or 16
	light.Brightness = brightness or 1
	light.Parent = parent
	return light
end

function Kit.tag(instance, tag)
	instance:AddTag(tag)
end

function Kit.luckyBlock(parent, cf, size, rarity)
	local model = LuckyBlockModel(cf, size, rarity.color, rarity.dark, rarity.id)
	model.Parent = parent
	return model
end

return Kit
