--[[
	AdminService : toutes les commandes du panneau admin.
	Le client demande, mais c'est toujours le serveur qui vérifie que le joueur est admin. Chaque commande est notée dans le journal.
]]
local MessagingService = game:GetService("MessagingService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local TextService = game:GetService("TextService")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local AdminEvents = require(Shared.Config.AdminEvents)
local Creatures = require(Shared.Config.Creatures)
local GameConfig = require(Shared.Config.GameConfig)
local LuckyBlocks = require(Shared.Config.LuckyBlocks)
local PromoCodes = require(Shared.Config.PromoCodes)
local Variants = require(Shared.Config.Variants)
local NumberFormat = require(Shared.Util.NumberFormat)
local Admins = require(script.Parent.Parent.ServerConfig.Admins)

local AdminService = {}
local S
local TOPIC = "SkyFusionAdmin"
local MAX_REBIRTH = 200
local journal = {}
local cache = {}
local frozen = {}

local function check(player)
	if table.find(Admins, player.UserId) then
		return true
	elseif game.CreatorId <= 0 then
		return RunService:IsStudio() -- jeu pas encore publié : on est forcément dans Studio
	elseif game.CreatorType == Enum.CreatorType.Group then
		local ok, rank = pcall(player.GetRankInGroup, player, game.CreatorId)
		return ok and rank == 255
	end
	return player.UserId == game.CreatorId
end

function AdminService.isAdmin(player)
	if cache[player] == nil then
		cache[player] = check(player)
	end
	return cache[player]
end

local function log(player, text)
	table.insert(journal, 1, { time = os.time(), who = player.DisplayName, text = text })
	journal[61] = nil
end

-- ===== Lecture des demandes =====
local function integer(value, min, max)
	return if type(value) == "number" and value == value and value % 1 == 0 and value >= min and value <= max then value else nil
end

-- Joueur visé (UserId), ou tous les joueurs du serveur si target = 0.
local function targets(payload)
	local list = {}
	for _, entry in ipairs(S.DataService.loaded()) do
		if payload.target == 0 or entry.player.UserId == payload.target then
			table.insert(list, entry.player)
		end
	end
	return list, if payload.target == 0 then "tout le monde" else list[1] and list[1].DisplayName
end

local function rootOf(player)
	return player.Character and player.Character:FindFirstChild("HumanoidRootPart")
end

-- ===== Actions sur tous les serveurs =====
local remote = {}

function remote.event(payload)
	S.EventService.start(payload.id, payload.seconds)
end

function remote.stop()
	S.EventService.stopAll()
end

function remote.instant(payload)
	if payload.id == "boss" then
		S.BossService.spawn()
	elseif payload.id == "invasion" then
		S.StateService.notifyAll("ADMIN ABUSE : invasion de brainrots sur la place !", "event")
		for _ = 1, 12 do
			local found = S.LuckService.rollBlock(LuckyBlocks.ById.Epic, 2)
			S.WildService.spawn(found.id, found.variant)
		end
	elseif payload.id == "blocks" then
		S.StateService.notifyAll("ADMIN ABUSE : pluie de Lucky Blocks !", "event")
		for _, entry in ipairs(S.DataService.loaded()) do
			S.RewardService.grant(entry.player, { { type = "block", id = "Rare", amount = 3 }, { type = "block", id = "Epic", amount = 1 } })
		end
	end
end

function remote.say(payload)
	S.StateService.effectAll("Announce", { text = payload.text, from = payload.from })
end

local function everywhere(everyServer, action, payload)
	remote[action](payload)
	if not everyServer then
		return ""
	end
	local ok = pcall(function()
		MessagingService:PublishAsync(TOPIC, { job = game.JobId, action = action, payload = payload })
	end)
	return if ok then " sur tous les serveurs" else " (ce serveur seulement : les autres ne répondent pas)"
end

-- ===== Commandes =====
local commands = {}

function commands.info()
	local list = {}
	for _, entry in ipairs(S.DataService.loaded()) do
		local values = S.EconomyService.values(entry.player)
		table.insert(list, {
			id = entry.player.UserId, name = entry.player.DisplayName, user = entry.player.Name, money = entry.data.money, income = values.income,
			power = values.power, rebirths = entry.data.rebirths, creatures = S.CreatureService.count(entry.data), frozen = frozen[entry.player] == true,
			admin = AdminService.isAdmin(entry.player),
		})
	end
	return true, nil, { players = list, wild = S.WildService.count(), journal = journal, codes = S.CodeService.ready(), temporary = S.CodeService.temporary }
end

function commands.give(admin, payload)
	local def = Creatures.ById[payload.id]
	local amount, level = integer(payload.amount, 1, 20), integer(payload.level, 1, GameConfig.MaxCreatureLevel)
	local list, name = targets(payload)
	if not def or not Variants.ById[payload.variant] or not amount or not level or #list == 0 then
		return false, "Choisis un joueur et un brainrot."
	end
	for _, player in ipairs(list) do
		for _ = 1, amount do
			S.CreatureService.give(player, def.id, payload.variant, level)
		end
		S.StateService.notify(player, "Un admin t'offre " .. amount .. " x " .. def.name .. " !", "reward")
	end
	log(admin, "donne " .. amount .. " x " .. def.name .. " (" .. payload.variant .. ", niv. " .. level .. ") à " .. name)
	return true, def.name .. " donné à " .. name .. "."
end

function commands.wild(admin, payload)
	local def = Creatures.ById[payload.id]
	local amount = integer(payload.amount, 1, 20)
	if not def or not Variants.ById[payload.variant] or not amount then
		return false, "Choisis un brainrot."
	end
	local done = 0
	for _ = 1, amount do
		done += if S.WildService.spawn(def.id, payload.variant) then 1 else 0
	end
	if done == 0 then
		return false, "Il y a déjà 30 brainrots sur la place."
	end
	S.StateService.notifyAll(def.name .. " vient d'apparaître sur la place !", "event")
	log(admin, "fait apparaître " .. done .. " x " .. def.name .. " (" .. payload.variant .. ")")
	return true, done .. " x " .. def.name .. " sur la place."
end

function commands.money(admin, payload)
	local list, name = targets(payload)
	local amount = payload.amount
	if #list == 0 or type(amount) ~= "number" or amount ~= amount or amount < 0 or amount > GameConfig.MaxMoney then
		return false, "Montant ou joueur invalide."
	end
	for _, player in ipairs(list) do
		if payload.set == true then
			S.DataService.get(player).money = math.floor(amount)
			S.StateService.dirty(player, "stats")
		else
			S.EconomyService.addMoney(player, math.floor(amount))
			S.StateService.notify(player, "Un admin t'offre " .. NumberFormat.money(amount) .. " !", "reward")
		end
	end
	local text = (if payload.set == true then "met l'argent à " else "donne ") .. NumberFormat.money(amount)
	log(admin, text .. " : " .. name)
	return true, NumberFormat.money(amount) .. " pour " .. name .. "."
end

function commands.blocks(admin, payload)
	local list, name = targets(payload)
	local amount = integer(payload.amount, 1, 100)
	if #list == 0 or not LuckyBlocks.ById[payload.id] or not amount then
		return false, "Bloc ou joueur invalide."
	end
	for _, player in ipairs(list) do
		S.RewardService.grant(player, { { type = "block", id = payload.id, amount = amount } })
		S.StateService.notify(player, "Un admin t'offre " .. amount .. " x " .. LuckyBlocks.ById[payload.id].name .. " !", "reward")
	end
	log(admin, "donne " .. amount .. " blocs " .. payload.id .. " à " .. name)
	return true, amount .. " blocs donnés à " .. name .. "."
end

function commands.rebirths(admin, payload)
	local list, name = targets(payload)
	local amount = integer(payload.amount, 0, MAX_REBIRTH)
	if #list == 0 or not amount then
		return false, "Rebirths : de 0 à " .. MAX_REBIRTH .. "."
	end
	for _, player in ipairs(list) do
		S.RebirthService.set(player, amount)
	end
	log(admin, "met les Rebirths à " .. amount .. " : " .. name)
	return true, name .. " : Rebirth " .. amount .. "."
end

function commands.boost(admin, payload)
	local list, name = targets(payload)
	local minutes = integer(payload.minutes, 1, 120)
	if #list == 0 or not minutes or not table.find({ "income", "power", "luck" }, payload.kind) then
		return false, "Bonus ou joueur invalide."
	end
	for _, player in ipairs(list) do
		S.RewardService.grant(player, { { type = "boost", kind = payload.kind, mult = 2, seconds = minutes * 60 } })
		S.StateService.notify(player, "Un admin t'offre un bonus x2 !", "reward")
	end
	log(admin, "donne un bonus " .. payload.kind .. " de " .. minutes .. " min à " .. name)
	return true, "Bonus x2 donné à " .. name .. "."
end

function commands.move(admin, payload)
	local list, name = targets(payload)
	local own = rootOf(admin)
	if #list == 0 or not own then
		return false, "Joueur introuvable."
	end
	if payload.bring == true then
		for i, player in ipairs(list) do
			if player ~= admin and player.Character and rootOf(player) then
				player.Character:PivotTo(own.CFrame * CFrame.new((i - 1) * 4 - 4, 0, -7))
			end
		end
		log(admin, "fait venir " .. name)
		return true, name .. " est près de toi."
	end
	local root = payload.target ~= 0 and rootOf(list[1])
	if not root then
		return false, "Choisis un seul joueur."
	end
	admin.Character:PivotTo(root.CFrame * CFrame.new(4, 0, 4))
	return true, "Te voilà près de " .. name .. "."
end

function commands.freeze(admin, payload)
	local list, name = targets(payload)
	local state = nil
	for _, player in ipairs(list) do
		if not AdminService.isAdmin(player) and rootOf(player) then
			state = if state == nil then not frozen[player] else state
			frozen[player] = if state then true else nil
			rootOf(player).Anchored = state
		end
	end
	if state == nil then
		return false, "Impossible sur un admin."
	end
	log(admin, (if state then "gèle " else "libère ") .. name)
	return true, name .. (if state then " ne peut plus bouger." else " peut bouger.")
end

-- Exclure ou bannir : un seul joueur à la fois, jamais un admin.
local function removable(payload)
	local list, name = targets(payload)
	if payload.target == 0 or not list[1] or AdminService.isAdmin(list[1]) then
		return nil
	end
	return list[1], name
end

function commands.kick(admin, payload)
	local player, name = removable(payload)
	if not player then
		return false, "Choisis un joueur qui n'est pas admin."
	end
	log(admin, "exclut " .. name)
	player:Kick("Un admin t'a exclu de ce serveur.")
	return true, name .. " est exclu."
end

function commands.ban(admin, payload)
	local player, name = removable(payload)
	local days = integer(payload.days, 0, 365)
	if not player or not days then
		return false, "Choisis un joueur qui n'est pas admin."
	end
	local ok = pcall(function()
		Players:BanAsync({
			UserIds = { player.UserId }, ApplyToUniverse = true, Duration = if days == 0 then -1 else days * 86400,
			DisplayReason = "Tu as été banni de SKYFUSION par un admin.", PrivateReason = "Panneau admin : " .. admin.Name,
		})
	end)
	if not ok then
		return false, "Le bannissement marche seulement dans le jeu publié."
	end
	log(admin, "bannit " .. name .. " (" .. player.UserId .. ") " .. (if days == 0 then "pour toujours" else days .. " jour(s)"))
	return true, name .. " est banni."
end

function commands.unban(admin, payload)
	local id = integer(payload.id, 1, 1e15)
	local ok = id and pcall(function()
		Players:UnbanAsync({ UserIds = { id }, ApplyToUniverse = true })
	end)
	if not ok then
		return false, "Écris un UserId valide (jeu publié seulement)."
	end
	log(admin, "débannit " .. id)
	return true, "Joueur " .. id .. " débanni."
end

function commands.event(admin, payload)
	local event, minutes = AdminEvents.ById[payload.id], integer(payload.minutes, 1, 60)
	if not event or not minutes then
		return false, "Événement inconnu."
	end
	local instant = table.find(AdminEvents.Instant, event) ~= nil
	local where = everywhere(payload.all == true, if instant then "instant" else "event", { id = event.id, seconds = minutes * 60 })
	log(admin, "lance " .. event.name .. (if instant then "" else " " .. minutes .. " min") .. where)
	return true, event.name .. " lancé" .. where .. "."
end

function commands.stop(admin, payload)
	local where = everywhere(payload.all == true, "stop", {})
	log(admin, "arrête les événements" .. where)
	return true, "Événements arrêtés" .. where .. "."
end

function commands.say(admin, payload)
	local text = payload.text
	if type(text) ~= "string" or #text < 1 or #text > 200 or not utf8.len(text) then
		return false, "Écris un message de 200 lettres au maximum."
	end
	-- Roblox oblige à filtrer tout texte écrit par un joueur avant de le montrer aux autres.
	local ok, filtered = pcall(function()
		return TextService:FilterStringAsync(text, admin.UserId):GetNonChatStringForBroadcastAsync()
	end)
	if not ok then
		return false, "Roblox n'a pas pu vérifier le message. Réessaie."
	end
	local where = everywhere(payload.all == true, "say", { text = filtered, from = admin.DisplayName })
	log(admin, "annonce : " .. filtered)
	return true, "Annonce envoyée" .. where .. "."
end

function commands.codes(_, payload)
	local entry = PromoCodes.ById[payload.rarity]
	local page = entry and integer(payload.page, 1, math.ceil(entry.count / 8))
	if not page then
		return false, "Cette page n'existe pas."
	elseif not S.CodeService.ready() then
		return false, "Les codes se préparent, réessaie dans un instant."
	end
	local list = {}
	for i = 0, 7 do
		local offset = (page - 1) * 8 + i
		if offset < entry.count then
			table.insert(list, { number = entry.first + offset + 1, code = S.CodeService.code(entry.first + offset) })
		end
	end
	return true, nil, { codes = list, page = page, pages = math.ceil(entry.count / 8) }
end

-- ===== Liaison =====
function AdminService.Init(services)
	S = services
	local function payloadCheck(value)
		return type(value) == "table"
	end
	S.SecurityService.handle("Admin", { rate = 8, burst = 12, args = { S.SecurityService.Check.text(20), payloadCheck } }, function(player, _, command, payload)
		if not AdminService.isAdmin(player) then
			S.SecurityService.report(player, 20)
			return false, "Réservé aux admins."
		end
		if not commands[command] then
			return false, "Commande inconnue."
		end
		return commands[command](player, payload)
	end)
	S.StateService.register("admin", function(player)
		return AdminService.isAdmin(player)
	end)
end

function AdminService.Start()
	pcall(function()
		MessagingService:SubscribeAsync(TOPIC, function(message)
			local data = message.Data
			if data.job ~= game.JobId and remote[data.action] then
				remote[data.action](data.payload)
			end
		end)
	end)
end

function AdminService.PlayerLeaving(player)
	cache[player], frozen[player] = nil, nil
end

return AdminService
