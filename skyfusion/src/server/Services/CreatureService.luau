--[[
	CreatureService : inventaire et placement des créatures.
	Chaque créature a un identifiant unique créé par le serveur. Le client envoie seulement ces identifiants,
	et le serveur vérifie toujours qu'ils appartiennent au joueur.
]]
local HttpService = game:GetService("HttpService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local GameConfig = require(Shared.Config.GameConfig)
local Creatures = require(Shared.Config.Creatures)
local Variants = require(Shared.Config.Variants)
local Rebirths = require(Shared.Config.Rebirths)
local Formulas = require(Shared.Util.Formulas)
local NumberFormat = require(Shared.Util.NumberFormat)

local CreatureService = {}
local S

function CreatureService.count(data)
	local total = 0
	for _ in pairs(data.creatures) do
		total += 1
	end
	return total
end

function CreatureService.hasRoom(data, amount)
	return CreatureService.count(data) + amount <= GameConfig.MaxInventory
end

function CreatureService.slotOf(data, uid)
	for slot, placed in pairs(data.slots) do
		if placed == uid then
			return slot
		end
	end
	return nil
end

-- Ajoute une créature. Si l'inventaire est plein, elle est convertie en SkyCoins.
function CreatureService.give(player, id, variant, level)
	local data = S.DataService.get(player)
	assert(data and Creatures.ById[id], "Créature ou joueur invalide")
	local item = { id = id, variant = if Variants.ById[variant] then variant else "Normal", level = math.clamp(level or 1, 1, GameConfig.MaxCreatureLevel) }
	local seen = data.index[id]
	local isNew = seen == nil
	if not seen then
		seen = {}
		data.index[id] = seen
	end
	if not seen[item.variant] then
		seen[item.variant] = true
		S.StateService.dirty(player, "index")
	end
	if not CreatureService.hasRoom(data, 1) then
		local value = Formulas.sellValue(item)
		S.EconomyService.addMoney(player, value)
		S.StateService.notify(player, "Inventaire plein : " .. Creatures.ById[id].name .. " converti en " .. NumberFormat.money(value) .. ".", "error")
		return nil, nil, isNew
	end
	local uid
	repeat
		uid = string.sub(HttpService:GenerateGUID(false):gsub("-", ""), 1, 12)
	until not data.creatures[uid]
	data.creatures[uid] = item
	S.StateService.creatureChanged(player, uid)
	S.EconomyService.recalculate(player)
	return uid, item, isNew
end

-- Retire définitivement une créature (vente, fusion).
function CreatureService.take(player, data, uid)
	if not data.creatures[uid] then
		return false
	end
	local slot = CreatureService.slotOf(data, uid)
	if slot then
		data.slots[slot] = nil
		S.StateService.dirty(player, "slots")
		S.BaseService.refreshSlot(player, tonumber(slot))
	end
	data.creatures[uid] = nil
	S.StateService.creatureChanged(player, uid)
	return true
end

local function place(player, data, uid, slot)
	if not data.creatures[uid] then
		return false, "Créature introuvable."
	end
	local unlocked = Rebirths.slots(data.rebirths)
	if slot == 0 then
		-- Première place libre.
		for i = 1, unlocked do
			if not data.slots[tostring(i)] then
				slot = i
				break
			end
		end
		if slot == 0 then
			return false, "Toutes tes places sont occupées."
		end
	end
	if slot > unlocked then
		return false, "Cette place s'ouvre au Rebirth " .. Rebirths.slotRequirement(slot) .. "."
	end
	local key = tostring(slot)
	local previous = CreatureService.slotOf(data, uid)
	if previous == key then
		return true
	end
	local occupant = data.slots[key]
	data.slots[key] = uid
	if previous then
		data.slots[previous] = occupant -- échange de places
		S.BaseService.refreshSlot(player, tonumber(previous))
	end
	S.BaseService.refreshSlot(player, slot)
	S.StateService.dirty(player, "slots")
	S.EconomyService.recalculate(player)
	return true, Creatures.ById[data.creatures[uid].id].name .. " est en place !"
end

local function unplace(player, data, uid)
	local slot = CreatureService.slotOf(data, uid)
	if not slot then
		return false, "Cette créature n'est pas placée."
	end
	data.slots[slot] = nil
	S.BaseService.refreshSlot(player, tonumber(slot))
	S.StateService.dirty(player, "slots")
	S.EconomyService.recalculate(player)
	return true
end

local function placeBest(player, data)
	local list = {}
	for uid, item in pairs(data.creatures) do
		table.insert(list, { uid = uid, income = Formulas.creatureIncome(item) })
	end
	if #list == 0 then
		return false, "Tu n'as pas encore de créature."
	end
	table.sort(list, function(a, b)
		if a.income ~= b.income then
			return a.income > b.income
		end
		return a.uid < b.uid
	end)
	local unlocked = Rebirths.slots(data.rebirths)
	local keep = {}
	for i = 1, math.min(unlocked, #list) do
		keep[list[i].uid] = true
	end
	-- On laisse en place celles qui y sont déjà, puis on remplit les trous.
	for i = 1, unlocked do
		local uid = data.slots[tostring(i)]
		if uid and keep[uid] then
			keep[uid] = nil
		elseif uid then
			data.slots[tostring(i)] = nil
		end
	end
	local slot = 1
	for i = 1, math.min(unlocked, #list) do
		local uid = list[i].uid
		if keep[uid] then
			while data.slots[tostring(slot)] do
				slot += 1
			end
			data.slots[tostring(slot)] = uid
		end
	end
	S.BaseService.refreshAll(player)
	S.StateService.dirty(player, "slots")
	S.EconomyService.recalculate(player)
	return true, "Tes meilleures créatures sont en place."
end

local function levelUp(player, data, uid, amount)
	local item = data.creatures[uid]
	if not item then
		return false, "Créature introuvable."
	elseif item.level >= GameConfig.MaxCreatureLevel then
		return false, "Niveau maximum atteint."
	end
	local gained = 0
	for _ = 1, amount do
		if item.level >= GameConfig.MaxCreatureLevel then
			break
		end
		if not S.EconomyService.spend(player, Formulas.levelCost(item)) then
			break
		end
		item.level += 1
		gained += 1
	end
	if gained == 0 then
		return false, S.EconomyService.missing(data, Formulas.levelCost(item))
	end
	S.QuestService.track(player, "levelUps", gained)
	S.StateService.creatureChanged(player, uid)
	S.EconomyService.recalculate(player)
	local slot = CreatureService.slotOf(data, uid)
	if slot then
		S.BaseService.refreshLabel(player, tonumber(slot))
	end
	return true, Creatures.ById[item.id].name .. " passe au niveau " .. item.level .. " !"
end

local function sell(player, data, uids)
	local total, count = 0, 0
	for _, uid in ipairs(uids) do
		local item = data.creatures[uid]
		if not item then
			return false, "Créature introuvable."
		elseif item.locked then
			return false, Creatures.ById[item.id].name .. " est verrouillée."
		end
	end
	if CreatureService.count(data) - #uids < 1 then
		return false, "Garde au moins une créature."
	end
	for _, uid in ipairs(uids) do
		total += Formulas.sellValue(data.creatures[uid])
		CreatureService.take(player, data, uid)
		count += 1
	end
	S.EconomyService.addMoney(player, total)
	S.EconomyService.recalculate(player)
	return true, count .. " créature(s) vendue(s) pour " .. NumberFormat.money(total) .. "."
end

local function setLocked(player, data, uid, locked)
	local item = data.creatures[uid]
	if not item then
		return false, "Créature introuvable."
	end
	item.locked = if locked then true else nil
	S.StateService.creatureChanged(player, uid)
	return true
end

function CreatureService.Init(services)
	S = services
	local Check = S.SecurityService.Check
	local uid = Check.text(40)
	S.SecurityService.handle("PlaceCreature", { rate = 6, burst = 12, args = { uid, Check.integer(0, GameConfig.MaxSlots) } }, place)
	S.SecurityService.handle("UnplaceCreature", { rate = 6, burst = 12, args = { uid } }, unplace)
	S.SecurityService.handle("PlaceBest", { rate = 1, burst = 3 }, placeBest)
	S.SecurityService.handle("LevelUp", { rate = 8, burst = 12, args = { uid, Check.integer(1, 10) } }, levelUp)
	S.SecurityService.handle("SellCreatures", { rate = 2, burst = 4, args = { Check.idList(1, 100) } }, sell)
	S.SecurityService.handle("LockCreature", { rate = 6, burst = 12, args = { uid, Check.boolean } }, setLocked)
	S.StateService.register("slots", function(_, data)
		return data.slots
	end)
end

function CreatureService.PlayerLoaded(player, data)
	if not data.starterGiven then
		data.starterGiven = true
		local uid = CreatureService.give(player, GameConfig.StarterCreature, "Normal", 1)
		if uid then
			data.slots["1"] = uid
		end
	end
end

return CreatureService
