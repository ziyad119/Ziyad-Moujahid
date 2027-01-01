--[[
	SKYFUSION — point d'entrée du serveur.
	1. vérifie la carte  2. initialise les services  3. charge chaque joueur dans l'ordre : données, base, monde.
]]
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local GameConfig = require(ReplicatedStorage:WaitForChild("SkyFusion").Config.GameConfig)
local MapBuilder = require(script.Parent.World.MapBuilder)

MapBuilder.ensure()

local order = {
	"SecurityService", "StateService", "DataService", "EventService", "EconomyService", "RewardService", "QuestService",
	"CreatureService", "BaseService", "LuckService", "ShopService", "FusionService", "RebirthService",
	"DecorationService", "CodeService", "LeaderboardService", "WorldService", "WildService", "MobService", "BossService", "AdminService",
}

local services = {}
for _, name in ipairs(order) do
	services[name] = require(script.Parent.Services[name])
end
for _, name in ipairs(order) do
	if services[name].Init then
		services[name].Init(services)
	end
end
for _, name in ipairs(order) do
	if services[name].Start then
		task.spawn(services[name].Start)
	end
end

local function onPlayerAdded(player)
	if #Players:GetPlayers() > GameConfig.MaxPlayers then
		player:Kick("Ce serveur est complet : SKYFUSION accueille " .. GameConfig.MaxPlayers .. " joueurs par serveur.")
		return
	end
	local data = services.DataService.load(player)
	if not data then
		return -- le joueur a déjà été prévenu et déconnecté
	end
	for _, name in ipairs(order) do
		local handler = services[name].PlayerLoaded
		if handler then
			local ok, err = pcall(handler, player, data)
			if not ok then
				warn("[SKYFUSION] " .. name .. ".PlayerLoaded : " .. tostring(err))
			end
		end
	end
	services.StateService.playerReady(player)
end

local function onPlayerRemoving(player)
	for i = #order, 1, -1 do
		local name = order[i]
		local handler = services[name].PlayerLeaving
		if handler and name ~= "DataService" then
			local ok, err = pcall(handler, player)
			if not ok then
				warn("[SKYFUSION] " .. name .. ".PlayerLeaving : " .. tostring(err))
			end
		end
	end
	services.DataService.release(player)
end

Players.PlayerAdded:Connect(onPlayerAdded)
Players.PlayerRemoving:Connect(onPlayerRemoving)
for _, player in ipairs(Players:GetPlayers()) do
	task.spawn(onPlayerAdded, player)
end

game:BindToClose(function()
	services.DataService.releaseAll()
end)
