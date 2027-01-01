--[[
	BossService : Le Skyvoleur arrive sur la place avec une Skyfusion volée.
	Les joueurs le frappent ensemble ; les dégâts dépendent de leur force et sont calculés ici.
]]
local ProximityPromptService = game:GetService("ProximityPromptService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local Boss = require(Shared.Config.Boss)
local Creatures = require(Shared.Config.Creatures)
local LuckyBlocks = require(Shared.Config.LuckyBlocks)
local CreatureFactory = require(Shared.CreatureFactory)

local BossService = {}
local S
local current -- { model, hp, max, endsAt, hits = { [joueur] = nombre } }
local nextAt = 0
local changed = false

function BossService.view()
	if current then
		return { hp = current.hp, max = current.max, endsAt = current.endsAt }
	end
	return { nextAt = nextAt }
end

local function leave()
	local boss = current
	current = nil
	nextAt = os.time() + Boss.every
	boss.model:Destroy()
	S.EventService.broadcast()
end

-- Le meilleur Lucky Block que ce joueur a le droit d'acheter.
local function bestBlock(data)
	local best = "Common"
	for _, block in ipairs(LuckyBlocks.List) do
		if data.rebirths >= block.rebirth then
			best = block.id
		end
	end
	return if data.rebirths == 0 then "Rare" else best
end

local function reward(player, data)
	local text = S.RewardService.grant(player, { { type = "income", seconds = 120, min = 500 }, { type = "block", id = bestBlock(data), amount = 1 } })
	S.StateService.notify(player, "Boss battu : " .. text, "reward")
	local chances = Boss.chances
	local drop = S.LuckService.pick({
		{ id = Boss.prize, variant = "Normal", chance = chances.prize },
		{ id = Boss.creature, variant = "Boss", chance = chances.skin },
		{ id = Boss.creature, variant = "Normal", chance = chances.creature },
		{ chance = 100 - chances.prize - chances.skin - chances.creature },
	})
	if drop.id then
		S.CreatureService.give(player, drop.id, drop.variant, 1)
		local name = Creatures.ById[drop.id].name .. (if drop.variant == "Boss" then " (skin Boss)" else "")
		S.StateService.notifyAll(player.DisplayName .. " a volé " .. name .. " au boss !", "event")
	end
end

local function defeat()
	local hits = current.hits
	leave()
	S.StateService.effectAll("BossDown", {})
	for player, count in pairs(hits) do
		local data = S.DataService.get(player)
		if data and count >= Boss.minHits then
			reward(player, data)
		end
	end
end

-- Plus on est fort, plus on frappe fort ; mais un débutant reste utile (échelle logarithmique).
local function damageOf(player)
	return math.floor(100 + 33 * math.log10(1 + S.EconomyService.values(player).power))
end

function BossService.hit(player)
	if not current then
		return false, "Le boss n'est pas là."
	elseif not S.WorldService.near(player, Boss.position, Boss.distance) then
		return false, "Approche-toi du boss pour le frapper !"
	end
	local damage = damageOf(player)
	current.hp = math.max(0, current.hp - damage)
	current.hits[player] = (current.hits[player] or 0) + 1
	changed = true
	S.StateService.effect(player, "BossHit", { damage = damage })
	if current.hp <= 0 then
		defeat()
	end
	return true
end

function BossService.spawn()
	if current then
		return false
	end
	local hp = math.max(1, #S.DataService.loaded()) * Boss.hits * 100
	local model = CreatureFactory.build(Boss.creature, "Boss", { scale = Boss.scale })
	model.Name = "Boss"
	model:PivotTo(CFrame.new(Boss.position))
	local prompt = Instance.new("ProximityPrompt")
	prompt.ActionText = "Frapper"
	prompt.ObjectText = Boss.name
	prompt.MaxActivationDistance = 34
	prompt.RequiresLineOfSight = false
	prompt:SetAttribute("Boss", true)
	prompt.Parent = model.PrimaryPart
	current = { model = model, hp = hp, max = hp, endsAt = os.time() + Boss.duration, hits = {} }
	model.Parent = Workspace
	model:AddTag("AnimatedCreature")
	S.EventService.broadcast()
	S.StateService.notifyAll(Boss.name .. " a volé une Skyfusion ! Va la lui reprendre dans son arène !", "event")
	return true
end

function BossService.Init(services)
	S = services
	nextAt = os.time() + 1500
	S.SecurityService.handle("HitBoss", { rate = 5, burst = 8 }, BossService.hit)
	ProximityPromptService.PromptTriggered:Connect(function(prompt, player)
		if prompt:GetAttribute("Boss") and S.DataService.get(player) and S.SecurityService.allow(player, "boss", 5, 8) then
			BossService.hit(player)
		end
	end)
end

function BossService.Start()
	while true do
		task.wait(0.25)
		if current then
			if os.time() >= current.endsAt then
				leave()
				S.StateService.notifyAll(Boss.name .. " s'est enfui avec la Skyfusion…", "event")
			elseif changed then
				changed = false
				S.StateService.effectAll("BossHp", { hp = current.hp, max = current.max })
			end
		elseif os.time() >= nextAt and #S.DataService.loaded() > 0 then
			BossService.spawn()
		end
	end
end

function BossService.PlayerLeaving(player)
	if current then
		current.hits[player] = nil
	end
end

return BossService
