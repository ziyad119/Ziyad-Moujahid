--[[
	Missions, succès, récompenses de connexion, de temps de jeu et de collection.
	Statistiques suivies : blocksOpened, fusions, levelUps, crystals, machineSeconds, upgrades, earned, mobs, playSeconds, rebirths, chests, placed
	Récompenses : voir RewardService.grant
]]
local Quests = {}

Quests.DailyCount = 3
Quests.WeeklyCount = 3

Quests.Daily = {
	{ id = "d_blocks", stat = "blocksOpened", goal = 15, text = "Ouvrir 15 Lucky Blocks", reward = { { type = "income", seconds = 300, min = 1_000 } } },
	{ id = "d_fusion", stat = "fusions", goal = 3, text = "Faire 3 fusions", reward = { { type = "block", id = "Rare", amount = 2 } } },
	{ id = "d_level", stat = "levelUps", goal = 10, text = "Améliorer des créatures 10 fois", reward = { { type = "income", seconds = 240, min = 800 } } },
	{ id = "d_crystal", stat = "crystals", goal = 20, text = "Récolter 20 cristaux", reward = { { type = "block", id = "Epic", amount = 1 } } },
	{ id = "d_machine", stat = "machineSeconds", goal = 180, text = "T'entraîner 3 minutes", reward = { { type = "boost", kind = "power", mult = 2, seconds = 600 } } },
	{ id = "d_mobs", stat = "mobs", goal = 15, text = "Battre 15 créatures sauvages", reward = { { type = "block", id = "Rare", amount = 2 } } },
	{ id = "d_upgrade", stat = "upgrades", goal = 5, text = "Acheter 5 améliorations", reward = { { type = "income", seconds = 300, min = 1_000 } } },
	{ id = "d_play", stat = "playSeconds", goal = 1_200, text = "Jouer 20 minutes", reward = { { type = "boost", kind = "income", mult = 2, seconds = 600 } } },
}

Quests.Weekly = {
	{ id = "w_blocks", stat = "blocksOpened", goal = 150, text = "Ouvrir 150 Lucky Blocks", reward = { { type = "block", id = "Legendary", amount = 1 } } },
	{ id = "w_fusion", stat = "fusions", goal = 25, text = "Faire 25 fusions", reward = { { type = "block", id = "Legendary", amount = 1 } } },
	{ id = "w_crystal", stat = "crystals", goal = 150, text = "Récolter 150 cristaux", reward = { { type = "income", seconds = 3_600, min = 50_000 } } },
	{ id = "w_rebirth", stat = "rebirths", goal = 1, text = "Faire 1 Rebirth", reward = { { type = "boost", kind = "luck", mult = 1.5, seconds = 1_800 } } },
	{ id = "w_play", stat = "playSeconds", goal = 10_800, text = "Jouer 3 heures", reward = { { type = "block", id = "Epic", amount = 5 } } },
}

-- Succès : plusieurs paliers, récompense à chaque palier.
Quests.Achievements = {
	{ id = "a_blocks", stat = "blocksOpened", name = "Chasseur de blocs", text = "Lucky Blocks ouverts", goals = { 10, 100, 500, 2_500, 10_000 } },
	{ id = "a_fusion", stat = "fusions", name = "Alchimiste", text = "Fusions réalisées", goals = { 5, 50, 250, 1_000 } },
	{ id = "a_earned", stat = "earned", name = "Magnat du ciel", text = "SkyCoins gagnés", goals = { 1e4, 1e6, 1e9, 1e12, 1e15 } },
	{ id = "a_rebirth", stat = "rebirths", name = "Renaissance", text = "Rebirths effectués", goals = { 1, 3, 7, 12, 25 } },
	{ id = "a_crystal", stat = "crystals", name = "Mineur céleste", text = "Cristaux récoltés", goals = { 25, 250, 1_000, 5_000 } },
	{ id = "a_level", stat = "levelUps", name = "Dresseur", text = "Niveaux gagnés par tes créatures", goals = { 20, 200, 1_000 } },
	{ id = "a_mobs", stat = "mobs", name = "Chasseur", text = "Créatures sauvages battues", goals = { 10, 100, 1_000, 5_000 } },
	{ id = "a_play", stat = "playSeconds", name = "Habitant des nuages", text = "Temps de jeu (secondes)", goals = { 3_600, 18_000, 86_400, 360_000 } },
}
Quests.AchievementRewards = {
	{ { type = "income", seconds = 300, min = 500 } },
	{ { type = "block", id = "Epic", amount = 2 } },
	{ { type = "block", id = "Legendary", amount = 2 } },
	{ { type = "block", id = "Mythic", amount = 1 } },
	{ { type = "block", id = "Divine", amount = 1 } },
}

Quests.Login = {
	{ { type = "income", seconds = 120, min = 500 } },
	{ { type = "block", id = "Rare", amount = 2 } },
	{ { type = "boost", kind = "income", mult = 2, seconds = 900 } },
	{ { type = "block", id = "Epic", amount = 2 } },
	{ { type = "income", seconds = 900, min = 5_000 } },
	{ { type = "boost", kind = "luck", mult = 1.5, seconds = 900 } },
	{ { type = "block", id = "Legendary", amount = 2 } },
}

Quests.Playtime = {
	{ seconds = 300, reward = { { type = "income", seconds = 120, min = 400 } } },
	{ seconds = 900, reward = { { type = "block", id = "Rare", amount = 1 } } },
	{ seconds = 1_800, reward = { { type = "boost", kind = "power", mult = 2, seconds = 600 } } },
	{ seconds = 3_000, reward = { { type = "block", id = "Epic", amount = 2 } } },
	{ seconds = 4_500, reward = { { type = "income", seconds = 1_200, min = 20_000 } } },
	{ seconds = 7_200, reward = { { type = "block", id = "Legendary", amount = 1 } } },
}

-- Collection complète d'une rareté : récompense + bonus permanent de revenus.
Quests.CollectionBonusPercent = 5
Quests.CollectionRewards = {
	Common = { { type = "block", id = "Epic", amount = 1 } },
	Rare = { { type = "block", id = "Epic", amount = 3 } },
	Epic = { { type = "block", id = "Legendary", amount = 2 } },
	Legendary = { { type = "block", id = "Mythic", amount = 2 } },
	Mythic = { { type = "block", id = "Divine", amount = 2 } },
	Divine = { { type = "block", id = "Secret", amount = 2 } },
	Secret = { { type = "block", id = "OG", amount = 1 } },
	OG = { { type = "creature", id = "fusion_supreme", variant = "Golden" } },
}

return Quests
