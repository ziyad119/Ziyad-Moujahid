-- RebirthService : renaissance, nouvelles places et multiplicateurs permanents.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local Rebirths = require(Shared.Config.Rebirths)
local NumberFormat = require(Shared.Util.NumberFormat)

local RebirthService = {}
local S

local function rebirth(player, data, expected)
	-- Le client envoie le numéro du Rebirth affiché : un double clic ne peut pas en déclencher deux.
	local target = data.rebirths + 1
	if expected ~= target then
		return false, "Ce Rebirth a déjà été effectué."
	end
	local cost = Rebirths.cost(target)
	local needed = Rebirths.powerRequired(target)
	local power = S.EconomyService.values(player).power
	if power < needed then
		return false, "Il te faut " .. NumberFormat.short(needed) .. " de force."
	elseif not S.EconomyService.spend(player, cost) then
		return false, S.EconomyService.missing(data, cost)
	end
	local floorsBefore = Rebirths.floors(data.rebirths)
	data.money = math.floor(data.money * Rebirths.KeepMoneyRate)
	data.rebirths = target
	S.QuestService.track(player, "rebirths", 1)
	S.BaseService.updateFloors(player, true)
	S.EconomyService.recalculate(player)
	local text = S.RewardService.grant(player, Rebirths.reward(target))
	S.StateService.effect(player, "Rebirth", { rebirth = target, newFloor = Rebirths.floors(target) > floorsBefore, reward = text })
	S.StateService.notifyAll(player.DisplayName .. " atteint le Rebirth " .. target .. " !", "event")
	return true, "Rebirth " .. target .. " ! Récompense : " .. text
end

-- Change directement le nombre de Rebirths (panneau admin) : les places fermées se vident.
function RebirthService.set(player, amount)
	local data = S.DataService.get(player)
	data.rebirths = amount
	for slot in pairs(data.slots) do
		if tonumber(slot) > Rebirths.slots(amount) then
			data.slots[slot] = nil
		end
	end
	S.BaseService.updateFloors(player, true)
	S.BaseService.refreshAll(player)
	S.StateService.dirty(player, "slots")
	S.EconomyService.recalculate(player)
end

function RebirthService.Init(services)
	S = services
	S.SecurityService.handle("Rebirth", { rate = 0.5, burst = 1, args = { S.SecurityService.Check.integer(1, 100000) } }, rebirth)
end

return RebirthService
