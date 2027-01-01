--[[
	EconomyService : argent, revenus, force et multiplicateurs.
	Toute modification d'argent passe par addMoney / spend, côté serveur uniquement.
]]
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local GameConfig = require(Shared.Config.GameConfig)
local PowerShop = require(Shared.Config.PowerShop)
local Rebirths = require(Shared.Config.Rebirths)
local LuckyBlocks = require(Shared.Config.LuckyBlocks)
local Quests = require(Shared.Config.Quests)
local Formulas = require(Shared.Util.Formulas)
local NumberFormat = require(Shared.Util.NumberFormat)

local EconomyService = {}
local S
local cache = {} -- valeurs calculées par joueur

local function count(list)
	local total = 0
	for _ in pairs(list) do
		total += 1
	end
	return total
end

function EconomyService.boost(data, kind)
	local boost = data.boosts[kind]
	if boost and boost.expires > os.time() then
		return boost.mult
	end
	return 1
end

local function compute(data)
	local creatureIncome, creaturePower = 0, 0
	local placed = {}
	for _, uid in pairs(data.slots) do
		placed[uid] = true
	end
	for uid, item in pairs(data.creatures) do
		if placed[uid] then
			creatureIncome += Formulas.creatureIncome(item)
			creaturePower += Formulas.creaturePower(item)
		else
			creaturePower += Formulas.creaturePower(item) * GameConfig.StoredPowerRate
		end
	end
	local machineIncome = 0
	local equipPower, equipPercent = 0, 0
	for id in pairs(data.items) do
		local item = PowerShop.ById[id]
		if item and item.kind == "machine" then
			machineIncome += item.income
		end
	end
	for _, id in pairs(data.equipment) do
		local item = PowerShop.ById[id]
		if item then
			equipPower += item.power
			equipPercent += item.percent
		end
	end
	local incomeMult = Rebirths.incomeMult(data.rebirths)
		* (1 + 0.08 * (data.upgrades.incomeMult or 0))
		* (1 + Quests.CollectionBonusPercent / 100 * count(data.indexClaimed))
		* EconomyService.boost(data, "income")
		* S.EventService.mult("income")
	local powerMult = Rebirths.powerMult(data.rebirths) * (1 + 0.1 * (data.upgrades.forceMult or 0)) * (1 + equipPercent / 100)
	local luck = (1 + 0.02 * (data.upgrades.luck or 0)) * EconomyService.boost(data, "luck") * S.EventService.mult("luck")
	return {
		income = (creatureIncome + machineIncome) * incomeMult,
		incomeMult = incomeMult,
		power = math.floor((creaturePower + equipPower + data.trainPower) * powerMult),
		powerMult = powerMult,
		luck = math.clamp(luck, 1, LuckyBlocks.MaxLuck),
	}
end

-- À appeler après tout changement de créature, d'amélioration, de Rebirth ou de bonus.
function EconomyService.recalculate(player)
	local data = S.DataService.get(player)
	if data then
		cache[player] = compute(data)
		S.StateService.dirty(player, "stats")
		S.BaseService.updateIncomeSign(player, cache[player].income)
	end
end

function EconomyService.values(player)
	if not cache[player] then
		local data = S.DataService.get(player)
		cache[player] = data and compute(data) or { income = 0, incomeMult = 1, power = 0, powerMult = 1, luck = 1 }
	end
	return cache[player]
end

function EconomyService.addMoney(player, amount)
	local data = S.DataService.get(player)
	if not data or type(amount) ~= "number" or amount ~= amount or amount <= 0 then
		return 0
	end
	local before = data.money
	data.money = math.min(data.money + amount, GameConfig.MaxMoney)
	local gained = data.money - before
	S.QuestService.track(player, "earned", gained)
	S.StateService.dirty(player, "stats")
	return gained
end

function EconomyService.spend(player, amount)
	local data = S.DataService.get(player)
	if not data or type(amount) ~= "number" or amount ~= amount or amount < 0 or data.money < amount then
		return false
	end
	data.money -= amount
	S.StateService.dirty(player, "stats")
	return true
end

