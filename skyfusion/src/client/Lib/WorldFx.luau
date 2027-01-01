--[[
	Animations du monde côté client : anneaux, cubes tournants, cristaux, agrandissement des bases,
	textes flottants, et mode « graphismes légers » pour les téléphones.
]]
local RunService = game:GetService("RunService")
local Workspace = game:GetService("Workspace")
local Players = game:GetService("Players")
local CollectionService = game:GetService("CollectionService")
local TweenService = game:GetService("TweenService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local Rebirths = require(Shared.Config.Rebirths)
local Ui = require(script.Parent.Ui)
local State = require(script.Parent.State)
local Sounds = require(script.Parent.Sounds)
local Theme = Ui.Theme

local WorldFx = {}
local spinners = {}
local rings = {}

local function addSpinner(model)
	if model.PrimaryPart then
		local parts = {}
		local center = model.PrimaryPart.CFrame
		for _, part in ipairs(model:GetDescendants()) do
			if part:IsA("BasePart") then
				table.insert(parts, { part = part, offset = center:ToObjectSpace(part.CFrame) })
			end
		end
		spinners[model] = { center = center, parts = parts, offset = center.Position.X * 0.3 }
	end
end

local function addRing(model)
	local center = model:GetAttribute("SpinCenter")
	if center then
		local parts = {}
		for _, part in ipairs(model:GetDescendants()) do
			if part:IsA("BasePart") then
				table.insert(parts, { part = part, offset = center:ToObjectSpace(part.CFrame) })
			end
		end
		rings[model] = { center = center, parts = parts, speed = model:GetAttribute("SpinSpeed") or 0.5 }
	end
end

-- Texte qui monte puis disparaît au-dessus d'un point.
function WorldFx.floatText(position, text, color)
	local anchor = Instance.new("Part")
	anchor.Anchored = true
	anchor.CanCollide = false
	anchor.CanQuery = false
	anchor.CanTouch = false
	anchor.Transparency = 1
	anchor.Size = Vector3.new(0.2, 0.2, 0.2)
	anchor.CFrame = CFrame.new(position)
	local gui = Ui.new("BillboardGui", { Size = UDim2.fromScale(9, 2.2), LightInfluence = 0, AlwaysOnTop = true, MaxDistance = 120, Parent = anchor })
	local label = Ui.new("TextLabel", { Parent = gui, Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1, Text = text, TextScaled = true, FontFace = Theme.title, TextColor3 = color, Stroke = { Theme.ink, 2.5, text = true } })
	anchor.Parent = Workspace
	Ui.tween(gui, 1.1, { StudsOffsetWorldSpace = Vector3.new(0, 4.5, 0) })
	task.delay(0.7, function()
		Ui.tween(label, 0.4, { TextTransparency = 1 })
		task.wait(0.45)
		anchor:Destroy()
	end)
end

-- Explosion de particules à un endroit du monde.
function WorldFx.burst(position, color, amount, speed)
	if not State.settings.effects then
		return
	end
	local anchor = Instance.new("Part")
	anchor.Anchored = true
	anchor.CanCollide = false
	anchor.CanQuery = false
	anchor.CanTouch = false
	anchor.Transparency = 1
	anchor.Size = Vector3.new(1, 1, 1)
	anchor.CFrame = CFrame.new(position)
	local emitter = Instance.new("ParticleEmitter")
	emitter.Texture = "rbxasset://textures/particles/sparkles_main.dds"
	emitter.Color = ColorSequence.new(color, Color3.new(1, 1, 1))
	emitter.Lifetime = NumberRange.new(0.6, 1.3)
	emitter.Speed = NumberRange.new((speed or 20) * 0.5, speed or 20)
	emitter.SpreadAngle = Vector2.new(180, 180)
	emitter.Drag = 2
	emitter.Size = NumberSequence.new(1.4, 0)
	emitter.LightEmission = 0.9
	emitter.Rate = 0
	emitter.Parent = anchor
	anchor.Parent = Workspace
	emitter:Emit(amount or 40)
	task.delay(1.6, function()
		anchor:Destroy()
	end)
end

function WorldFx.characterPosition()
	local character = Players.LocalPlayer.Character
	local root = character and character:FindFirstChild("HumanoidRootPart")
	return root and root.CFrame.Position
end

-- Secousse de caméra.
function WorldFx.shake(strength, seconds)
	if not State.settings.effects then
		return
	end
	local character = Players.LocalPlayer.Character
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	if not humanoid then
		return
	end
	local started = os.clock()
	local connection
	connection = RunService.RenderStepped:Connect(function()
		local left = 1 - (os.clock() - started) / seconds
		if left <= 0 or not humanoid.Parent then
			connection:Disconnect()
			humanoid.CameraOffset = Vector3.zero
			return
		end
		humanoid.CameraOffset = Vector3.new(math.random() - 0.5, math.random() - 0.5, math.random() - 0.5) * 2 * strength * left
	end)
end

-- Agrandissement d'une base : les pièces du nouveau sol tombent du ciel l'une après l'autre.
function WorldFx.growBase(baseIndex)
	local base = Workspace.SkyFusionMap.Bases:FindFirstChild("Base" .. baseIndex)
	local model = base and base:WaitForChild("Ground", 5)
	if not model or not State.settings.effects then
		return
	end
	local parts = {}
	for _, part in ipairs(model:GetDescendants()) do
		-- Le sol lui-même ne bouge pas : un joueur peut être dessus.
		if part:IsA("BasePart") and part.CFrame.Position.Y > 1.2 then
			table.insert(parts, { part = part, target = part.CFrame, height = part.CFrame.Position.Y })
			part.LocalTransparencyModifier = 1
		end
	end
	table.sort(parts, function(a, b)
		return a.height < b.height
	end)
	local origin = base:GetAttribute("Origin")
	local mine = State.base.index == baseIndex
	Sounds.play("Whoosh")
	local total = math.max(1, #parts)
	for index, entry in ipairs(parts) do
		task.delay(index / total * 2.2, function()
			local part = entry.part
			if not part.Parent then
				return
			end
			local side = (index % 7 - 3) * 6
			part.CFrame = CFrame.new(side, 45 + index % 5 * 6, 0) * entry.target * CFrame.Angles(math.rad(index * 37 % 90 - 45), math.rad(index * 53 % 180), 0)
			part.LocalTransparencyModifier = 0
			TweenService:Create(part, TweenInfo.new(0.55, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { CFrame = entry.target }):Play()
		end)
	end
	task.delay(2.9, function()
		-- Position exacte, même si une animation a été interrompue.
		for _, entry in ipairs(parts) do
			if entry.part.Parent then
				entry.part.CFrame = entry.target
				entry.part.LocalTransparencyModifier = 0
			end
		end
		local width, depth = Rebirths.baseSize(base:GetAttribute("Rebirths") or 0)
		for i = 0, 5 do
			local angle = i / 6 * math.pi * 2
			WorldFx.burst((origin * CFrame.new(math.cos(angle) * width / 2, 5, depth / 2 + math.sin(angle) * depth / 2)).Position, if i % 2 == 0 then Theme.gold else Theme.sky, 26, 34)
		end
		Sounds.play("Boom")
		if mine then
			WorldFx.shake(0.9, 0.6)
		end
	end)
end

-- Un cristal récolté disparaît pour ce joueur jusqu'à sa repousse.
function WorldFx.hideCrystal(id, seconds)
	for _, model in ipairs(CollectionService:GetTagged("Crystal")) do
		if model:GetAttribute("CrystalId") == id then
			local prompt = model:FindFirstChildWhichIsA("ProximityPrompt", true)
			local function setHidden(hidden)
				for _, part in ipairs(model:GetDescendants()) do
					if part:IsA("BasePart") and part.Name ~= "Core" then
						part.LocalTransparencyModifier = if hidden then 0.85 else 0
					end
				end
				if prompt then
					prompt.Enabled = not hidden
				end
			end
			setHidden(true)
			task.delay(seconds, setHidden, false)
			return model:GetPivot().Position
		end
	end
	return nil
end

local function applyGraphics()
	local low = State.settings.lowGraphics
	local map = Workspace:FindFirstChild("SkyFusionMap")
	if map then
		for _, item in ipairs(map:GetDescendants()) do
			if item:IsA("ParticleEmitter") or item:IsA("PointLight") then
				item.Enabled = not low
			end
		end
	end
	local lighting = game:GetService("Lighting")
	lighting.GlobalShadows = not low
	for _, effect in ipairs(lighting:GetChildren()) do
		if effect:IsA("PostEffect") then
			effect.Enabled = not low
		end
	end
end

function WorldFx.start()
	-- Le décor lointain peut arriver après le démarrage.
	for tag, setup in pairs({ Spinner = addSpinner, SpinRing = addRing }) do
		for _, model in ipairs(CollectionService:GetTagged(tag)) do
			setup(model)
		end
		CollectionService:GetInstanceAddedSignal(tag):Connect(function(model)
			task.delay(1, setup, model)
		end)
	end
	local lastLow
	State.onChange(function(changed)
		if changed.settings and State.settings.lowGraphics ~= lastLow then
			local first = lastLow == nil
			lastLow = State.settings.lowGraphics
			if lastLow or not first then
				applyGraphics()
			end
		end
	end)
	local frame = 0
	RunService.RenderStepped:Connect(function()
		frame += 1
		local camera = Workspace.CurrentCamera
		if not camera or (State.settings.lowGraphics and frame % 3 ~= 0) then
			return
		end
		local eye, t = camera.CFrame.Position, os.clock()
		for _, entry in pairs(spinners) do
			if (entry.center.Position - eye).Magnitude < 260 then
				local cframe = entry.center * CFrame.new(0, math.sin(t * 1.8 + entry.offset) * 0.4, 0) * CFrame.Angles(0, t * 0.9 + entry.offset, 0)
				for _, item in ipairs(entry.parts) do
					item.part.CFrame = cframe * item.offset
				end
			end
		end
		for _, entry in pairs(rings) do
			if (entry.center.Position - eye).Magnitude < 320 then
				local cframe = entry.center * CFrame.Angles(0, t * entry.speed, 0)
				for _, item in ipairs(entry.parts) do
					item.part.CFrame = cframe * item.offset
				end
			end
		end
	end)
end

return WorldFx
