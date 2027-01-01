--[[
	Environnement de test : charge le fichier .rbxl généré par Rojo et exécute ses scripts dans Lune,
	avec des imitations des services Roblox (événements, DataStore, joueurs).
]]
local fs = require("@lune/fs")
local luau = require("@lune/luau")
local roblox = require("@lune/roblox")
local task = require("@lune/task")

local env = { errors = {}, substitutions = {} }

-- Entoure une fonction : une erreur est notée avec sa pile au lieu de disparaître.
function env.guard(fn)
	if type(fn) ~= "function" then
		return fn
	end
	return function(...)
		local args = table.pack(...)
		xpcall(function()
			fn(table.unpack(args, 1, args.n))
		end, function(err)
			table.insert(env.errors, tostring(err) .. "\n" .. debug.traceback())
		end)
	end
end

-- Signal minimal compatible avec RBXScriptSignal.
local Signal = {}
Signal.__index = Signal
function Signal.new()
	return setmetatable({ handlers = {} }, Signal)
end
function Signal:Connect(fn)
	local connection = { Connected = true }
	self.handlers[connection] = fn
	function connection.Disconnect()
		connection.Connected = false
		self.handlers[connection] = nil
	end
	return connection
end
function Signal:Once(fn)
	local connection
	connection = self:Connect(function(...)
		connection.Disconnect()
		fn(...)
	end)
	return connection
end
function Signal:Wait()
	local thread = coroutine.running()
	self:Once(function(...)
		task.spawn(thread, ...)
	end)
	return coroutine.yield()
end
function Signal:Fire(...)
	local list = {}
	for _, fn in pairs(self.handlers) do
		table.insert(list, fn)
	end
	for _, fn in ipairs(list) do
		task.spawn(env.guard(fn), ...)
	end
end
env.Signal = Signal

local signals = {} -- [numéro d'instance] = { nom = Signal }
local signalCount = 0
local function signalOf(instance, name)
	local id = instance:GetAttribute("TestSignalId")
	if not id then
		signalCount += 1
		id = signalCount
		instance:SetAttribute("TestSignalId", id)
		signals[id] = {}
	end
	local bucket = signals[id]
	bucket[name] = bucket[name] or Signal.new()
	return bucket[name]
end
env.signalOf = signalOf

-- Imitation de Random (générateur déterministe).
local Random = {}
Random.__index = Random
function Random.new(seed)
	return setmetatable({ state = math.floor(seed or os.clock() * 1e6) % 2147483647 + 1 }, Random)
end
function Random:_next()
	self.state = self.state * 48271 % 2147483647
	return self.state / 2147483647
end
function Random:NextNumber(a, b)
	local value = self:_next()
	if a then
		return a + (b - a) * value
	end
	return value
end
function Random:NextInteger(a, b)
	return math.min(b, a + math.floor(self:_next() * (b - a + 1)))
end

-- Méthodes que Lune ne fournit pas.
roblox.implementMethod("Instance", "WaitForChild", function(self, name)
	local child = self:FindFirstChild(name)
	assert(child, "WaitForChild introuvable : " .. self:GetFullName() .. "." .. name)
	return child
end)
roblox.implementMethod("PVInstance", "PivotTo", function(self, target)
	if self:IsA("BasePart") then
		self.CFrame = target
		return
	end
	local primary = self.PrimaryPart
	local from = primary.CFrame
	for _, part in self:GetDescendants() do
		if part:IsA("BasePart") then
			part.CFrame = target * (from:Inverse() * part.CFrame)
		end
	end
end)

function env.load(path)
	local game = roblox.deserializePlace(fs.readFile(path))
	env.game = game

	local globals = {
		game = game,
		workspace = game:GetService("Workspace"),
		Instance = roblox.Instance,
		Enum = roblox.Enum,
		task = task,
		wait = task.wait,
		spawn = task.spawn,
		delay = task.delay,
		tick = os.clock,
		warn = function(...)
			if env.onWarn then
				env.onWarn(...)
			else
				print("[warn]", ...)
			end
		end,
		typeof = roblox and typeof,
		shared = {},
		Random = Random,
	}
	for name, value in pairs(roblox) do
		if type(name) == "string" and string.match(name, "^%u") and globals[name] == nil then
			globals[name] = value
		end
	end
	env.globals = globals

	-- Quelques propriétés de Roblox ne peuvent pas être imitées : le texte du script est adapté (env.substitutions).
	local function source(object)
		local text = object.Source
		for from, to in pairs(env.substitutions) do
			local start, finish = string.find(text, from, 1, true)
			while start do
				text = string.sub(text, 1, start - 1) .. to .. string.sub(text, finish + 1)
				start, finish = string.find(text, from, start + #to, true)
			end
		end
		return text
	end
	local cache = {}
	local function requireInstance(module)
		local key = module:GetFullName()
		if cache[key] == nil then
			local chunkEnv = table.clone(globals)
			chunkEnv.script = module
			chunkEnv.require = requireInstance
			local fn = luau.load(source(module), { debugName = key, environment = chunkEnv, injectGlobals = true })
			local result = fn()
			assert(result ~= nil, key .. " ne renvoie rien")
			cache[key] = result
		end
		return cache[key]
	end
	env.require = requireInstance
	function env.run(scriptInstance)
		local chunkEnv = table.clone(globals)
		chunkEnv.script = scriptInstance
		chunkEnv.require = requireInstance
		luau.load(source(scriptInstance), { debugName = scriptInstance:GetFullName(), environment = chunkEnv, injectGlobals = true })()
	end
	return game
end

return env
