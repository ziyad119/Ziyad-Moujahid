--[[
	Anime toutes les créatures du monde sur l'appareil du joueur (rien ne passe par le réseau).
	Les créatures lointaines sont animées moins souvent, puis plus du tout.
]]
local RunService = game:GetService("RunService")
local Workspace = game:GetService("Workspace")
local CollectionService = game:GetService("CollectionService")
local Players = game:GetService("Players")
local State = require(script.Parent.State)

local CreatureAnimator = {}
local creatures = {}
local sin, cos = math.sin, math.cos
local ANG = CFrame.Angles

-- Rotation de chaque type de pièce au temps t.
local motions = {
	Leg = function(t, phase)
		return ANG(sin(t * 5 + phase) * 0.28, 0, 0)
	end,
	ArmL = function(t, phase)
		return ANG(sin(t * 2.4 + phase) * 0.22, 0, sin(t * 1.7) * 0.08)
	end,
	ArmR = function(t, phase)
		return ANG(-sin(t * 2.4 + phase) * 0.22, 0, -sin(t * 1.7) * 0.08)
	end,
	WingL = function(t, phase)
		return ANG(0, 0, sin(t * 4.5 + phase) * 0.38)
	end,
	WingR = function(t, phase)
		return ANG(0, 0, -sin(t * 4.5 + phase) * 0.38)
	end,
	BuzzL = function(t, phase)
		return ANG(0, 0, sin(t * 26 + phase) * 0.3)
	end,
	BuzzR = function(t, phase)
		return ANG(0, 0, -sin(t * 26 + phase) * 0.3)
	end,
	Tail = function(t, phase)
		return ANG(0, sin(t * 3.4 + phase) * 0.34, 0)
	end,
	Ear = function(t, phase)
		return ANG(sin(t * 2 + phase) * 0.09, 0, sin(t * 2.6 + phase) * 0.07)
	end,
	Tent = function(t, phase)
		return ANG(sin(t * 2.2 + phase) * 0.26, 0, cos(t * 1.9 + phase) * 0.2)
	end,
	SpinY = function(t, phase)
		return ANG(0, t * 9 + phase, 0)
	end,
	Ring = function(t, phase)
		return ANG(0, t * 1.1 + phase, 0)
	end,
	Orbit = function(t, phase)
		return ANG(0, t * 1.5 + phase, 0)
	end,
}

local function add(model)
	task.spawn(function()
		local root = model:WaitForChild("Root", 10)
		if not root or creatures[model] or not model:IsDescendantOf(Workspace) then
			return
		end
		local entry = { root = root, base = root.CFrame, joints = {}, rainbow = {}, offset = (root.CFrame.Position.X * 0.37 + root.CFrame.Position.Z * 0.21) % 6.28, floating = model:GetAttribute("Floating"), last = 0 }
		for _, part in ipairs(model:GetDescendants()) do
			if part:IsA("BasePart") then
				local joint = part:FindFirstChild("Joint")
				local kind = part:GetAttribute("Anim")
				if joint and kind then
					table.insert(entry.joints, { weld = joint, c0 = joint.C0, pivot = part:GetAttribute("Pivot") or joint.C0.Position, phase = part:GetAttribute("Phase") or 0, kind = kind })
				end
				local hue = part:GetAttribute("Rainbow")
				if hue then
					table.insert(entry.rainbow, { part = part, hue = hue })
				end
			end
		end
		creatures[model] = entry
	end)
end

local function animate(entry, t)
	-- Respiration et flottement.
	local lift = if entry.floating then sin(t * 1.6) * 0.45 + 0.5 else math.abs(sin(t * 2.5)) * 0.14
	entry.root.CFrame = entry.base * CFrame.new(0, lift, 0) * ANG(0, sin(t * 0.7) * 0.1, 0)
	for _, joint in ipairs(entry.joints) do
		local pivot = joint.pivot
		if joint.kind == "Seg" then
			joint.weld.C0 = CFrame.new(sin(t * 2.6 + joint.phase) * 0.3, 0, 0) * joint.c0
		elseif joint.kind == "Flame" then
			joint.weld.C0 = CFrame.new(sin(t * 9 + joint.phase) * 0.06, math.abs(sin(t * 7 + joint.phase)) * 0.16, 0) * joint.c0
		elseif joint.kind == "Cape" then
			joint.weld.C0 = CFrame.new(pivot) * ANG(sin(t * 2 + joint.phase) * 0.14, 0, 0) * CFrame.new(-pivot) * joint.c0
		else
			local motion = motions[joint.kind]
			if motion then
				joint.weld.C0 = CFrame.new(pivot) * motion(t, joint.phase) * CFrame.new(-pivot) * joint.c0
			end
		end
	end
	for _, item in ipairs(entry.rainbow) do
		item.part.Color = Color3.fromHSV((item.hue + t * 0.12) % 1, 0.62, 1)
	end
end
CreatureAnimator.animate = animate

-- Masque les créatures des autres joueurs si le réglage est activé (le décor de la carte reste visible).
local function applyVisibility(model)
	local owner = model:GetAttribute("OwnerId")
	if not owner then
		return
	end
	local hidden = State.settings.hideOthers and owner ~= Players.LocalPlayer.UserId
	for _, item in ipairs(model:GetDescendants()) do
		if item:IsA("BasePart") then
			item.LocalTransparencyModifier = if hidden then 1 else 0
		elseif item:IsA("ParticleEmitter") or item:IsA("Light") or item:IsA("BillboardGui") then
			item.Enabled = not hidden
		end
	end
end

function CreatureAnimator.start()
	local tag = "AnimatedCreature"
	for _, model in ipairs(CollectionService:GetTagged(tag)) do
		add(model)
	end
	CollectionService:GetInstanceAddedSignal(tag):Connect(function(model)
		add(model)
		task.delay(0.3, applyVisibility, model)
	end)
	CollectionService:GetInstanceRemovedSignal(tag):Connect(function(model)
		creatures[model] = nil
	end)
	State.onChange(function(changed)
		if changed.settings then
			for _, model in ipairs(CollectionService:GetTagged(tag)) do
				applyVisibility(model)
			end
		end
	end)
	RunService.RenderStepped:Connect(function()
		local camera = Workspace.CurrentCamera
		if not camera then
			return
		end
		local eye, now = camera.CFrame.Position, os.clock()
		local low = State.settings.lowGraphics
		for model, entry in pairs(creatures) do
			if model.Parent == nil then
				creatures[model] = nil
			else
				local distance = (entry.base.Position - eye).Magnitude
				local interval = if distance < 60 then 0 elseif distance < 120 then 1 / 30 elseif distance < 200 then 1 / 12 else math.huge
				if low then
					interval = if distance < 80 then 1 / 20 else math.huge
				end
				if now - entry.last >= interval then
					entry.last = now
					animate(entry, now + entry.offset)
				end
			end
		end
	end)
end

return CreatureAnimator
