--[[
	BaseService : attribue une base à chaque joueur, ouvre les étages et affiche les créatures placées.
	Seul le propriétaire peut agir sur sa base : toutes les actions partent du joueur, jamais d'un numéro de base.
]]
local Players = game:GetService("Players")
local Workspace = game:GetService("Workspace")
local ServerStorage = game:GetService("ServerStorage")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local BaseBuilder = require(script.Parent.Parent.World.BaseBuilder)
local CreatureFactory = require(Shared.CreatureFactory)
local GameConfig = require(Shared.Config.GameConfig)
local Creatures = require(Shared.Config.Creatures)
local Rarities = require(Shared.Config.Rarities)
local Variants = require(Shared.Config.Variants)
local Rebirths = require(Shared.Config.Rebirths)
local Decorations = require(Shared.Config.Decorations)
local Formulas = require(Shared.Util.Formulas)
local NumberFormat = require(Shared.Util.NumberFormat)

local BaseService = {}
local S

local bases = {} -- [index] = modèle
local owners = {} -- [index] = joueur
local playerBase = {} -- [joueur] = index
local collectorDebounce = {}

local function templateFor(id, variant)
	local folder = ServerStorage:FindFirstChild("CreatureTemplates")
	if not folder then
		folder = Instance.new("Folder")
		folder.Name = "CreatureTemplates"
		folder.Parent = ServerStorage
	end
	local name = id .. "_" .. variant
	local template = folder:FindFirstChild(name)
	if not template then
		template = CreatureFactory.build(id, variant)
		template.Name = name
		template.Parent = folder
	end
	return template
end

function BaseService.baseOf(player)
	local index = playerBase[player]
	return index and bases[index], index
end

function BaseService.spawnCFrame(player)
	local base = BaseService.baseOf(player)
	if not base then
		return nil
	end
	return base:GetAttribute("Origin") * CFrame.new(0, 4.5, -BaseBuilder.Depth / 2 - 16)
end

local function signLabel(base, name)
	return base.Outside.OwnerSign.Sign[name]
end

function BaseService.updateIncomeSign(player, income)
	local base = BaseService.baseOf(player)
	if base then
		signLabel(base, "Income").Text = NumberFormat.money(income) .. " / s"
	end
end

function BaseService.updateCollector(player, amount)
	local base = BaseService.baseOf(player)
	if base then
		base.Outside.Collector.Tag.Amount.Text = NumberFormat.money(amount)
	end
end

function BaseService.updateLeaderstats(player, data, values)
	local stats = player:FindFirstChild("leaderstats")
	if not stats then
		stats = Instance.new("Folder")
		stats.Name = "leaderstats"
		for _, name in ipairs({ "SkyCoins", "Force", "Rebirths" }) do
			local value = Instance.new("StringValue")
			value.Name = name
			value.Parent = stats
		end
		stats.Parent = player
	end
	stats.SkyCoins.Value = NumberFormat.money(data.money)
	stats.Force.Value = NumberFormat.short(values.power)
	stats.Rebirths.Value = tostring(data.rebirths)
end

local function creatureLabel(model, item)
	local def = Creatures.ById[item.id]
	local rarity = Rarities.ById[def.rarity]
	local variant = Variants.ById[item.variant]
	local root = model.PrimaryPart
	local gui = root:FindFirstChild("Info")
	if not gui then
		gui = Instance.new("BillboardGui")
		gui.Name = "Info"
		gui.Size = UDim2.fromScale(10, 4.2)
		gui.StudsOffsetWorldSpace = Vector3.new(0, model:GetAttribute("Height") + 2.9, 0)
		gui.MaxDistance = 70
		gui.LightInfluence = 0
		for i, name in ipairs({ "CreatureName", "Rarity", "Income" }) do
			local label = Instance.new("TextLabel")
			label.Name = name
			label.BackgroundTransparency = 1
			label.FontFace = Font.new("rbxasset://fonts/families/LuckiestGuy.json")
			label.TextScaled = true
			label.Size = UDim2.fromScale(1, if i == 2 then 0.28 else 0.35)
			label.Position = UDim2.fromScale(0, ({ 0, 0.35, 0.64 })[i])
			local stroke = Instance.new("UIStroke")
			stroke.Color = Color3.fromRGB(20, 24, 62)
			stroke.Thickness = 2.5
			stroke.Parent = label
			label.Parent = gui
		end
		gui.Parent = root
	end
	gui.CreatureName.Text = def.name .. "  Niv. " .. item.level
	gui.CreatureName.TextColor3 = Color3.new(1, 1, 1)
	gui.Rarity.Text = if item.variant == "Normal" then rarity.name else rarity.name .. " · " .. variant.name
	gui.Rarity.TextColor3 = if rarity.id == "Secret" then Color3.fromRGB(176, 150, 255) else rarity.color
	gui.Income.Text = NumberFormat.money(Formulas.creatureIncome(item)) .. "/s"
	gui.Income.TextColor3 = Color3.fromRGB(125, 255, 170)
end

local function displayFolder(base)
	local folder = base:FindFirstChild("Creatures")
	if not folder then
		folder = Instance.new("Folder")
		folder.Name = "Creatures"
		folder.Parent = base
	end
	return folder
end

