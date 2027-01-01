--[[
	QuestService : missions quotidiennes et hebdomadaires, succès, connexion, temps de jeu, collections
	et conditions de déblocage des thèmes.
]]
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local Quests = require(Shared.Config.Quests)
local Creatures = require(Shared.Config.Creatures)
local Rarities = require(Shared.Config.Rarities)

local QuestService = {}
local S

local function today()
	return math.floor(os.time() / 86400)
end

local function thisWeek()
	return math.floor((today() + 3) / 7) -- change le lundi
end

local byId = {}
for _, list in ipairs({ Quests.Daily, Quests.Weekly }) do
	for _, quest in ipairs(list) do
		byId[quest.id] = quest
	end
end

-- Tirage identique pour tous les joueurs un même jour.
local function pick(pool, count, seed)
	local rng = Random.new(seed)
	local ids = {}
	for _, quest in ipairs(pool) do
		table.insert(ids, quest.id)
	end
	local chosen = {}
	for _ = 1, math.min(count, #ids) do
		local id = table.remove(ids, rng:NextInteger(1, #ids))
		chosen[id] = { progress = 0, claimed = false }
	end
	return chosen
end

local function refresh(player, data)
	local changed = false
	if data.quests.day ~= today() then
		data.quests.day = today()
		data.quests.daily = pick(Quests.Daily, Quests.DailyCount, today() * 31 + 7)
		changed = true
	end
	if data.quests.week ~= thisWeek() then
		data.quests.week = thisWeek()
		data.quests.weekly = pick(Quests.Weekly, Quests.WeeklyCount, thisWeek() * 53 + 11)
		changed = true
	end
	if data.playtime.day ~= today() then
		data.playtime = { day = today(), seconds = 0, claimed = {} }
		changed = true
	end
	if data.login.lastDay ~= today() then
		data.login.streak = if data.login.lastDay == today() - 1 then data.login.streak + 1 else 1
		data.login.lastDay = today()
		changed = true
	end
	if changed then
		S.StateService.dirty(player, "quests")
	end
end

function QuestService.track(player, stat, amount)
	local data = S.DataService.get(player)
	if not data then
		return
	end
	data.stats[stat] = (data.stats[stat] or 0) + amount
	for _, group in ipairs({ data.quests.daily, data.quests.weekly }) do
		for id, state in pairs(group) do
			local quest = byId[id]
			if quest and quest.stat == stat and state.progress < quest.goal then
				state.progress = math.min(quest.goal, state.progress + amount)
				if state.progress >= quest.goal then
					S.StateService.notify(player, "Mission terminée : " .. quest.text, "quest")
				end
				S.StateService.dirty(player, "quests")
			end
		end
	end
end

function QuestService.addPlaytime(player, data, seconds)
	data.playtime.seconds += seconds
	QuestService.track(player, "playSeconds", seconds)
end

local function collectionProgress(data, rarityId)
	local pool = Creatures.ByRarity[rarityId]
	local found = 0
	for _, creature in ipairs(pool) do
		if data.index[creature.id] then
			found += 1
		end
	end
	return found, #pool
end

local function claimQuest(player, data, id)
	refresh(player, data)
	local state = data.quests.daily[id] or data.quests.weekly[id]
	local quest = byId[id]
	if not state or not quest then
		return false, "Cette mission n'est plus disponible."
	elseif state.claimed then
		return false, "Récompense déjà récupérée."
	elseif state.progress < quest.goal then
		return false, "Mission pas encore terminée."
	end
	state.claimed = true
	S.StateService.dirty(player, "quests")
	return true, "Reçu : " .. S.RewardService.grant(player, quest.reward)
end

local function claimAchievement(player, data, id)
	for _, achievement in ipairs(Quests.Achievements) do
		if achievement.id == id then
			local tier = (data.achievements[id] or 0) + 1
			local goal = achievement.goals[tier]
			if not goal then
				return false, "Tous les paliers sont terminés."
			elseif (data.stats[achievement.stat] or 0) < goal then
				return false, "Palier pas encore atteint."
			end
			data.achievements[id] = tier
			S.StateService.dirty(player, "quests")
			return true, "Reçu : " .. S.RewardService.grant(player, Quests.AchievementRewards[tier])
		end
	end
	return false, "Succès inconnu."
end

local function claimLogin(player, data)
	refresh(player, data)
	if data.login.claimedDay == today() then
		return false, "Reviens demain pour la suite !"
	end
	data.login.claimedDay = today()
	local day = (data.login.streak - 1) % #Quests.Login + 1
	S.StateService.dirty(player, "quests")
	return true, "Jour " .. day .. " : " .. S.RewardService.grant(player, Quests.Login[day])
end

local function claimPlaytime(player, data, index)
	refresh(player, data)
	local reward = Quests.Playtime[index]
	if not reward then
		return false, "Récompense inconnue."
	elseif data.playtime.claimed[tostring(index)] then
		return false, "Récompense déjà récupérée."
	elseif data.playtime.seconds < reward.seconds then
		return false, "Encore un peu de patience !"
	end
	data.playtime.claimed[tostring(index)] = true
	S.StateService.dirty(player, "quests")
	return true, "Reçu : " .. S.RewardService.grant(player, reward.reward)
end

local function claimCollection(player, data, rarityId)
	if not Rarities.ById[rarityId] then
		return false, "Collection inconnue."
	elseif data.indexClaimed[rarityId] then
		return false, "Récompense déjà récupérée."
	end
	local found, total = collectionProgress(data, rarityId)
	if found < total then
		return false, "Il manque encore " .. (total - found) .. " créature(s)."
	end
	data.indexClaimed[rarityId] = true
	S.StateService.dirty(player, "index")
	local text = S.RewardService.grant(player, Quests.CollectionRewards[rarityId])
	S.EconomyService.recalculate(player)
	return true, "Collection complète ! " .. text .. " et +" .. Quests.CollectionBonusPercent .. " % de revenus pour toujours."
end

function QuestService.Init(services)
	S = services
	local Check = S.SecurityService.Check
	local id = { Check.text(30) }
	S.SecurityService.handle("ClaimQuest", { args = id }, claimQuest)
	S.SecurityService.handle("ClaimAchievement", { args = id }, claimAchievement)
	S.SecurityService.handle("ClaimLogin", {}, claimLogin)
	S.SecurityService.handle("ClaimPlaytime", { args = { Check.integer(1, #Quests.Playtime) } }, claimPlaytime)
	S.SecurityService.handle("ClaimCollection", { args = id }, claimCollection)
	S.StateService.register("quests", function(_, data)
		return {
			daily = data.quests.daily,
			weekly = data.quests.weekly,
			achievements = data.achievements,
			login = { streak = data.login.streak, claimed = data.login.claimedDay == today() },
			playtime = { seconds = data.playtime.seconds, at = os.time(), claimed = data.playtime.claimed },
		}
	end)
	S.StateService.register("index", function(_, data)
		return { found = data.index, claimed = data.indexClaimed }
	end)
end

function QuestService.PlayerLoaded(player, data)
	refresh(player, data)
end

function QuestService.Start()
	while true do
		task.wait(20)
		for _, entry in ipairs(S.DataService.loaded()) do
			refresh(entry.player, entry.data)
		end
	end
end

return QuestService
