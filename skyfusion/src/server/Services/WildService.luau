-- WildService : brainrots lâchés sur la place. Le premier qui les attrape les garde.
local ProximityPromptService = game:GetService("ProximityPromptService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local Creatures = require(Shared.Config.Creatures)
local Rarities = require(Shared.Config.Rarities)
local Variants = require(Shared.Config.Variants)
local CreatureFactory = require(Shared.CreatureFactory)

local WildService = {}
local S
local MAX = 30
local SECONDS = 120
local active = {} -- [modèle] = { id, variant }
local rng = Random.new()
local folder

local function label(model, def, variant)
	local board = Instance.new("BillboardGui")
	board.Name = "Label"
	board.Size = UDim2.fromOffset(190, 54)
	board.StudsOffsetWorldSpace = Vector3.new(0, model:GetAttribute("Height") + 1.6, 0)
	board.MaxDistance = 140
	board.Adornee = model.PrimaryPart
	for i, line in ipairs({ { def.name, Color3.new(1, 1, 1) }, { Rarities.ById[def.rarity].name .. (if variant == "Normal" then "" else " " .. Variants.ById[variant].name), Rarities.ById[def.rarity].color } }) do
		local text = Instance.new("TextLabel")
		text.Size = UDim2.fromScale(1, 0.5)
		text.Position = UDim2.fromScale(0, (i - 1) * 0.5)
		text.BackgroundTransparency = 1
		text.FontFace = Font.new("rbxasset://fonts/families/LuckiestGuy.json")
		text.TextScaled = true
		text.Text = line[1]
		text.TextColor3 = line[2]
		local stroke = Instance.new("UIStroke")
		stroke.Thickness = 2
		stroke.Parent = text
		text.Parent = board
	end
	board.Parent = model
end

local function remove(model)
	active[model] = nil
	model:Destroy()
end

function WildService.count()
	local total = 0
	for _ in pairs(active) do
		total += 1
	end
	return total
end

function WildService.spawn(id, variant)
	if WildService.count() >= MAX then
		return false
	end
	local def = Creatures.ById[id]
	local model = CreatureFactory.build(id, variant, { scale = 1.3 })
	local angle, radius = rng:NextNumber(0, math.pi * 2), rng:NextNumber(52, 88)
	local position = Vector3.new(math.cos(angle) * radius, 0.7, math.sin(angle) * radius)
	model:PivotTo(CFrame.new(position) * CFrame.Angles(0, rng:NextNumber(0, math.pi * 2), 0))
	S.BaseService.roam(model, CFrame.new(position), Vector3.new(26, 0, 26))
	label(model, def, variant)
	local prompt = Instance.new("ProximityPrompt")
	prompt.ActionText = "Attraper"
	prompt.ObjectText = def.name
	prompt.HoldDuration = 0.6
	prompt.MaxActivationDistance = 14
	prompt.RequiresLineOfSight = false
	prompt:SetAttribute("Wild", true)
	prompt.Parent = model.PrimaryPart
	active[model] = { id = id, variant = variant }
	model.Parent = folder
	model:AddTag("AnimatedCreature")
	task.delay(SECONDS, function()
		if active[model] then
			remove(model)
		end
	end)
	return true
end

local function onPrompt(prompt, player)
	if not prompt:GetAttribute("Wild") or not S.SecurityService.allow(player, "wild", 3, 5) then
		return
	end
	local model = prompt.Parent and prompt.Parent.Parent
	local item = model and active[model]
	local data = S.DataService.get(player)
	if not item or not data or not S.WorldService.near(player, model:GetPivot().Position, 34) then
		return
	elseif not S.CreatureService.hasRoom(data, 1) then
		S.StateService.notify(player, "Ton inventaire est plein.", "error")
		return
	end
	remove(model) -- retiré avant d'être donné : deux joueurs ne peuvent pas l'avoir
	S.CreatureService.give(player, item.id, item.variant, 1)
	S.StateService.notifyAll(player.DisplayName .. " a attrapé " .. Creatures.ById[item.id].name .. " !", "event")
end

function WildService.Init(services)
	S = services
	folder = Instance.new("Folder")
	folder.Name = "SkyFusionWild"
	folder.Parent = Workspace
	ProximityPromptService.PromptTriggered:Connect(onPrompt)
end

return WildService
