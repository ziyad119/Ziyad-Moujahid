--[[
	SecurityService : unique porte d'entrée des demandes du client.
	- une seule RemoteFunction, avec une liste fermée d'actions
	- limite de fréquence globale et par action
	- vérification du type, du nombre et de la taille de chaque argument
	- une seule transaction à la fois par joueur
	Le client ne transmet que des intentions ("ouvrir ce bloc"), jamais de montants ni de résultats.
]]
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Players = game:GetService("Players")

local SecurityService = {}

local GLOBAL_RATE = 14 -- demandes par seconde
local GLOBAL_BURST = 30
local MAX_VIOLATIONS = 60 -- avant déconnexion

local handlers = {}
local states = {}
local S

-- ===== Validateurs d'arguments =====
local Check = {}
SecurityService.Check = Check

function Check.text(maxLength)
	return function(value)
		return type(value) == "string" and #value > 0 and #value <= maxLength and utf8.len(value) ~= nil
	end
end

function Check.integer(min, max)
	return function(value)
		return type(value) == "number" and value == value and value % 1 == 0 and value >= min and value <= max
	end
end

function Check.boolean(value)
	return type(value) == "boolean"
end

-- Liste d'identifiants uniques (empêche d'envoyer deux fois la même créature).
function Check.idList(min, max)
	return function(value)
		if type(value) ~= "table" then
			return false
		end
		local count = 0
		for key in pairs(value) do
			count += 1
			if count > max or type(key) ~= "number" then
				return false
			end
		end
		if count < min or count ~= #value then
			return false
		end
		local seen = {}
		for _, id in ipairs(value) do
			if type(id) ~= "string" or #id > 40 or seen[id] then
				return false
			end
			seen[id] = true
		end
		return true
	end
end

local function bucket(state, name, rate, burst)
	local now = os.clock()
	local entry = state.buckets[name]
	if not entry then
		entry = { tokens = burst, time = now }
		state.buckets[name] = entry
	end
	entry.tokens = math.min(burst, entry.tokens + (now - entry.time) * rate)
	entry.time = now
	if entry.tokens < 1 then
		return false
	end
	entry.tokens -= 1
	return true
end

local function getState(player)
	local state = states[player]
	if not state then
		state = { buckets = {}, violations = 0, busy = false }
		states[player] = state
	end
	return state
end

local function violation(player, state, weight)
	state.violations += weight
	if state.violations >= MAX_VIOLATIONS and player.Parent then
		player:Kick("Trop de demandes invalides. Reconnecte-toi.")
	end
end

-- Signale une demande interdite (par exemple un joueur qui essaie d'utiliser le panneau admin).
function SecurityService.report(player, weight)
	violation(player, getState(player), weight)
end

-- Limite de fréquence réutilisable pour les actions qui passent par le monde (coffres, cristaux...).
function SecurityService.allow(player, name, rate, burst)
	return bucket(getState(player), name, rate, burst)
end

--[[
	Déclare une action.
	options.args : liste de validateurs ; options.rate / burst : fréquence autorisée
	fn(player, data, ...) renvoie succès, message, résultat
]]
function SecurityService.handle(name, options, fn)
	assert(not handlers[name], "Action déclarée deux fois : " .. name)
	handlers[name] = { args = options.args or {}, rate = options.rate or 4, burst = options.burst or 6, fn = fn }
end

function SecurityService.process(player, name, ...)
	local state = getState(player)
	if not bucket(state, "*", GLOBAL_RATE, GLOBAL_BURST) then
		violation(player, state, 1)
		return { ok = false, message = "Doucement ! Trop de demandes à la fois." }
	end
	local handler = type(name) == "string" and handlers[name]
	if not handler then
		violation(player, state, 10)
		return { ok = false, message = "Action inconnue." }
	end
	if not bucket(state, name, handler.rate, handler.burst) then
		return { ok = false, message = "Attends un instant avant de recommencer." }
	end
	if select("#", ...) > #handler.args then
		violation(player, state, 5)
		return { ok = false, message = "Demande invalide." }
	end
	local args = { ... }
	for i, check in ipairs(handler.args) do
		if not check(args[i]) then
			violation(player, state, 5)
			return { ok = false, message = "Demande invalide." }
		end
	end
	local data = S.DataService.get(player)
	if not data then
		return { ok = false, message = "Tes données chargent encore." }
	end
	if state.busy then
		return { ok = false, message = "Une action est déjà en cours." }
	end
	state.busy = true
	local success, ok, message, result = pcall(handler.fn, player, data, table.unpack(args, 1, #handler.args))
	state.busy = false
	if not success then
		warn("[SKYFUSION] Action " .. name .. " : " .. tostring(ok))
		return { ok = false, message = "Une erreur est survenue. Réessaie." }
	end
	return { ok = ok == true, message = message, result = result }
end

function SecurityService.Init(services)
	S = services
	local remotes = Instance.new("Folder")
	remotes.Name = "SkyFusionRemotes"
	local request = Instance.new("RemoteFunction")
	request.Name = "Request"
	request.Parent = remotes
	for _, name in ipairs({ "State", "Notify", "Effect" }) do
		local event = Instance.new("RemoteEvent")
		event.Name = name
		event.Parent = remotes
	end
	request.OnServerInvoke = SecurityService.process
	remotes.Parent = ReplicatedStorage
	SecurityService.Remotes = remotes
	-- Les violations se résorbent avec le temps (une connexion instable n'est pas une triche).
	task.spawn(function()
		while true do
			task.wait(10)
			for player, state in pairs(states) do
				state.violations = math.max(0, state.violations - 5)
				if player.Parent ~= Players then
					states[player] = nil
				end
			end
		end
	end)
end

function SecurityService.PlayerLeaving(player)
	states[player] = nil
end

return SecurityService
