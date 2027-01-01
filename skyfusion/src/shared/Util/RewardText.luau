-- Texte court d'une récompense, pour les interfaces.
local Config = script.Parent.Parent.Config
local Creatures = require(Config.Creatures)
local LuckyBlocks = require(Config.LuckyBlocks)
local NumberFormat = require(script.Parent.NumberFormat)

local RewardText = {}

local boostNames = { income = "Revenus", power = "Entraînement", luck = "Chance" }

function RewardText.one(reward, incomePerSecond)
	if reward.type == "money" then
		return NumberFormat.money(reward.amount)
	elseif reward.type == "income" then
		return NumberFormat.money(math.max(reward.min or 0, (incomePerSecond or 0) * reward.seconds))
	elseif reward.type == "block" then
		return string.format("%d x %s", reward.amount, LuckyBlocks.ById[reward.id].name)
	elseif reward.type == "boost" then
		return string.format("%s x%s (%d min)", boostNames[reward.kind], tostring(reward.mult):gsub("%.", ","), reward.seconds / 60)
	elseif reward.type == "creature" then
		local variant = if reward.variant and reward.variant ~= "Normal" then " " .. reward.variant else ""
		return Creatures.ById[reward.id].name .. variant
	end
	return "?"
end

function RewardText.list(rewards, incomePerSecond)
	local parts = {}
	for _, reward in ipairs(rewards) do
		table.insert(parts, RewardText.one(reward, incomePerSecond))
	end
	return table.concat(parts, " + ")
end

return RewardText
