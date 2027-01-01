--[[
	MobService : les créatures sauvages des cinq niveaux.
	Plus on s'est entraîné, plus on frappe fort. Dégâts, argent et captures sont calculés ici ;
	le client envoie seulement « je frappe la créature n° X ».
]]
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local Zones = require(Shared.Config.Zones)
local Creatures = require(Shared.Config.Creatures)
local Rarities = require(Shared.Config.Rarities)
local NumberFormat = require(Shared.Util.NumberFormat)
local CreatureFactory = require(Shared.CreatureFactory)
local Kit = require(script.Parent.Parent.World.Kit)

local MobService = {}
local S
local Mob = Zones.Mob
local HEAL_AFTER = 20
local mobs = {} -- [numéro] = { id, zone, place, home, model, hp, max, fill, text, hits = { [joueur] = dégâts }, hitAt }
local lastId = 0
local rng = Random.new()
local folder

-- Coins de promenade d'un niveau, entre la machine et le coffre (repère du niveau, avant = -Z).
local places = { { -42, -72 }, { 0, -84 }, { 38, -84 }, { -38, -26 }, { 2, -40 }, { 44, -22 } }

local function spawn(zone, place)
	local weights = {}
	for _, entry in ipairs(zone.mobs) do
		table.insert(weights, { id = entry[1], chance = entry[2] })
	end
	local def = Creatures.ById[S.LuckService.pick(weights).id]
	local rarity = Rarities.ById[def.rarity]
	local home = CFrame.lookAt(zone.position, Vector3.zero) * CFrame.new(places[place][1], 0.7, places[place][2])
	lastId += 1
	local number = lastId
	local model = CreatureFactory.build(def.id, "Normal", { scale = 1.45 })
	model.Name = "Sauvage" .. number
	model:SetAttribute("MobId", number)
	model:PivotTo(home * CFrame.new(rng:NextNumber(-10, 10), 0, rng:NextNumber(-10, 10)))
	S.BaseService.roam(model, home, Vector3.new(Mob.roam, 0, Mob.roam))
	local root = model.PrimaryPart
	local board = Kit.billboard(root, 9, 3.6, model:GetAttribute("Height") * 0.6 + 3, 90)
	Kit.label(board, { text = def.name, size = UDim2.fromScale(1, 0.38), color = rarity.color:Lerp(Color3.new(1, 1, 1), 0.25) })
	local back = Instance.new("Frame")
	back.Size, back.Position = UDim2.fromScale(0.9, 0.24), UDim2.fromScale(0.05, 0.4)
	back.BackgroundColor3, back.BorderSizePixel = Color3.fromRGB(46, 28, 18), 0
	back.Parent = board
	local fill = Instance.new("Frame")
	fill.Size, fill.BackgroundColor3, fill.BorderSizePixel = UDim2.fromScale(1, 1), Color3.fromRGB(226, 62, 48), 0
	fill.Parent = back
	local text = Kit.label(board, { text = NumberFormat.short(zone.hp), size = UDim2.fromScale(0.9, 0.24), position = UDim2.fromScale(0.05, 0.4) })
	Kit.label(board, { text = NumberFormat.percent(Mob.capture[def.rarity]) .. " de l'attraper", size = UDim2.fromScale(1, 0.28), position = UDim2.fromScale(0, 0.7), color = Color3.fromRGB(255, 221, 120) })
	local prompt = Instance.new("ProximityPrompt")
	prompt.ActionText = "Frapper"
	prompt.ObjectText = def.name
	prompt.MaxActivationDistance = 15
	prompt.RequiresLineOfSight = false
	prompt:SetAttribute("Mob", number)
	prompt.Parent = root
	mobs[number] = { id = def.id, zone = zone, place = place, home = home.Position, model = model, hp = zone.hp, max = zone.hp, fill = fill, text = text, hits = {}, hitAt = 0 }
	model.Parent = folder
	model:AddTag("AnimatedCreature")
	model:AddTag("Mob")
	return number
end

local function paint(mob)
	mob.fill.Size = UDim2.fromScale(math.clamp(mob.hp / mob.max, 0, 1), 1)
	mob.text.Text = NumberFormat.short(math.ceil(mob.hp))
end

local function reward(player, data, mob)
	local def = Creatures.ById[mob.id]
	local money = math.floor(math.max(Mob.minMoney * 10 ^ (mob.zone.level - 1), S.EconomyService.values(player).income * Mob.incomeSeconds))
	S.EconomyService.addMoney(player, money)
	S.QuestService.track(player, "mobs", 1)
	local caught = rng:NextNumber() * 100 < Mob.capture[def.rarity]
	if caught and not S.CreatureService.hasRoom(data, 1) then
		caught = false
		S.StateService.notify(player, "Ton inventaire est plein : " .. def.name .. " est reparti.", "error")
	elseif caught then
		S.CreatureService.give(player, mob.id, "Normal", 1)
		S.StateService.notify(player, "Tu as attrapé " .. def.name .. " !", "reward")
	end
	S.StateService.effect(player, "MobDown", { amount = money, caught = caught })
end

-- Un tiers de la vie au maximum par coup, un quarantième au minimum.
function MobService.damage(power, max)
	return math.clamp(power, max / Mob.maxHits, max / Mob.minHits)
end

function MobService.hit(player, number)
	local mob = mobs[number]
	if not mob then
		return false
	end
	local zone = mob.zone
	local power = S.EconomyService.values(player).power
	if power < zone.power then
		return false, "Il faut " .. NumberFormat.short(zone.power) .. " de force ici. Va t'entraîner !"
	elseif not S.WorldService.near(player, mob.home, Mob.reach) then
		return false, "Approche-toi de la créature pour la frapper !"
	end
	local damage = math.min(mob.hp, MobService.damage(power, mob.max))
	mob.hp -= damage
	mob.hits[player] = (mob.hits[player] or 0) + damage
	mob.hitAt = os.time()
	S.StateService.effect(player, "MobHit", { mob = number, damage = math.max(1, math.floor(damage + 0.5)) })
	if mob.hp > mob.max * 1e-6 then
		paint(mob)
		return true
	end
	mobs[number] = nil -- retirée avant les récompenses : elle ne peut pas être battue deux fois
	mob.model:Destroy()
	for fighter, dealt in pairs(mob.hits) do
		local data = S.DataService.get(fighter)
		if data and dealt >= mob.max * 0.2 then
			reward(fighter, data, mob)
		end
	end
	task.delay(Mob.respawn, spawn, zone, mob.place)
	return true
end

function MobService.list()
	return mobs
end

function MobService.Init(services)
	S = services
	folder = Instance.new("Folder")
	folder.Name = "SkyFusionMobs"
	folder.Parent = Workspace
	S.SecurityService.handle("HitMob", { rate = 6, burst = 8, args = { S.SecurityService.Check.integer(1, 1e9) } }, function(player, _, number)
		return MobService.hit(player, number)
	end)
end

function MobService.Start()
	for _, zone in ipairs(Zones.List) do
		for place = 1, Mob.count do
			spawn(zone, place)
		end
	end
	while true do
		task.wait(2)
		local now = os.time()
		for _, mob in pairs(mobs) do
			if mob.hp < mob.max and now - mob.hitAt > HEAL_AFTER then
				mob.hp = mob.max
				mob.hits = {}
				paint(mob)
			end
		end
	end
end

function MobService.PlayerLeaving(player)
	for _, mob in pairs(mobs) do
		mob.hits[player] = nil
	end
end

return MobService
