--[[
	Imitations des services Roblox pour exécuter le vrai serveur dans Lune.
	Le temps est accéléré (mocks.speed) pour tester plusieurs heures de jeu en quelques secondes.
]]
local roblox = require("@lune/roblox")
local task = require("@lune/task")
local env = require("./env")

local mocks = { speed = 20, stores = {}, failStores = false, studio = false, outbox = {}, kicked = {}, jobId = "serveur-test" }

-- ===== Temps accéléré =====
local startClock, startTime = os.clock(), os.time()
local function now()
	return (os.clock() - startClock) * mocks.speed
end
local fastTask = table.clone(task)
function fastTask.wait(seconds)
	local before = now()
	task.wait((seconds or 0.03) / mocks.speed)
	return now() - before
end
function fastTask.delay(seconds, fn, ...)
	return task.delay((seconds or 0) / mocks.speed, env.guard(fn), ...)
end
function fastTask.spawn(fn, ...)
	return task.spawn(env.guard(fn), ...)
end
mocks.timeOffset = 0
local fastOs = {
	clock = now,
	time = function()
		return math.floor(startTime + now() + mocks.timeOffset)
	end,
	date = os.date,
}
mocks.os = fastOs

function mocks.install(game)
	local globals = env.globals
	globals.task = fastTask
	globals.os = fastOs
	globals.print = function() end

	local function signal(class, name)
		roblox.implementProperty(class, name, function(self)
			return env.signalOf(self, name)
		end, function() end)
	end
	signal("Players", "PlayerAdded")
	signal("Players", "PlayerRemoving")
	signal("Player", "CharacterAdded")
	signal("ProximityPromptService", "PromptTriggered")
	signal("BasePart", "Touched")
	signal("ClickDetector", "MouseClick")
	signal("BasePart", "TouchEnded")

	-- Joueurs
	local players = {}
	local extra = {}
	mocks.extra = extra
	local function field(class, name)
		roblox.implementProperty(class, name, function(self)
			for _, entry in ipairs(extra) do
				if entry.instance == self then
					return entry[name]
				end
			end
			return nil
		end, function(self, value)
			for _, entry in ipairs(extra) do
				if entry.instance == self then
					entry[name] = value
					return
				end
			end
			table.insert(extra, { instance = self, [name] = value })
		end)
	end
	field("Player", "UserId")
	field("Player", "DisplayName")
	field("Player", "Character")
	field("RemoteFunction", "OnServerInvoke")
	roblox.implementMethod("Player", "Kick", function(self, message)
		table.insert(mocks.kicked, { player = self, message = message })
	end)
	roblox.implementMethod("Players", "GetPlayers", function()
		return table.clone(players)
	end)
	roblox.implementMethod("Players", "GetPlayerFromCharacter", function(_, character)
		for _, player in ipairs(players) do
			if player.Character == character then
				return player
			end
		end
		return nil
	end)
	roblox.implementMethod("Players", "CreateHumanoidModelFromUserIdAsync", function()
		error("indisponible hors de Roblox")
	end)

	-- Communication
	roblox.implementMethod("RemoteEvent", "FireClient", function(self, player, ...)
		if mocks.onFire then
			mocks.onFire(self, player, ...)
		end
		table.insert(mocks.outbox, { event = self.Name, player = player, args = { ... } })
	end)
	roblox.implementMethod("RemoteEvent", "FireAllClients", function(self, ...)
		if mocks.onFire then
			mocks.onFire(self, nil, ...)
		end
		table.insert(mocks.outbox, { event = self.Name, all = true, args = { ... } })
	end)
	local guid = 0
	roblox.implementMethod("HttpService", "GenerateGUID", function()
		guid += 1
		return string.format("%08X-0000-4000-8000-%012X", guid, guid * 7919)
	end)
	roblox.implementMethod("RunService", "IsStudio", function()
		return mocks.studio
	end)
	game.JobId = mocks.jobId
	roblox.implementMethod("DataModel", "BindToClose", function(_, fn)
		mocks.onClose = fn
	end)

	roblox.implementMethod("CollectionService", "GetTagged", function(_, tag)
		local list = {}
		for _, root in ipairs({ game:GetService("Workspace") }) do
			for _, object in root:GetDescendants() do
				if object:HasTag(tag) then
					table.insert(list, object)
				end
			end
		end
		return list
	end)
	roblox.implementMethod("Model", "GetPivot", function(self)
		return self.PrimaryPart and self.PrimaryPart.CFrame or self:FindFirstChildWhichIsA("BasePart", true).CFrame
	end)

	-- DataStore : copie profonde à l'entrée et à la sortie, comme la vraie sérialisation.
	local function deep(value, path)
		if type(value) == "table" then
			local result, numeric, text = {}, false, false
			for key, item in pairs(value) do
				if type(key) == "number" then
					numeric = true
				else
					assert(type(key) == "string", "clé non sérialisable : " .. path)
					text = true
				end
				result[key] = deep(item, path .. "." .. tostring(key))
			end
			assert(not (numeric and text), "table mixte non sérialisable : " .. path)
			return result
		end
		local kind = type(value)
		assert(kind == "string" or kind == "boolean" or kind == "nil" or kind == "number", "valeur non sérialisable : " .. path .. " " .. kind)
		if kind == "number" then
			assert(value == value and math.abs(value) < math.huge, "nombre invalide : " .. path)
		end
		return value
	end
	local function store(name, ordered)
		mocks.stores[name] = mocks.stores[name] or {}
		local content = mocks.stores[name]
		local object = {}
		local function check()
			mocks.requests = (mocks.requests or 0) + 1
			if mocks.failStores then
				error("DataStore en panne (test)")
			end
		end
		function object:GetAsync(key)
			check()
			return deep(content[key], key)
		end
		function object:SetAsync(key, value)
			check()
			if ordered then
				assert(type(value) == "number" and value % 1 == 0 and math.abs(value) < 2 ^ 63, "OrderedDataStore : entier attendu")
			end
			content[key] = deep(value, key)
		end
		function object:UpdateAsync(key, fn)
			check()
			local result = fn(deep(content[key], key))
			if result ~= nil then
				content[key] = deep(result, key)
			end
			return result
		end
		function object:GetSortedAsync(ascending, size)
			check()
			local list = {}
			for key, value in pairs(content) do
				table.insert(list, { key = key, value = value })
			end
			table.sort(list, function(a, b)
				if ascending then
					return a.value < b.value
				end
				return a.value > b.value
			end)
			return {
				GetCurrentPage = function()
					return table.move(list, 1, math.min(size, #list), 1, {})
				end,
			}
		end
		return object
	end
	roblox.implementMethod("DataStoreService", "GetDataStore", function(_, name)
		return store(name, false)
	end)
	roblox.implementMethod("DataStoreService", "GetOrderedDataStore", function(_, name)
		return store(name, true)
	end)
	roblox.implementMethod("DataStoreService", "GetRequestBudgetForRequestType", function()
		return 100
	end)
	roblox.implementMethod("UserService", "GetUserInfosByUserIdsAsync", function(_, ids)
		local list = {}
		for _, id in ipairs(ids) do
			table.insert(list, { Id = id, DisplayName = "Joueur" .. id })
		end
		return list
	end)

	-- Panneau admin : propriétaire du jeu, messages entre serveurs, filtre de texte, bannissement.
	mocks.creatorId = mocks.creatorId or 0
	globals.TestGame = { creatorId = mocks.creatorId, creatorType = roblox.Enum.CreatorType.User }
	env.substitutions = env.substitutions or {}
	env.substitutions["game.CreatorId"] = "TestGame.creatorId"
	env.substitutions["game.CreatorType"] = "TestGame.creatorType"
	env.substitutions[":Destroy()"] = ":TestDestroy()"
	-- Dans Roblox, un objet détruit reste lisible et tous ses descendants perdent leur parent.
	roblox.implementMethod("Instance", "TestDestroy", function(self)
		for _, item in ipairs(self:GetDescendants()) do
			item.Parent = nil
		end
		self.Parent = nil
	end)
	mocks.published, mocks.banned = {}, {}
	roblox.implementMethod("MessagingService", "PublishAsync", function(_, topic, message)
		assert(#require("@lune/serde").encode("json", deep(message, topic)) < 1000, "message trop long")
		table.insert(mocks.published, { topic = topic, message = message })
	end)
	roblox.implementMethod("MessagingService", "SubscribeAsync", function(_, _, fn)
		mocks.onMessage = fn
	end)
	roblox.implementMethod("TextService", "FilterStringAsync", function(_, text)
		return {
			GetNonChatStringForBroadcastAsync = function()
				return (string.gsub(text, "méchant", "#######"))
			end,
		}
	end)
	roblox.implementMethod("Players", "BanAsync", function(_, config)
		assert(type(config.UserIds) == "table" and #config.DisplayReason <= 400 and #config.PrivateReason <= 1000 and (config.Duration == -1 or config.Duration > 0))
		mocks.banned[config.UserIds[1]] = config.Duration
	end)
	roblox.implementMethod("Players", "UnbanAsync", function(_, config)
		mocks.banned[config.UserIds[1]] = nil
	end)
	local scales = {}
	roblox.implementMethod("Model", "GetScale", function(self)
		for _, entry in ipairs(scales) do
			if entry.model == self then
				return entry.scale
			end
		end
		return 1
	end)
	roblox.implementMethod("Model", "ScaleTo", function(self, scale)
		assert(scale > 0)
		for _, entry in ipairs(scales) do
			if entry.model == self then
				entry.scale = scale
				return
			end
		end
		table.insert(scales, { model = self, scale = scale })
	end)

	-- ===== Outils pour les tests =====
	local service = game:GetService("Players")
	function mocks.character(player)
		local model = roblox.Instance.new("Model")
		model.Name = player.Name
		for _, name in ipairs({ "HumanoidRootPart", "Head", "UpperTorso", "LeftHand", "RightHand" }) do
			local part = roblox.Instance.new("Part")
			part.Name = name
			part.Parent = model
		end
		local humanoid = roblox.Instance.new("Humanoid")
		humanoid.Health = 100
		humanoid.Parent = model
		model.PrimaryPart = model:FindFirstChild("HumanoidRootPart")
		model.Parent = game:GetService("Workspace")
		player.Character = model
		env.signalOf(player, "CharacterAdded"):Fire(model)
		return model
	end
	function mocks.join(userId)
		local player = roblox.Instance.new("Player")
		player.Name = "Player" .. userId
		player.UserId = userId
		player.DisplayName = "Joueur" .. userId
		player.Parent = service
		table.insert(players, player)
		mocks.character(player)
		env.signalOf(service, "PlayerAdded"):Fire(player)
		return player
	end
	function mocks.leave(player)
		env.signalOf(service, "PlayerRemoving"):Fire(player)
		table.remove(players, table.find(players, player))
		player.Character:Destroy()
		player.Parent = nil
	end
	function mocks.request(player, name, ...)
		local remotes = game:GetService("ReplicatedStorage"):FindFirstChild("SkyFusionRemotes")
		return remotes:FindFirstChild("Request").OnServerInvoke(player, name, ...)
	end
end

return mocks
