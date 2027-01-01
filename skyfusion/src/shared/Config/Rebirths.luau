-- Règles des Rebirths et de l'ouverture des emplacements.
local Rebirths = {}

Rebirths.MaxSlotRebirth = 12
Rebirths.KeepMoneyRate = 0.1 -- part de l'argent restant conservée après un Rebirth

function Rebirths.cost(nextRebirth)
	return math.floor(250_000 * 9 ^ (nextRebirth - 1))
end

function Rebirths.powerRequired(nextRebirth)
	return math.floor(1_500 * 7 ^ (nextRebirth - 1))
end

function Rebirths.slots(rebirths)
	return 6 + math.clamp(rebirths, 0, Rebirths.MaxSlotRebirth)
end

-- Largeur et profondeur de la base : elle s'agrandit à chaque Rebirth, jusqu'au douzième.
function Rebirths.baseSize(rebirths)
	local steps = math.clamp(rebirths, 0, Rebirths.MaxSlotRebirth)
	return 54 + steps * 3.5, 46 + steps * 3.5
end

-- Rebirth nécessaire pour ouvrir un emplacement (0 pour les six premiers).
function Rebirths.slotRequirement(slot)
	return math.max(0, slot - 6)
end

function Rebirths.incomeMult(rebirths)
	local first = math.min(rebirths, 12)
	return 1 + 0.5 * first + 0.25 * math.max(0, rebirths - 12)
end

function Rebirths.powerMult(rebirths)
	local first = math.min(rebirths, 12)
	return 1 + 0.4 * first + 0.2 * math.max(0, rebirths - 12)
end

-- Récompense offerte à chaque Rebirth.
Rebirths.Rewards = {
	[1] = { { type = "block", id = "Epic", amount = 2 } },
	[2] = { { type = "block", id = "Legendary", amount = 1 } },
	[3] = { { type = "block", id = "Legendary", amount = 2 }, { type = "boost", kind = "income", mult = 2, seconds = 900 } },
	[4] = { { type = "block", id = "Mythic", amount = 1 } },
	[5] = { { type = "block", id = "Mythic", amount = 2 } },
	[6] = { { type = "block", id = "Divine", amount = 1 } },
	[7] = { { type = "block", id = "Divine", amount = 1 }, { type = "boost", kind = "luck", mult = 1.5, seconds = 900 } },
	[8] = { { type = "block", id = "Divine", amount = 2 } },
	[9] = { { type = "block", id = "Secret", amount = 1 } },
	[10] = { { type = "block", id = "Secret", amount = 1 } },
	[11] = { { type = "block", id = "Secret", amount = 2 } },
	[12] = { { type = "block", id = "OG", amount = 1 } },
}
Rebirths.DefaultReward = { { type = "block", id = "Secret", amount = 2 } }

function Rebirths.reward(rebirth)
	return Rebirths.Rewards[rebirth] or Rebirths.DefaultReward
end

return Rebirths
