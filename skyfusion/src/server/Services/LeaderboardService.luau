--[[
	LeaderboardService : quatre classements mondiaux (TOP 100) avec OrderedDataStore.
	Les valeurs peuvent dépasser la limite des entiers : on enregistre leur logarithme, qui garde le même ordre.
]]
local DataStoreService = game:GetService("DataStoreService")
local Players = game:GetService("Players")
local UserService = game:GetService("UserService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local CollectionService = game:GetService("CollectionService")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local GameConfig = require(Shared.Config.GameConfig)

local LeaderboardService = {}
local S

local BOARDS = { "income", "power", "fortune", "rebirths" }
local SCALE = 1e12

local stores = {}
local entries = { income = {}, power = {}, fortune = {}, rebirths = {} }
local lastSent = {} -- évite de renvoyer un score identique
local names = {}
local podiumIds = {}

function LeaderboardService.encode(value)
	return math.floor(math.log10(1 + math.max(0, value)) * SCALE)
end

function LeaderboardService.decode(score)
	return 10 ^ (score / SCALE) - 1
end

local function scores(player, data)
	local values = S.EconomyService.values(player)
	-- Les bonus temporaires ne comptent pas dans le classement des revenus.
	local income = values.income / (S.EconomyService.boost(data, "income") * S.EventService.mult("income"))
	return { income = income, power = values.power, fortune = data.money, rebirths = data.rebirths }
end

local function waitBudget(requestType)
	for _ = 1, 30 do
		if DataStoreService:GetRequestBudgetForRequestType(requestType) > 5 then
			return true
		end
		task.wait(2)
	end
	return false
end

local function upload(userId, values)
	lastSent[userId] = lastSent[userId] or {}
	for _, board in ipairs(BOARDS) do
		local score = LeaderboardService.encode(values[board])
		if stores[board] and score > 0 and lastSent[userId][board] ~= score and waitBudget(Enum.DataStoreRequestType.SetIncrementSortedAsync) then
			local ok, err = pcall(function()
				stores[board]:SetAsync(tostring(userId), score)
			end)
			if ok then
				lastSent[userId][board] = score
			else
				warn("[SKYFUSION] Classement " .. board .. " : " .. tostring(err))
			end
		end
	end
end

local function resolveNames(ids)
	local missing = {}
	for _, id in ipairs(ids) do
		if not names[id] and id > 0 then
			table.insert(missing, id)
		end
	end
	if #missing == 0 then
		return
	end
	local ok, infos = pcall(function()
		return UserService:GetUserInfosByUserIdsAsync(missing)
	end)
	if ok then
		for _, info in ipairs(infos) do
			names[info.Id] = info.DisplayName
		end
	end
end

local function fetch(board)
	local list = {}
	if stores[board] then
		if not waitBudget(Enum.DataStoreRequestType.GetSortedAsync) then
			return
		end
		local ok, page = pcall(function()
			return stores[board]:GetSortedAsync(false, GameConfig.LeaderboardSize):GetCurrentPage()
		end)
		if not ok then
			warn("[SKYFUSION] Lecture du classement " .. board .. " : " .. tostring(page))
			return
		end
		for _, item in ipairs(page) do
			table.insert(list, { userId = tonumber(item.key), value = LeaderboardService.decode(item.value) })
		end
	else
		-- Studio sans DataStore : classement local du serveur.
		for _, entry in ipairs(S.DataService.loaded()) do
			table.insert(list, { userId = entry.player.UserId, value = scores(entry.player, entry.data)[board] })
			names[entry.player.UserId] = entry.player.DisplayName
		end
		table.sort(list, function(a, b)
			return a.value > b.value
		end)
	end
	local ids = {}
	for _, item in ipairs(list) do
		table.insert(ids, item.userId)
	end
	resolveNames(ids)
	for _, item in ipairs(list) do
		item.name = names[item.userId] or "Joueur"
	end
	entries[board] = list
end

local function standFor(rank)
	for _, stand in ipairs(CollectionService:GetTagged("PodiumStand")) do
		if stand:GetAttribute("Rank") == rank then
			return stand
		end
	end
	return nil
end

-- Statues des trois meilleurs joueurs (classement des revenus).
local function updatePodium()
	for rank = 1, 3 do
		local entry = entries.income[rank]
		local userId = entry and entry.userId
		local stand = standFor(rank)
		if stand and podiumIds[rank] ~= userId then
			local previous = stand.Parent:FindFirstChild("Statue" .. rank)
			if previous then
				previous:Destroy()
			end
			podiumIds[rank] = userId
			if userId then
				local ok, model = pcall(function()
					return Players:CreateHumanoidModelFromUserIdAsync(math.max(1, userId))
				end)
				if ok and model then
					model.Name = "Statue" .. rank
					for _, item in ipairs(model:GetDescendants()) do
						if item:IsA("BasePart") then
							item.Anchored = true
							item.CanCollide = false
							item.CanTouch = false
						elseif item:IsA("BaseScript") then
							item:Destroy()
						end
					end
					local humanoid = model:FindFirstChildOfClass("Humanoid")
					if humanoid then
						humanoid.DisplayDistanceType = Enum.HumanoidDisplayDistanceType.None
					end
					model:ScaleTo(1.35)
					model.Parent = stand.Parent
					local bounds, size = model:GetBoundingBox()
					local lift = model:GetPivot().Position.Y - (bounds.Position.Y - size.Y / 2)
					model:PivotTo(CFrame.new(stand.CFrame.Position.X, stand:GetAttribute("TopY") + lift, stand.CFrame.Position.Z))
				else
					podiumIds[rank] = nil -- nouvel essai au prochain passage
				end
			end
		end
		if stand then
			-- Les plaques sont rangées dans l'ordre de construction du podium.
			local plates = {}
			for _, child in ipairs(stand.Parent:GetChildren()) do
				if child.Name == "Plate" then
					table.insert(plates, child)
				end
			end
			for _, plate in ipairs(plates) do
				if math.abs(plate.CFrame.Position.X - stand.CFrame.Position.X) < 1 then
					plate.Sign.PlayerName.Text = if entry then entry.name else "N° " .. rank
				end
			end
		end
	end
end

local function broadcast(player)
	if player then
		S.StateService.effect(player, "Leaderboards", entries)
	else
		S.StateService.effectAll("Leaderboards", entries)
	end
end

function LeaderboardService.refresh()
	for _, board in ipairs(BOARDS) do
		fetch(board)
	end
	broadcast()
	updatePodium()
end

function LeaderboardService.Init(services)
	S = services
	if not S.DataService.MemoryMode then
		for _, board in ipairs(BOARDS) do
			local ok, store = pcall(function()
				return DataStoreService:GetOrderedDataStore("SkyFusion_Top_" .. board .. "_v1")
			end)
			stores[board] = ok and store or nil
		end
	end
	S.SecurityService.handle("GetLeaderboards", { rate = 0.5, burst = 3 }, function()
		return true, nil, entries
	end)
end

function LeaderboardService.Start()
	task.spawn(function()
		task.wait(8)
		while true do
			LeaderboardService.refresh()
			task.wait(if S.DataService.MemoryMode then 15 else GameConfig.LeaderboardRefreshSeconds)
		end
	end)
	while not S.DataService.MemoryMode do
		task.wait(GameConfig.LeaderboardUploadSeconds)
		for _, entry in ipairs(S.DataService.loaded()) do
			upload(entry.player.UserId, scores(entry.player, entry.data))
		end
	end
end

function LeaderboardService.PlayerLoaded(player)
	broadcast(player)
end

function LeaderboardService.PlayerLeaving(player)
	local data = S.DataService.get(player)
	if data and not S.DataService.MemoryMode then
		task.spawn(upload, player.UserId, scores(player, data))
	end
	task.delay(60, function()
		lastSent[player.UserId] = nil
	end)
end

return LeaderboardService
