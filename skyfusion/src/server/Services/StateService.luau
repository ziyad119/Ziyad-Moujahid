--[[
	StateService : envoie au client une copie en lecture seule de son état.
	Chaque service déclare une section ; seules les sections modifiées sont renvoyées, regroupées toutes les 0,15 s.
]]
local StateService = {}

local sections = {}
local dirty = {}
local creatureChanges = {}
local ready = {}
local S
local remotes

function StateService.register(name, builder)
	sections[name] = builder
end

function StateService.dirty(player, name)
	local list = dirty[player]
	if not list then
		list = {}
		dirty[player] = list
	end
	list[name] = true
end

-- Les créatures sont envoyées une par une pour ne pas renvoyer tout l'inventaire.
function StateService.creatureChanged(player, uid)
	local list = creatureChanges[player]
	if not list then
		list = {}
		creatureChanges[player] = list
	end
	list[uid] = true
end

function StateService.notify(player, text, kind)
	remotes.Notify:FireClient(player, text, kind or "info")
end

function StateService.notifyAll(text, kind)
	remotes.Notify:FireAllClients(text, kind or "info")
end

function StateService.effect(player, name, payload)
	remotes.Effect:FireClient(player, name, payload)
end

function StateService.effectAll(name, payload)
	remotes.Effect:FireAllClients(name, payload)
end

function StateService.snapshot(player, data)
	local state = { creatures = { full = true, set = data.creatures } }
	for name, builder in pairs(sections) do
		state[name] = builder(player, data)
	end
	return state
end

function StateService.flush(player)
	local data = S.DataService.get(player)
	if not ready[player] or not data then
		return
	end
	local list, changes = dirty[player], creatureChanges[player]
	dirty[player], creatureChanges[player] = nil, nil
	if not list and not changes then
		return
	end
	local patch = {}
	for name in pairs(list or {}) do
		patch[name] = sections[name](player, data)
	end
	if changes then
		local set, removed = {}, {}
		for uid in pairs(changes) do
			if data.creatures[uid] then
				set[uid] = data.creatures[uid]
			else
				table.insert(removed, uid)
			end
		end
		patch.creatures = { set = set, removed = removed }
	end
	remotes.State:FireClient(player, patch)
end

function StateService.playerReady(player)
	ready[player] = true
	local data = S.DataService.get(player)
	dirty[player], creatureChanges[player] = nil, nil
	if data then
		remotes.State:FireClient(player, StateService.snapshot(player, data))
	end
end

function StateService.Init(services)
	S = services
	remotes = S.SecurityService.Remotes
	-- Le client demande un état complet quand son interface est prête.
	S.SecurityService.handle("GetState", { rate = 0.5, burst = 3 }, function(player, data)
		if not ready[player] then
			return false, "Chargement en cours."
		end
		return true, nil, StateService.snapshot(player, data)
	end)
	S.SecurityService.handle("SetSetting", { rate = 4, burst = 8, args = { S.SecurityService.Check.text(20), S.SecurityService.Check.boolean } }, function(player, data, name, value)
		if data.settings[name] == nil then
			return false, "Réglage inconnu."
		end
		data.settings[name] = value
		StateService.dirty(player, "settings")
		return true
	end)
	StateService.register("settings", function(_, data)
		return data.settings
	end)
end

function StateService.Start()
	while true do
		task.wait(0.15)
		for player in pairs(ready) do
			StateService.flush(player)
		end
	end
end

function StateService.PlayerLeaving(player)
	ready[player], dirty[player], creatureChanges[player] = nil, nil, nil
end

return StateService
