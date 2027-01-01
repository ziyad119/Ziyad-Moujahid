-- EventService : événements temporaires globaux (voir Config/Events).
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Events = require(ReplicatedStorage:WaitForChild("SkyFusion").Config.Events)

local EventService = {}
local S
local current = nil

function EventService.mult(kind)
	local event = Events.at(os.time())
	return event and event[kind] or 1
end

function EventService.Init(services)
	S = services
end

function EventService.Start()
	while true do
		local event, remaining = Events.at(os.time())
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
		task.wait(1)
	end
end

return EventService
