-- RewardService : distribue les récompenses décrites dans les configurations.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local RewardText = require(Shared.Util.RewardText)

local RewardService = {}
local S

local function addBoost(player, data, reward)
	local now = os.time()
	local boost = data.boosts[reward.kind]
	if boost and boost.expires > now then
		-- Un bonus identique s'ajoute en durée ; un bonus plus fort remplace le multiplicateur.
		if reward.mult >= boost.mult then
			boost.expires = if reward.mult == boost.mult then boost.expires + reward.seconds else now + reward.seconds
			boost.mult = reward.mult
		else
			boost.expires += math.floor(reward.seconds / 2)
		end
	else
		data.boosts[reward.kind] = { mult = reward.mult, expires = now + reward.seconds }
	end
	S.EconomyService.recalculate(player)
end

-- Renvoie le texte de ce qui a été gagné.
function RewardService.grant(player, rewards)
	local data = S.DataService.get(player)
	local income = S.EconomyService.values(player).income
	local text = RewardText.list(rewards, income)
	for _, reward in ipairs(rewards) do
		if reward.type == "money" then
			S.EconomyService.addMoney(player, reward.amount)
		elseif reward.type == "income" then
			S.EconomyService.addMoney(player, math.max(reward.min or 0, income * reward.seconds))
		elseif reward.type == "block" then
			data.blocks[reward.id] = (data.blocks[reward.id] or 0) + reward.amount
			S.StateService.dirty(player, "blocks")
		elseif reward.type == "boost" then
			addBoost(player, data, reward)
		elseif reward.type == "creature" then
			S.CreatureService.give(player, reward.id, reward.variant or "Normal", 1)
		else
			error("Type de récompense inconnu : " .. tostring(reward.type))
		end
	end
	return text
end

function RewardService.Init(services)
	S = services
	S.StateService.register("blocks", function(_, data)
		return data.blocks
	end)
end

return RewardService