function BaseService.refreshSlot(player, slot)
	local base = BaseService.baseOf(player)
	local data = S.DataService.get(player)
	if not base or not data then
		return
	end
	local folder = displayFolder(base)
	local name = "Slot" .. slot
	local current = folder:FindFirstChild(name)
	local uid = data.slots[tostring(slot)]
	local item = uid and data.creatures[uid]
	if current then
		if item and current:GetAttribute("Uid") == uid then
			creatureLabel(current, item)
			return
		end
		current:Destroy()
	end
	if not item then
		return
	end
	local model = templateFor(item.id, item.variant):Clone()
	model.Name = name
	model:SetAttribute("Uid", uid)
	model:SetAttribute("OwnerId", player.UserId)
	model:PivotTo(BaseBuilder.slotCFrame(base:GetAttribute("Origin"), slot))
	creatureLabel(model, item)
	model:AddTag("AnimatedCreature")
	model.Parent = folder
end

BaseService.refreshLabel = BaseService.refreshSlot

function BaseService.refreshAll(player)
	for slot = 1, GameConfig.MaxSlots do
		BaseService.refreshSlot(player, slot)
	end
end

-- Construit les étages débloqués. `animate` déclenche l'animation de construction chez tous les joueurs.
function BaseService.updateFloors(player, animate)
	local base, index = BaseService.baseOf(player)
	local data = S.DataService.get(player)
	if not base or not data then
		return
	end
	local origin = base:GetAttribute("Origin")
	for floor = Rebirths.floors(data.rebirths) + 1, 3 do -- un admin peut faire redescendre un joueur
		local extra = base:FindFirstChild("Floor" .. floor)
		if extra then
			extra:Destroy()
		end
	end
	for floor = 2, Rebirths.floors(data.rebirths) do
		if not base:FindFirstChild("Floor" .. floor) then
			BaseBuilder.buildFloor(base, origin, floor)
			if animate then
				S.StateService.effectAll("FloorBuilt", { base = index, floor = floor })
			end
		end
	end
	BaseBuilder.updateSlots(base, data.rebirths)
	BaseService.applyDecor(player)
end

function BaseService.applyDecor(player)
	local base = BaseService.baseOf(player)
	local data = S.DataService.get(player)
	if base and data then
		BaseBuilder.applyStyle(base, Decorations.resolve(data.decor))
	end
end

local function resetBase(index)
	local base = bases[index]
	for floor = 2, 3 do
		local model = base:FindFirstChild("Floor" .. floor)
		if model then
			model:Destroy()
		end
	end
	local folder = base:FindFirstChild("Creatures")
	if folder then
		folder:Destroy()
	end
	BaseBuilder.updateSlots(base, 0)
	BaseBuilder.applyStyle(base, Decorations.resolve({ theme = "sky" }))
	signLabel(base, "Owner").Text = "Base libre"
	signLabel(base, "Income").Text = "En attente d'un joueur"
	base.Outside.Collector.Tag.Amount.Text = "$0"
	base:SetAttribute("OwnerId", nil)
end

local function collect(index, player, clicked)
	if not player or owners[index] ~= player then
		return
	end
	local now = os.clock()
	if now - (collectorDebounce[player] or 0) < 1 then
		return
	end
	collectorDebounce[player] = now
	local amount = S.EconomyService.collectReserve(player)
	if amount > 0 then
		S.StateService.effect(player, "Collected", { amount = amount })
	elseif clicked then
		S.StateService.notify(player, "Le collecteur est vide. Il se remplit tout seul !", "info")
	end
end

function BaseService.Init(services)
	S = services
	local folder = Workspace:WaitForChild("SkyFusionMap"):WaitForChild("Bases")
	for index = 1, GameConfig.BaseCount do
		local base = folder:WaitForChild("Base" .. index)
		bases[index] = base
		resetBase(index)
		base.Outside.Collector.Touched:Connect(function(hit)
			collect(index, hit.Parent and Players:GetPlayerFromCharacter(hit.Parent), false)
		end)
		for _, click in ipairs(base.Outside:GetDescendants()) do
			if click:IsA("ClickDetector") then
				click.MouseClick:Connect(function(player)
					collect(index, player, true)
				end)
			end
		end
	end
	S.StateService.register("base", function(player)
		return { index = playerBase[player] }
	end)
end

function BaseService.PlayerLoaded(player, data)
	local index
	for i = 1, GameConfig.BaseCount do
		if not owners[i] then
			index = i
			break
		end
	end
	if not index then
		player:Kick("Aucune base libre sur ce serveur. Rejoins un autre serveur !")
		return
	end
	owners[index] = player
	playerBase[player] = index
	local base = bases[index]
	base:SetAttribute("OwnerId", player.UserId)
	signLabel(base, "Owner").Text = "Base de " .. player.DisplayName
	BaseService.updateFloors(player, false)
	BaseService.refreshAll(player)
	BaseService.updateCollector(player, data.reserve)
	S.EconomyService.recalculate(player)
	BaseService.updateLeaderstats(player, data, S.EconomyService.values(player))
end

function BaseService.PlayerLeaving(player)
	local index = playerBase[player]
	if index then
		playerBase[player] = nil
		owners[index] = nil
		resetBase(index)
	end
	collectorDebounce[player] = nil
end

return BaseService
