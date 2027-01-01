--[[
	WorldService : tout ce qui se passe dans le monde.
	Machines de puissance, cristaux, coffres, portes des niveaux, apparence et vitesse du personnage.
	Les positions sont toujours lues côté serveur.
]]
local CollectionService = game:GetService("CollectionService")
local ProximityPromptService = game:GetService("ProximityPromptService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local GameConfig = require(Shared.Config.GameConfig)
local PowerShop = require(Shared.Config.PowerShop)
local Zones = require(Shared.Config.Zones)
local NumberFormat = require(Shared.Util.NumberFormat)

local WorldService = {}
local S

local crystalCooldowns = {} -- [joueur] = { [cristal] = heure de retour }
local arrivals = {}
local lastWarning = {}

local function rootOf(player)
	local character = player.Character
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	if humanoid and humanoid.Health > 0 then
		return character:FindFirstChild("HumanoidRootPart")
	end
	return nil
end

local function near(player, position, distance)
	local root = rootOf(player)
	return root ~= nil and (root.CFrame.Position - position).Magnitude <= distance
end

WorldService.near = near

local function teleport(player, cframe)
	local character = player.Character
	if character and rootOf(player) then
		character:PivotTo(cframe)
		return true
	end
	return false
end

-- ===== Machines de puissance =====
local machines = {}

local function trainPlayers(seconds)
	for _, entry in ipairs(S.DataService.loaded()) do
		local root = rootOf(entry.player)
		if root then
			for _, machine in ipairs(machines) do
				local config = machine.config
				local offset = root.CFrame.Position - machine.position
				if Vector2.new(offset.X, offset.Z).Magnitude <= config.radius and offset.Y > -3 and offset.Y < 14 then
					if S.EconomyService.values(entry.player).power < config.power then
						if os.clock() - (lastWarning[entry.player] or 0) > 6 then
							lastWarning[entry.player] = os.clock()
							S.StateService.notify(entry.player, config.name .. " demande " .. NumberFormat.short(config.power) .. " de force.", "error")
						end
					else
						local gain = config.gain * seconds * S.EventService.mult("training") * S.EconomyService.boost(entry.data, "power") * (if entry.data.items.coach then 2 else 1)
						S.EconomyService.addTraining(entry.player, gain)
						S.QuestService.track(entry.player, "machineSeconds", seconds)
						S.StateService.effect(entry.player, "Training", { amount = gain * S.EconomyService.values(entry.player).powerMult })
					end
					break
				end
			end
		end
	end
end

-- Un joueur pas encore assez fort est ramené devant la porte du niveau.
function WorldService.guardZones()
	for _, entry in ipairs(S.DataService.loaded()) do
		local player = entry.player
		local root = rootOf(player)
		local zone = root and Zones.at(root.CFrame.Position)
		if zone and S.EconomyService.values(player).power < zone.power then
			teleport(player, arrivals[zone.id])
			S.StateService.notify(player, "Niveau " .. zone.level .. " : il faut " .. NumberFormat.short(zone.power) .. " de force. Entraîne-toi encore !", "error")
		end
	end
end

-- ===== Cristaux et coffres =====
local function harvest(player, _, model)
	local id = model:GetAttribute("CrystalId")
	local zone = Zones.ById[model:GetAttribute("Island")]
	if not near(player, model:GetPivot().Position, Zones.Crystal.distance) then
		return
	end
	local now = os.time()
	local cooldowns = crystalCooldowns[player] or {}
	crystalCooldowns[player] = cooldowns
	if (cooldowns[id] or 0) > now then
		S.StateService.notify(player, "Ce cristal repousse dans " .. (cooldowns[id] - now) .. " s.", "error")
		return
	end
	cooldowns[id] = now + Zones.Crystal.cooldown
	local mult = (zone.crystalMult or 1) * S.EventService.mult("crystals")
	local amount = math.floor(math.max(Zones.Crystal.min, S.EconomyService.values(player).income * Zones.Crystal.incomeSeconds) * mult)
	S.EconomyService.addMoney(player, amount)
	S.QuestService.track(player, "crystals", 1)
	S.StateService.effect(player, "Crystal", { id = id, amount = amount, cooldown = Zones.Crystal.cooldown })
end

local function openChest(player, data, zoneId, part)
	local zone = Zones.ById[zoneId]
	if not zone or not zone.chestReward or not near(player, part.CFrame.Position, 18) then
		return
	end
	if S.EconomyService.values(player).power < zone.power then
		S.StateService.notify(player, "Il faut " .. NumberFormat.short(zone.power) .. " de force pour ce coffre.", "error")
		return
	end
	local now = os.time()
	local readyAt = data.chests[zoneId] or 0
	if readyAt > now then
		S.StateService.notify(player, "Ce coffre se remplit encore : " .. NumberFormat.time(readyAt - now) .. ".", "error")
		return
	end
	data.chests[zoneId] = now + zone.chestSeconds
	S.QuestService.track(player, "chests", 1)
	S.StateService.notify(player, "Coffre ouvert : " .. S.RewardService.grant(player, zone.chestReward), "reward")
end

-- ===== Personnage =====
local function attach(character, limb, size, offset, color, shape)
	local part = Instance.new("Part")
	part.Name = "SkyFusionGear"
	part.Size = size
	part.Color = color
	part.Material = Enum.Material.Neon
	part.Shape = shape or Enum.PartType.Block
	part.CanCollide = false
	part.CanQuery = false
	part.CanTouch = false
	part.Massless = true
	part.CastShadow = false
	part.CFrame = limb.CFrame * offset
	local weld = Instance.new("WeldConstraint")
	weld.Part0 = limb
	weld.Part1 = part
	weld.Parent = part
	part.Parent = character
	return part
end

local gearBuilders = {}

function gearBuilders.hands(character, item)
	for _, name in ipairs({ "LeftHand", "RightHand", "Left Arm", "Right Arm" }) do
		local limb = character:FindFirstChild(name)
		if limb then
			local drop = if string.find(name, "Arm") then -0.8 else 0
			attach(character, limb, Vector3.new(1.25, 1.25, 1.25), CFrame.new(0, drop, 0), item.color, Enum.PartType.Ball).Transparency = 0.25
		end
	end
end

function gearBuilders.back(character, item)
	local torso = character:FindFirstChild("UpperTorso") or character:FindFirstChild("Torso")
	if not torso then
		return
	end
	for _, side in ipairs({ -1, 1 }) do
		for i = 1, 4 do
			local length = 3.4 - i * 0.45
			local offset = CFrame.new(side * 0.35, 0.5, 0.65 + i * 0.05) * CFrame.Angles(0, side * math.rad(-20), side * math.rad(48 - i * 24)) * CFrame.new(side * length / 2, 0, 0)
			attach(character, torso, Vector3.new(length, 0.5, 0.14), offset, if i % 2 == 0 then item.color:Lerp(Color3.new(1, 1, 1), 0.4) else item.color).Transparency = 0.1
		end
	end
end

function gearBuilders.head(character, item)
	local head = character:FindFirstChild("Head")
	if not head then
		return
	end
	for i = 1, 10 do
		local offset = CFrame.new(0, if item.icon == "crown" then 0.95 else 1.35, 0) * CFrame.Angles(0, i / 10 * math.pi * 2, 0) * CFrame.new(0, 0, 0.85)
		attach(character, head, Vector3.new(0.56, 0.18, 0.14), offset, item.color)
		if item.icon == "crown" and i % 2 == 0 then
			attach(character, head, Vector3.new(0.24, 0.5, 0.14), offset * CFrame.new(0, 0.3, 0), item.color)
		end
	end
end

function WorldService.applyCharacter(player)
	local data = S.DataService.get(player)
	local character = player.Character
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	if not data or not humanoid then
		return
	end
	humanoid.WalkSpeed = GameConfig.BaseWalkSpeed * (if data.items.boots then 1.4 else 1) * S.EventService.mult("speed")
	local scale = S.EventService.mult("scale")
	if math.abs(character:GetScale() - scale) > 0.01 then
		character:ScaleTo(scale)
	end
	for _, child in ipairs(character:GetChildren()) do
		if child.Name == "SkyFusionGear" then
			child:Destroy()
		end
	end
	for slot, itemId in pairs(data.equipment) do
		local item = PowerShop.ById[itemId]
		if item and gearBuilders[slot] then
			gearBuilders[slot](character, item)
		end
	end
end

local function onCharacter(player, character)
	character:WaitForChild("HumanoidRootPart", 10)
	character:WaitForChild("Humanoid", 10)
	task.wait(0.2) -- laisse Roblox placer le personnage avant de le déplacer
	if player.Character ~= character then
		return
	end
	local target = S.BaseService.spawnCFrame(player)
	if target then
		teleport(player, target)
	end
	WorldService.applyCharacter(player)
end

local function onPrompt(prompt, player)
	local data = S.DataService.get(player)
	if not data or not S.SecurityService.allow(player, "prompt", 4, 8) then
		return
	end
	local chest = prompt:GetAttribute("Chest")
	if chest then
		openChest(player, data, chest, prompt.Parent)
	elseif prompt:GetAttribute("Crystal") then
		harvest(player, data, prompt.Parent.Parent)
	end
end

function WorldService.Init(services)
	S = services
	for _, model in ipairs(CollectionService:GetTagged("TrainMachine")) do
		local config = Zones.MachineById[model:GetAttribute("MachineId")]
		if config then
			table.insert(machines, { config = config, position = model.PrimaryPart.CFrame.Position })
		end
	end
	for _, part in ipairs(CollectionService:GetTagged("Arrival")) do
		arrivals[part:GetAttribute("Arrival")] = part.CFrame
	end
	ProximityPromptService.PromptTriggered:Connect(onPrompt)
	S.SecurityService.handle("GoHome", { rate = 0.3, burst = 2 }, function(player)
		local target = S.BaseService.spawnCFrame(player)
		return target ~= nil and teleport(player, target), nil
	end)
end

function WorldService.PlayerLoaded(player)
	player.CharacterAdded:Connect(function(character)
		onCharacter(player, character)
	end)
	if player.Character then
		task.spawn(onCharacter, player, player.Character)
	end
end

function WorldService.Start()
	while true do
		local elapsed = task.wait(1)
		trainPlayers(math.min(elapsed or 1, 3))
		WorldService.guardZones()
	end
end

function WorldService.PlayerLeaving(player)
	crystalCooldowns[player] = nil
	lastWarning[player] = nil
end

return WorldService
