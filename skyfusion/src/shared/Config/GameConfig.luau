-- Réglages généraux du jeu. Tout ce qui est ici peut être modifié sans toucher au code.
return {
	Version = "1.0.0",
	MaxPlayers = 5, -- une base par joueur
	BaseCount = 5,

	-- Économie
	StartMoney = 100,
	StarterCreature = "nuagin",
	CurrencySymbol = "$",
	MaxMoney = 1e60,
	IncomeTick = 1, -- secondes

	-- Réserve du collecteur : bonus qui s'accumule en plus des revenus normaux.
	ReserveRate = 0.25, -- part des revenus ajoutée à la réserve
	ReserveCapSeconds = 900, -- capacité, en secondes de revenus
	OfflineRate = 0.2,
	OfflineCapSeconds = 4 * 3600,

	-- Créatures
	MaxInventory = 250,
	SlotsPerFloor = 6,
	MaxSlots = 18,
	MaxCreatureLevel = 50,
	LevelIncomeBonus = 0.15, -- +15 % par niveau
	LevelPowerBonus = 0.12,
	StoredPowerRate = 0.1, -- une créature rangée donne 10 % de sa force

	-- Sauvegarde
	AutosaveSeconds = 120,
	DataStoreName = "SkyFusion_Players_v1",
	BackupStoreName = "SkyFusion_Backups_v1",

	-- Classements
	LeaderboardUploadSeconds = 120,
	LeaderboardRefreshSeconds = 180,
	LeaderboardSize = 100,

	-- Marché aux créatures
	MarketSeconds = 300,
	MarketSize = 6,

	BaseWalkSpeed = 20,
}
