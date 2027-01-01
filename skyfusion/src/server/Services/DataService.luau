--[[
	DataService : sauvegarde des joueurs.
	- UpdateAsync partout, avec plusieurs tentatives espacées
	- verrou de session : un profil n'est chargé que par un seul serveur (protection contre la duplication)
	- autosauvegarde, sauvegarde au départ et à l'arrêt du serveur, copie de secours quotidienne
	- si le chargement échoue, le joueur est déconnecté : ses données ne sont jamais écrasées par un profil vide
]]
local DataStoreService = game:GetService("DataStoreService")
local RunService = game:GetService("RunService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = ReplicatedStorage:WaitForChild("SkyFusion").Config
local GameConfig = require(Config.GameConfig)
local Creatures = require(Config.Creatures)
local Variants = require(Config.Variants)

local DataService = {}
DataService.RetryDelay = 1.5 -- secondes, doublé à chaque tentative
DataService.LockRetryDelay = 6

local DATA_VERSION = 1
local LOCK_TIMEOUT = 360 -- un verrou plus vieux vient d'un serveur arrêté brutalement
local MAX_ATTEMPTS = 5

local profiles = {}
local mainStore, backupStore
local memoryMode = false
local memory = {}
local jobId = game.JobId ~= "" and game.JobId or "studio-" .. tostring(os.time())

local function template()
	return {
		version = DATA_VERSION,
		money = GameConfig.StartMoney,
		trainPower = 0,
		rebirths = 0,
		reserve = 0,
		creatures = {}, -- [uid] = { id, variant, level, locked }
		slots = {}, -- ["1".."18"] = uid
		blocks = {}, -- Lucky Blocks offerts
		upgrades = {},
		items = {},
		equipment = {},
		decor = { theme = "sky" },
		decorOwned = {},
		themes = { sky = true },
		codes = {},
		codesDay = { day = 0, count = 0 },
		recipes = {},
		stats = { blocksOpened = 0, fusions = 0, levelUps = 0, crystals = 0, machineSeconds = 0, upgrades = 0, earned = 0, playSeconds = 0, rebirths = 0, chests = 0 },
		quests = { day = 0, week = 0, daily = {}, weekly = {} },
		achievements = {},
		login = { lastDay = 0, streak = 0, claimedDay = 0 },
		playtime = { day = 0, seconds = 0, claimed = {} },
		index = {},
		indexClaimed = {},
		boosts = {},
		chests = {},
		fusionReadyAt = 0,
		starterGiven = false,
		lastSeen = 0,
		settings = { music = true, sounds = true, effects = true, lowGraphics = false, hideOthers = false },
	}
end

-- Ajoute les champs manquants sans toucher aux valeurs existantes.
local function reconcile(data, model)
	for key, value in pairs(model) do
		if type(data[key]) ~= type(value) then
			data[key] = if type(value) == "table" then table.clone(value) else value
		elseif type(value) == "table" then
			reconcile(data[key], value)
		end
	end
end

local function finite(value, default)
	if type(value) ~= "number" or value ~= value or value < 0 then
		return default
	end
	return math.min(value, GameConfig.MaxMoney)
end

-- Répare un profil : nombres invalides, créatures inconnues, emplacements en double.
local function sanitize(data)
	data.money = finite(data.money, 0)
	data.trainPower = finite(data.trainPower, 0)
	data.reserve = finite(data.reserve, 0)
	data.rebirths = math.floor(finite(data.rebirths, 0))
	for uid, item in pairs(data.creatures) do
		if type(item) ~= "table" or not Creatures.ById[item.id] then
			data.creatures[uid] = nil
		else
			item.variant = if Variants.ById[item.variant] then item.variant else "Normal"
			item.level = math.clamp(math.floor(finite(item.level, 1)), 1, GameConfig.MaxCreatureLevel)
		end
	end
	local used = {}
	for slot, uid in pairs(data.slots) do
		if not data.creatures[uid] or used[uid] or not tonumber(slot) then
			data.slots[slot] = nil
		else
			used[uid] = true
		end
	end
end

local function retry(label, attempts, fn)
	local delaySeconds = DataService.RetryDelay
	for attempt = 1, attempts do
		local ok, result = pcall(fn)
		if ok then
			return true, result
		end
		warn(string.format("[SKYFUSION] %s, tentative %d/%d : %s", label, attempt, attempts, tostring(result)))
		if attempt < attempts then
			task.wait(delaySeconds)
			delaySeconds *= 2
		end
	end
	return false
end

local function copy(value)
	if type(value) ~= "table" then
		return value
	end
	local result = {}
	for key, item in pairs(value) do
		result[key] = copy(item)
	end
	return result
end

local function keyFor(player)
	return "player_" .. player.UserId
end

-- Renvoie "ok", "locked" ou "error", puis les données.
local function acquire(player)
	local key = keyFor(player)
	if memoryMode then
		return "ok", copy(memory[key]) or template()
	end
	local locked = false
	local loaded
	local ok = retry("Chargement de " .. key, MAX_ATTEMPTS, function()
		locked = false
		loaded = nil
		mainStore:UpdateAsync(key, function(saved)
			saved = saved or { data = template() }
			local session = saved.session
			if session and session.job ~= jobId and os.time() - session.time < LOCK_TIMEOUT then
				locked = true
				return nil -- n'écrit rien
			end
			saved.session = { job = jobId, time = os.time() }
			loaded = saved.data
			return saved
		end)
	end)
	if not ok then
		return "error"
	elseif locked then
		return "locked"
	end
	return "ok", loaded
end

function DataService.load(player)
	local status, data
	for attempt = 1, 8 do
		status, data = acquire(player)
		if status ~= "locked" or player.Parent ~= Players then
			break
		end
		-- L'ancien serveur finit de sauvegarder.
		if attempt < 8 then
			task.wait(DataService.LockRetryDelay)
		end
	end
	if status ~= "ok" then
		if status == "locked" then
			player:Kick("Ta partie est encore ouverte sur un autre serveur. Réessaie dans quelques minutes.")
		else
			player:Kick("Impossible de charger ta sauvegarde. Rien n'est perdu : reconnecte-toi dans un instant.")
		end
		return nil
	end
	if type(data) ~= "table" then
		-- Profil illisible : on tente la copie de secours.
		local found, backup = retry("Copie de secours", 3, function()
			return backupStore:GetAsync(keyFor(player))
		end)
		if not found then
			player:Kick("Impossible de charger ta sauvegarde. Reconnecte-toi dans un instant.")
			return nil
		end
		data = if type(backup) == "table" then backup else template()
	end
	reconcile(data, template())
	sanitize(data)
	data.version = DATA_VERSION
	profiles[player] = { data = data, saving = false }
	if player.Parent ~= Players then
		DataService.release(player) -- parti pendant le chargement : on libère le verrou
		return nil
	end
	return data
end

function DataService.get(player)
	local profile = profiles[player]
	return profile and profile.data
end

-- Liste stable des joueurs chargés.
function DataService.loaded()
	local list = {}
	for player, profile in pairs(profiles) do
		table.insert(list, { player = player, data = profile.data })
	end
	return list
end

function DataService.save(player, releasing)
	local profile = profiles[player]
	if not profile then
		return false
	end
	while profile.saving do
		task.wait(0.1)
	end
	profile.saving = true
	profile.data.lastSeen = os.time()
	local today = math.floor(os.time() / 86400)
	local backup = releasing and profile.data.backupDay ~= today
	if backup then
		profile.data.backupDay = today
	end
	local snapshot = copy(profile.data)
	local key = keyFor(player)
	if memoryMode then
		memory[key] = snapshot
		profile.saving = false
		return true
	end
	local lost = false
	local ok = retry("Sauvegarde de " .. key, MAX_ATTEMPTS, function()
		mainStore:UpdateAsync(key, function(saved)
			if saved and saved.session and saved.session.job ~= jobId then
				lost = true -- un autre serveur possède le profil : on n'écrase rien
				return nil
			end
			return { data = snapshot, session = if releasing then nil else { job = jobId, time = os.time() } }
		end)
	end)
	profile.saving = false
	if lost then
		warn("[SKYFUSION] Verrou perdu pour " .. key)
		if not releasing then
			player:Kick("Ta partie a été ouverte sur un autre serveur.")
		end
		return false
	end
	if ok and backup then
		pcall(function()
			backupStore:SetAsync(key, snapshot)
		end)
	end
	return ok
end

function DataService.release(player)
	if profiles[player] then
		DataService.save(player, true)
		profiles[player] = nil
	end
end

function DataService.releaseAll()
	local pending = 0
	for player in pairs(profiles) do
		pending += 1
		task.spawn(function()
			DataService.release(player)
			pending -= 1
		end)
	end
	local deadline = os.clock() + 25
	while pending > 0 and os.clock() < deadline do
		task.wait(0.1)
	end
end

function DataService.Init()
	local ok, err = pcall(function()
		mainStore = DataStoreService:GetDataStore(GameConfig.DataStoreName)
		backupStore = DataStoreService:GetDataStore(GameConfig.BackupStoreName)
		if RunService:IsStudio() then
			mainStore:GetAsync("studio_check") -- échoue si l'accès API est désactivé
		end
	end)
	if not ok then
		if RunService:IsStudio() then
			memoryMode = true
			warn("[SKYFUSION] Sauvegarde désactivée dans Studio (active « Enable Studio Access to API Services » dans Game Settings > Security). Détail : " .. tostring(err))
		else
			warn("[SKYFUSION] DataStore indisponible : " .. tostring(err))
		end
	end
	DataService.MemoryMode = memoryMode
end

function DataService.Start()
	while true do
		task.wait(GameConfig.AutosaveSeconds)
		for _, entry in ipairs(DataService.loaded()) do
			task.spawn(DataService.save, entry.player, false)
			task.wait(2) -- étale les requêtes
		end
	end
end

return DataService
