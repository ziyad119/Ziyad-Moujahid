-- EventService : événements temporaires automatiques (Config/Events) et ceux lancés par les admins (Config/AdminEvents).
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")
local Config = ReplicatedStorage:WaitForChild("SkyFusion").Config
local Events = require(Config.Events)
local AdminEvents = require(Config.AdminEvents)

local EventService = {}
local S
local current = nil
local live = {} -- [id] = heure de fin
local normalGravity = Workspace.Gravity

function EventService.mult(kind)
	local event = Events.at(os.time())
	local value = event and event[kind] or 1
	local now = os.time()
	for id, expires in pairs(live) do
		if expires > now then
			value *= AdminEvents.ById[id][kind] or 1
		end
	end
	return value
end

-- Renvoie l'état « en direct » (événements admin, boss) à tous les joueurs.
function EventService.broadcast()
	for _, entry in ipairs(S.DataService.loaded()) do
		S.StateService.dirty(entry.player, "live")
	end
end

local function apply()
	Workspace.Gravity = if live.moon then AdminEvents.ById.moon.gravity else normalGravity
	for _, entry in ipairs(S.DataService.loaded()) do
		S.EconomyService.recalculate(entry.player)
		S.WorldService.applyCharacter(entry.player)
	end
	EventService.broadcast()
end

function EventService.start(id, seconds)
	live[id] = os.time() + seconds
	apply()
	S.StateService.notifyAll("ADMIN ABUSE : " .. AdminEvents.ById[id].name .. " !", "event")
end

function EventService.stopAll()
	live = {}
	apply()
end

function EventService.Init(services)
	S = services
	S.StateService.register("live", function()
		local list = {}
		for id, expires in pairs(live) do
			table.insert(list, { id = id, expires = expires })
		end
		return { events = list, boss = S.BossService.view() }
	end)
end

function EventService.Start()
	while true do
		local now = os.time()
		local event, remaining = Events.at(now)
		local id = event and event.id
		if id ~= current then
			current = id
			if event then
				S.StateService.notifyAll(event.name .. " : " .. event.desc .. " pendant " .. math.ceil(remaining / 60) .. " min !", "event")
			end
			for _, entry in ipairs(S.DataService.loaded()) do
				S.EconomyService.recalculate(entry.player)
			end
		end
		local ended = false
		for name, expires in pairs(live) do
			if expires <= now then
				live[name] = nil
				ended = true
			end
		end
		if ended then
			apply()
		end
		task.wait(1)
	end
end

return EventService
