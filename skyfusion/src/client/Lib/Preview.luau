-- Aperçus 3D (ViewportFrame) des créatures et des Lucky Blocks.
local RunService = game:GetService("RunService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local CreatureFactory = require(Shared.CreatureFactory)
local LuckyBlockModel = require(Shared.LuckyBlockModel)
local Rarities = require(Shared.Config.Rarities)
local Ui = require(script.Parent.Ui)

local Preview = {}
local templates = {}
local spinning = {}
local FOV = 28

local function template(id, variant)
	local key = id .. variant
	if not templates[key] then
		local model = CreatureFactory.build(id, variant, { effects = false })
		-- Dimensions réelles, pour bien cadrer les créatures ailées ou très hautes.
		local low, high = Vector3.new(0, 0, 0), Vector3.new(0, 0, 0)
		for _, part in ipairs(model:GetDescendants()) do
			if part:IsA("BasePart") and part.Transparency < 0.95 then
				local p, r = part.CFrame.Position, part.Size.Magnitude * 0.36
				low = Vector3.new(math.min(low.X, p.X - r), math.min(low.Y, p.Y - r), math.min(low.Z, p.Z - r))
				high = Vector3.new(math.max(high.X, p.X + r), math.max(high.Y, p.Y + r), math.max(high.Z, p.Z + r))
			end
		end
		templates[key] = { model = model, center = (low + high) / 2, size = math.max(high.Y - low.Y, (high.X - low.X) * 0.9, 3) }
	end
	return templates[key]
end

local function frame(parent, props)
	props.Parent = parent
	props.BackgroundTransparency = 1
	props.Ambient = Color3.fromRGB(190, 195, 215)
	props.LightColor = Color3.fromRGB(255, 250, 240)
	props.LightDirection = Vector3.new(-0.6, -1, 0.9)
	local viewport = Ui.new("ViewportFrame", props)
	local camera = Instance.new("Camera")
	camera.FieldOfView = FOV
	camera.Parent = viewport
	viewport.CurrentCamera = camera
	return viewport, camera
end

local function aim(camera, center, size, angle)
	local distance = size / 2 / math.tan(math.rad(FOV / 2)) * 1.12 + size * 0.35
	local eye = center + CFrame.Angles(0, angle, 0) * Vector3.new(0, size * 0.18, -distance)
	camera.CFrame = CFrame.lookAt(eye, center)
end

-- props : propriétés du ViewportFrame ; spin : la caméra tourne autour de la créature.
function Preview.creature(parent, id, variant, props, spin)
	local data = template(id, variant)
	local viewport, camera = frame(parent, props)
	viewport.Name = "Creature"
	local model = data.model:Clone()
	model.Parent = viewport
	aim(camera, data.center, data.size, 0.45)
	if spin then
		spinning[viewport] = { camera = camera, center = data.center, size = data.size, start = os.clock() }
	end
	return viewport
end

function Preview.block(parent, rarityId, props, spin)
	local rarity = Rarities.ById[rarityId]
	local viewport, camera = frame(parent, props)
	viewport.Name = "Block"
	local model = LuckyBlockModel(CFrame.new(), 4, rarity.color, rarity.dark, rarityId)
	model.Parent = viewport
	local center = Vector3.new(0, 0.5, 0)
	aim(camera, center, 6.6, 0.5)
	if spin then
		spinning[viewport] = { camera = camera, center = center, size = 6.6, start = os.clock() }
	end
	return viewport, camera
end

function Preview.aimBlock(camera, angle, tilt, zoom)
	local distance = 6.4 / 2 / math.tan(math.rad(FOV / 2)) * 1.3 / zoom
	local eye = (CFrame.Angles(0, angle, 0) * CFrame.Angles(tilt, 0, 0)) * Vector3.new(0, 1.2, -distance)
	camera.CFrame = CFrame.lookAt(eye, Vector3.new(0, 0, 0)) * CFrame.Angles(0, 0, tilt)
end

RunService.RenderStepped:Connect(function()
	local now = os.clock()
	for viewport, entry in pairs(spinning) do
		if viewport.Parent == nil then
			spinning[viewport] = nil
		else
			aim(entry.camera, entry.center, entry.size, 0.45 + (now - entry.start) * 0.7)
		end
	end
end)

return Preview