function EconomyService.missing(data, amount)
	return "Il te manque " .. NumberFormat.money(amount - data.money) .. "."
end

function EconomyService.addTraining(player, amount)
	local data = S.DataService.get(player)
	if data and amount > 0 then
		data.trainPower = math.min(data.trainPower + amount, GameConfig.MaxMoney)
		local values = EconomyService.values(player)
		values.power = math.floor(values.power + amount * values.powerMult)
		S.StateService.dirty(player, "stats")
	end
end

function EconomyService.reserveCap(player, data)
	local cap = EconomyService.values(player).income * GameConfig.ReserveRate * GameConfig.ReserveCapSeconds
	return if data.items.bigReserve then cap * 2 else cap
end

function EconomyService.collectReserve(player)
	local data = S.DataService.get(player)
	if not data or data.reserve < 1 then
		return 0
	end
	local amount = math.floor(data.reserve)
	data.reserve = 0
	EconomyService.addMoney(player, amount)
	S.BaseService.updateCollector(player, 0)
	return amount
end

local function tick(player, data, seconds)
	local values = EconomyService.values(player)
	if values.income > 0 then
		EconomyService.addMoney(player, values.income * seconds)
		local cap = EconomyService.reserveCap(player, data)
		if data.reserve < cap then
			data.reserve = math.min(cap, data.reserve + values.income * GameConfig.ReserveRate * seconds)
			S.BaseService.updateCollector(player, data.reserve)
		end
	end
	local extractor = PowerShop.extractorPower(data.upgrades.extractor or 0)
	if extractor > 0 then
		EconomyService.addTraining(player, extractor * seconds)
	end
	S.QuestService.addPlaytime(player, data, seconds)
	S.BaseService.updateLeaderstats(player, data, values)
	S.StateService.dirty(player, "stats")
end

function EconomyService.Init(services)
	S = services
	S.StateService.register("stats", function(player, data)
		local values = EconomyService.values(player)
		return {
			money = data.money,
			income = values.income,
			incomeMult = values.incomeMult,
			power = values.power,
			powerMult = values.powerMult,
			luck = values.luck,
			rebirths = data.rebirths,
			reserve = data.reserve,
			fusionReadyAt = data.fusionReadyAt,
			boosts = data.boosts,
			lifetime = data.stats,
		}
	end)
end

function EconomyService.PlayerLoaded(player, data)
	cache[player] = compute(data)
	-- Gains hors ligne, versés dans la réserve du collecteur.
	local away = os.time() - data.lastSeen
	if data.lastSeen > 0 and away > 60 then
		local rate = GameConfig.OfflineRate * (if data.items.offline then 2 else 1)
		local baseIncome = cache[player].income / (EconomyService.boost(data, "income") * S.EventService.mult("income"))
		local gain = math.floor(baseIncome * rate * math.min(away, GameConfig.OfflineCapSeconds))
		if gain > 0 then
			data.reserve += gain
			task.delay(4, function()
				S.StateService.notify(player, "Pendant ton absence : " .. NumberFormat.money(gain) .. " t'attendent au collecteur !", "reward")
			end)
		end
	end
end

function EconomyService.Start()
	local autoCollect = 0
	while true do
		local elapsed = task.wait(GameConfig.IncomeTick)
		elapsed = math.min(elapsed or 1, 5)
		autoCollect += elapsed
		local collect = autoCollect >= 30
		if collect then
			autoCollect = 0
		end
		for _, entry in ipairs(S.DataService.loaded()) do
			if cache[entry.player] then
				-- Un bonus qui vient d'expirer change les revenus.
				for kind, boost in pairs(entry.data.boosts) do
					if boost.expires <= os.time() then
						entry.data.boosts[kind] = nil
						EconomyService.recalculate(entry.player)
					end
				end
				tick(entry.player, entry.data, elapsed)
				if collect and entry.data.items.autoCollect then
					EconomyService.collectReserve(entry.player)
				end
			end
		end
	end
end

function EconomyService.PlayerLeaving(player)
	cache[player] = nil
end

EconomyService._tick = tick -- utilisé par les tests

return EconomyService
